-- 006: Atomic outfit creation, share-token lookup, atomic checkout RPC, and admin-only analytics views
-- All privileged functions & analytics views live in non-exposed schemas (private, analytics)
-- and are callable strictly by service_role from authenticated Next.js Route Handlers.

-- 1. Atomic outfit creation enforcing 1 item per slot with 'top' and 'bottom' required.
-- p_items JSONB array elements: { "slot": "top"|"bottom"|"footwear"|"accessory", "product_id": uuid, "product_size_id": uuid|null }
create or replace function private.create_outfit_with_items(
  p_user_id uuid,
  p_title text,
  p_occasion text,
  p_notes text,
  p_visibility text,
  p_items jsonb
)
returns uuid
language plpgsql
set search_path = ''
as $$
declare
  v_outfit_id uuid;
  v_share_token text;
  v_has_top boolean;
  v_has_bottom boolean;
  v_slot_count integer;
  v_distinct_slots integer;
  v_distinct_products integer;
  v_invalid_product_count integer;
begin
  if p_user_id is null then
    raise exception 'UNAUTHENTICATED';
  end if;

  if p_visibility not in ('private', 'unlisted', 'public') then
    raise exception 'INVALID_VISIBILITY';
  end if;

  if p_items is null or jsonb_typeof(p_items) <> 'array' then
    raise exception 'INVALID_OUTFIT_ITEMS';
  end if;

  select
    count(*),
    count(distinct elem ->> 'slot'),
    count(distinct (elem ->> 'product_id')::uuid),
    coalesce(bool_or((elem ->> 'slot') = 'top'), false),
    coalesce(bool_or((elem ->> 'slot') = 'bottom'), false)
  into
    v_slot_count,
    v_distinct_slots,
    v_distinct_products,
    v_has_top,
    v_has_bottom
  from jsonb_array_elements(p_items) as elem;

  if v_slot_count < 2 or v_slot_count > 4 then
    raise exception 'OUTFIT_ITEM_COUNT_OUT_OF_RANGE';
  end if;

  if v_slot_count <> v_distinct_slots then
    raise exception 'DUPLICATE_OUTFIT_SLOT';
  end if;

  if v_slot_count <> v_distinct_products then
    raise exception 'DUPLICATE_OUTFIT_PRODUCT';
  end if;

  if not v_has_top or not v_has_bottom then
    raise exception 'TOP_AND_BOTTOM_REQUIRED';
  end if;

  select count(*)
  into v_invalid_product_count
  from jsonb_array_elements(p_items) as elem
  left join public.products p
    on p.id = (elem ->> 'product_id')::uuid
   and p.status = 'published'
  where p.id is null;

  if v_invalid_product_count > 0 then
    raise exception 'PRODUCT_NOT_AVAILABLE';
  end if;

  if p_visibility in ('unlisted', 'public') then
    v_share_token := private.generate_share_token();
  else
    v_share_token := null;
  end if;

  insert into public.outfits (user_id, title, occasion, notes, visibility, share_token)
  values (p_user_id, btrim(p_title), p_occasion, nullif(btrim(coalesce(p_notes, '')), ''), p_visibility, v_share_token)
  returning id into v_outfit_id;

  insert into public.outfit_items (outfit_id, slot, product_id, product_size_id)
  select
    v_outfit_id,
    elem ->> 'slot',
    (elem ->> 'product_id')::uuid,
    nullif(elem ->> 'product_size_id', '')::uuid
  from jsonb_array_elements(p_items) as elem;

  perform private.recompute_outfit_total(v_outfit_id);

  return v_outfit_id;
end;
$$;

