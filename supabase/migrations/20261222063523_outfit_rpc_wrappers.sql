-- 007: Atomic outfit update + service_role-only public RPC wrappers
-- Because schemas `private` and `analytics` are intentionally NOT exposed via PostgREST,
-- these thin public wrappers allow server-only Next.js Route Handlers (using service_role)
-- to invoke the transactional private functions safely.
-- EXECUTE is explicitly revoked from PUBLIC, anon, and authenticated.

create or replace function private.update_outfit_with_items(
  p_outfit_id uuid,
  p_user_id uuid,
  p_title text default null,
  p_set_occasion boolean default false,
  p_occasion text default null,
  p_set_notes boolean default false,
  p_notes text default null,
  p_visibility text default null,
  p_items jsonb default null
)
returns boolean
language plpgsql
set search_path = ''
as $$
declare
  v_existing public.outfits%rowtype;
  v_next_visibility text;
  v_next_share_token text;
  v_slot_count integer;
  v_distinct_slots integer;
  v_distinct_products integer;
  v_has_top boolean;
  v_has_bottom boolean;
  v_invalid_product_count integer;
begin
  if p_user_id is null then
    raise exception 'UNAUTHENTICATED';
  end if;

  select *
  into v_existing
  from public.outfits o
  where o.id = p_outfit_id
    and o.user_id = p_user_id
  for update;

  if not found then
    return false;
  end if;

  v_next_visibility := coalesce(p_visibility, v_existing.visibility);
  if v_next_visibility not in ('private', 'unlisted', 'public') then
    raise exception 'INVALID_VISIBILITY';
  end if;

  -- Share token lifecycle:
  -- - private -> always clear share_token so old links stop working immediately.
  -- - unlisted/public -> preserve existing token, or generate one if transitioning from private.
  if v_next_visibility = 'private' then
    v_next_share_token := null;
  else
    v_next_share_token := coalesce(v_existing.share_token, private.generate_share_token());
  end if;

  if p_items is not null then
    if jsonb_typeof(p_items) <> 'array' then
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
  end if;

  update public.outfits
  set
    title = case when p_title is not null then btrim(p_title) else title end,
    occasion = case when p_set_occasion then p_occasion else occasion end,
    notes = case when p_set_notes then nullif(btrim(coalesce(p_notes, '')), '') else notes end,
    visibility = v_next_visibility,
    share_token = v_next_share_token
  where id = p_outfit_id
    and user_id = p_user_id;

  if p_items is not null then
    delete from public.outfit_items where outfit_id = p_outfit_id;

    insert into public.outfit_items (outfit_id, slot, product_id, product_size_id)
    select
      p_outfit_id,
      elem ->> 'slot',
      (elem ->> 'product_id')::uuid,
      nullif(elem ->> 'product_size_id', '')::uuid
    from jsonb_array_elements(p_items) as elem;

    perform private.recompute_outfit_total(p_outfit_id);
  end if;

  return true;
end;
$$;

revoke all on function private.update_outfit_with_items(uuid, uuid, text, boolean, text, boolean, text, text, jsonb) from public, anon, authenticated;
grant execute on function private.update_outfit_with_items(uuid, uuid, text, boolean, text, boolean, text, text, jsonb) to service_role;

-- Service-role-only wrappers callable via Supabase JS rpc() on the exposed `public` schema.
create or replace function public.create_outfit_with_items(
  p_user_id uuid,
  p_title text,
  p_occasion text,
  p_notes text,
  p_visibility text,
  p_items jsonb
)
returns uuid
language sql
security definer
set search_path = ''
as $$
  select private.create_outfit_with_items(
    p_user_id,
    p_title,
    p_occasion,
    p_notes,
    p_visibility,
    p_items
  );
$$;

create or replace function public.update_outfit_with_items(
  p_outfit_id uuid,
  p_user_id uuid,
  p_title text default null,
  p_set_occasion boolean default false,
  p_occasion text default null,
  p_set_notes boolean default false,
  p_notes text default null,
  p_visibility text default null,
  p_items jsonb default null
)
returns boolean
language sql
security definer
set search_path = ''
as $$
  select private.update_outfit_with_items(
    p_outfit_id,
    p_user_id,
    p_title,
    p_set_occasion,
    p_occasion,
    p_set_notes,
    p_notes,
    p_visibility,
    p_items
  );
$$;

create or replace function public.get_outfit_by_share_token(p_share_token text)
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  select private.get_outfit_by_share_token(p_share_token);
$$;

revoke all on function public.create_outfit_with_items(uuid, text, text, text, text, jsonb) from public, anon, authenticated;
revoke all on function public.update_outfit_with_items(uuid, uuid, text, boolean, text, boolean, text, text, jsonb) from public, anon, authenticated;
revoke all on function public.get_outfit_by_share_token(text) from public, anon, authenticated;

grant execute on function public.create_outfit_with_items(uuid, text, text, text, text, jsonb) to service_role;
grant execute on function public.update_outfit_with_items(uuid, uuid, text, boolean, text, boolean, text, text, jsonb) to service_role;
grant execute on function public.get_outfit_by_share_token(text) to service_role;