-- 2. Share-token lookup for 'unlisted' or 'public' outfits (returns no owner ID or email).
create or replace function private.get_outfit_by_share_token(p_share_token text)
returns jsonb
language sql
stable
set search_path = ''
as $$
  select jsonb_build_object(
    'id', o.id,
    'title', o.title,
    'occasion', o.occasion,
    'notes', o.notes,
    'visibility', o.visibility,
    'totalPricePaise', o.total_price_paise,
    'createdAt', o.created_at,
    'updatedAt', o.updated_at,
    'items', coalesce(
      (
        select jsonb_agg(
          jsonb_build_object(
            'id', oi.id,
            'slot', oi.slot,
            'productSizeId', oi.product_size_id,
            'sizeLabel', ps.size_label,
            'effectivePricePaise', greatest(p.price_paise + coalesce(ps.price_delta_paise, 0), 0),
            'product', jsonb_build_object(
              'id', p.id,
              'slug', p.slug,
              'title', p.title,
              'brand', p.brand,
              'category', p.category,
              'occasion', p.occasion,
              'pricePaise', p.price_paise,
              'mrpPaise', p.mrp_paise,
              'imageUrl', p.image_url
            )
          )
          order by array_position(array['top', 'bottom', 'footwear', 'accessory'], oi.slot)
        )
        from public.outfit_items oi
        join public.products p on p.id = oi.product_id and p.status = 'published'
        left join public.product_sizes ps on ps.id = oi.product_size_id
        where oi.outfit_id = o.id
      ),
      '[]'::jsonb
    )
  )
  from public.outfits o
  where o.share_token = p_share_token
    and o.visibility in ('unlisted', 'public');
$$;

-- 3. Atomic mock checkout: locks inventory deterministically, computes authoritative
-- server prices in integer INR paise, creates order + order_items snapshots, clears cart.
-- Shipping rule (MVP): free at >= ₹999 (99900 paise), else ₹49 (4900 paise).
create or replace function private.place_order_atomic(
  p_user_id uuid,
  p_shipping_name text,
  p_shipping_address jsonb,
  p_idempotency_key text default null
)
returns uuid
language plpgsql
set search_path = ''
as $$
declare
  v_existing_order_id uuid;
  v_order_id uuid;
  v_order_number text;
  v_subtotal_paise integer := 0;
  v_discount_paise integer := 0;
  v_shipping_paise integer := 0;
  v_total_paise integer := 0;
  v_item record;
begin
  if p_user_id is null then
    raise exception 'UNAUTHENTICATED';
  end if;

  if p_shipping_name is null or char_length(btrim(p_shipping_name)) = 0 then
    raise exception 'INVALID_SHIPPING_NAME';
  end if;

  if p_shipping_address is null or jsonb_typeof(p_shipping_address) <> 'object' then
    raise exception 'INVALID_SHIPPING_ADDRESS';
  end if;

  -- Idempotency check (safe across retries / double-clicks).
  if p_idempotency_key is not null then
    select o.id
    into v_existing_order_id
    from public.orders o
    where o.user_id = p_user_id
      and o.idempotency_key = p_idempotency_key;

    if v_existing_order_id is not null then
      return v_existing_order_id;
    end if;
  end if;

  -- Lock cart rows and corresponding product_sizes rows in deterministic order to prevent deadlocks.
  perform 1
  from public.cart_items ci
  join public.product_sizes ps on ps.id = ci.product_size_id
  where ci.user_id = p_user_id
  order by ci.product_size_id asc
  for update of ci, ps;

  if not found then
    raise exception 'EMPTY_CART';
  end if;

  -- Validate every line item and accumulate authoritative server subtotal.
  for v_item in
    select
      ci.id as cart_item_id,
      ci.product_id,
      ci.product_size_id,
      ci.quantity,
      p.status as product_status,
      p.title,
      p.brand,
      p.image_url,
      ps.size_label,
      ps.stock_qty,
      (p.price_paise + ps.price_delta_paise) as unit_price_paise
    from public.cart_items ci
    join public.products p on p.id = ci.product_id
    join public.product_sizes ps on ps.id = ci.product_size_id
    where ci.user_id = p_user_id
    order by ci.product_size_id asc
  loop
    if v_item.product_status <> 'published' then
      raise exception 'PRODUCT_UNAVAILABLE:%', v_item.product_id;
    end if;

    if v_item.unit_price_paise <= 0 then
      raise exception 'INVALID_PRODUCT_PRICE:%', v_item.product_id;
    end if;

    if v_item.stock_qty < v_item.quantity then
      raise exception 'INSUFFICIENT_STOCK:%', v_item.product_size_id;
    end if;

    v_subtotal_paise := v_subtotal_paise + (v_item.unit_price_paise * v_item.quantity);
  end loop;

  v_discount_paise := 0;
  v_shipping_paise := case when v_subtotal_paise >= 99900 then 0 else 4900 end;
  v_total_paise := v_subtotal_paise - v_discount_paise + v_shipping_paise;

  v_order_number := 'MSL-' || to_char(now() at time zone 'UTC', 'YYYYMMDD') || '-' ||
    upper(left(replace(gen_random_uuid()::text, '-', ''), 6));

  insert into public.orders (
    order_number,
    user_id,
    status,
    subtotal_paise,
    discount_paise,
    shipping_paise,
    total_paise,
    currency,
    shipping_name,
    shipping_address,
    idempotency_key
  )
  values (
    v_order_number,
    p_user_id,
    'confirmed',
    v_subtotal_paise,
    v_discount_paise,
    v_shipping_paise,
    v_total_paise,
    'INR',
    btrim(p_shipping_name),
    p_shipping_address,
    p_idempotency_key
  )
  returning id into v_order_id;

  -- Snapshot items and decrement stock atomically.
  insert into public.order_items (
    order_id,
    product_id,
    product_size_id,
    product_title_snapshot,
    brand_snapshot,
    image_url_snapshot,
    size_label_snapshot,
    unit_price_paise,
    quantity
  )
  select
    v_order_id,
    ci.product_id,
    ci.product_size_id,
    p.title,
    p.brand,
    p.image_url,
    ps.size_label,
    (p.price_paise + ps.price_delta_paise),
    ci.quantity
  from public.cart_items ci
  join public.products p on p.id = ci.product_id
  join public.product_sizes ps on ps.id = ci.product_size_id
  where ci.user_id = p_user_id;

  update public.product_sizes ps
  set stock_qty = ps.stock_qty - ci.quantity
  from public.cart_items ci
  where ci.user_id = p_user_id
    and ps.id = ci.product_size_id;

  delete from public.cart_items
  where user_id = p_user_id;

  return v_order_id;
end;
$$;

revoke all on function private.create_outfit_with_items(uuid, text, text, text, text, jsonb) from public, anon, authenticated;
revoke all on function private.get_outfit_by_share_token(text) from public, anon, authenticated;
revoke all on function private.place_order_atomic(uuid, text, jsonb, text) from public, anon, authenticated;

grant execute on function private.create_outfit_with_items(uuid, text, text, text, text, jsonb) to service_role;
grant execute on function private.get_outfit_by_share_token(text) to service_role;
grant execute on function private.place_order_atomic(uuid, text, jsonb, text) to service_role;

-- 4. Admin-only Store Insights views (non-exposed analytics schema, security_invoker = true).
-- Exposed strictly via admin-gated Next.js Route Handler GET /api/insights.
create or replace view analytics.most_saved_outfits
with (security_invoker = true) as
select
  o.id as outfit_id,
  o.title,
  o.occasion,
  o.visibility,
  o.total_price_paise,
  count(ci.id)::integer as cart_additions
from public.outfits o
left join public.cart_items ci on ci.source_outfit_id = o.id
group by o.id, o.title, o.occasion, o.visibility, o.total_price_paise
order by cart_additions desc, o.created_at desc;

create or replace view analytics.top_sizing_issues
with (security_invoker = true) as
select
  p.id as product_id,
  p.title,
  p.brand,
  p.category,
  ff.purchased_size_label,
  count(*)::integer as feedback_count,
  count(*) filter (where ff.fit_rating in ('too_tight', 'slightly_tight'))::integer as tight_count,
  count(*) filter (where ff.fit_rating = 'perfect')::integer as perfect_count,
  count(*) filter (where ff.fit_rating in ('slightly_loose', 'too_loose'))::integer as loose_count,
  count(*) filter (where ff.is_return_requested = true)::integer as return_count
from public.fit_feedback ff
join public.products p on p.id = ff.product_id
group by p.id, p.title, p.brand, p.category, ff.purchased_size_label
order by return_count desc, (count(*) filter (where ff.fit_rating <> 'perfect')) desc, feedback_count desc;

create or replace view analytics.return_reason_breakdown
with (security_invoker = true) as
select
  ff.return_reason,
  count(*)::integer as return_count
from public.fit_feedback ff
where ff.is_return_requested = true
  and ff.return_reason <> 'none'
group by ff.return_reason
order by return_count desc;

revoke all on table analytics.most_saved_outfits from public, anon, authenticated;
revoke all on table analytics.top_sizing_issues from public, anon, authenticated;
revoke all on table analytics.return_reason_breakdown from public, anon, authenticated;

grant select on table analytics.most_saved_outfits to service_role;
grant select on table analytics.top_sizing_issues to service_role;
grant select on table analytics.return_reason_breakdown to service_role;
