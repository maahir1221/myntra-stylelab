-- 005: Cart items, orders, order_items (price snapshots), and fit_feedback
-- Orders and order_items are immutable from clients (created strictly by private.place_order_atomic).
-- Fit feedback is permitted on confirmed, shipped, delivered, or returned orders.

create table public.cart_items (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  product_id uuid not null references public.products (id) on delete cascade,
  product_size_id uuid not null,
  quantity integer not null default 1 check (quantity between 1 and 10),
  source_outfit_id uuid references public.outfits (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint cart_items_user_size_key unique (user_id, product_size_id),
  constraint cart_items_size_matches_product_fkey
    foreign key (product_size_id, product_id)
    references public.product_sizes (id, product_id)
    on delete cascade
);

create index cart_items_user_id_idx on public.cart_items (user_id);
create index cart_items_product_id_idx on public.cart_items (product_id);
create index cart_items_product_size_id_idx on public.cart_items (product_size_id);
create index cart_items_source_outfit_id_idx
  on public.cart_items (source_outfit_id)
  where source_outfit_id is not null;

create trigger set_cart_items_updated_at
  before update on public.cart_items
  for each row execute function public.set_updated_at();

create table public.orders (
  id uuid primary key default gen_random_uuid(),
  order_number text not null unique,
  user_id uuid not null references public.profiles (id) on delete restrict,
  status text not null default 'confirmed' check (
    status in ('pending', 'confirmed', 'shipped', 'delivered', 'cancelled', 'returned')
  ),
  subtotal_paise integer not null check (subtotal_paise >= 0),
  discount_paise integer not null default 0 check (discount_paise >= 0 and discount_paise <= subtotal_paise),
  shipping_paise integer not null default 0 check (shipping_paise >= 0),
  total_paise integer not null check (total_paise = subtotal_paise - discount_paise + shipping_paise),
  currency text not null default 'INR' check (currency = 'INR'),
  shipping_name text not null check (char_length(btrim(shipping_name)) between 1 and 120),
  shipping_address jsonb not null check (jsonb_typeof(shipping_address) = 'object'),
  idempotency_key text check (idempotency_key is null or char_length(idempotency_key) between 8 and 128),
  placed_at timestamptz not null default now(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

comment on table public.orders is 'Mock-checkout orders with server-calculated integer INR paise totals.';

create index orders_user_id_placed_at_idx on public.orders (user_id, placed_at desc);
create index orders_status_placed_at_idx on public.orders (status, placed_at desc);
create unique index orders_user_idempotency_uidx
  on public.orders (user_id, idempotency_key)
  where idempotency_key is not null;

create trigger set_orders_updated_at
  before update on public.orders
  for each row execute function public.set_updated_at();

create table public.order_items (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders (id) on delete cascade,
  product_id uuid not null references public.products (id) on delete restrict,
  product_size_id uuid not null,
  product_title_snapshot text not null,
  brand_snapshot text not null,
  image_url_snapshot text not null,
  size_label_snapshot text not null,
  unit_price_paise integer not null check (unit_price_paise > 0),
  quantity integer not null check (quantity between 1 and 10),
  line_total_paise integer generated always as (unit_price_paise * quantity) stored,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint order_items_id_product_id_key unique (id, product_id),
  constraint order_items_size_matches_product_fkey
    foreign key (product_size_id, product_id)
    references public.product_sizes (id, product_id)
    on delete restrict
);

create index order_items_order_id_idx on public.order_items (order_id);
create index order_items_product_id_idx on public.order_items (product_id);
create index order_items_product_size_id_idx on public.order_items (product_size_id);

create trigger set_order_items_updated_at
  before update on public.order_items
  for each row execute function public.set_updated_at();

create table public.fit_feedback (
  id uuid primary key default gen_random_uuid(),
  order_item_id uuid not null unique,
  user_id uuid not null references public.profiles (id) on delete cascade,
  product_id uuid not null references public.products (id) on delete restrict,
  purchased_size_label text not null,
  fit_rating text not null check (
    fit_rating in ('too_tight', 'slightly_tight', 'perfect', 'slightly_loose', 'too_loose')
  ),
  would_exchange_size text check (
    would_exchange_size is null or would_exchange_size in ('size_down', 'keep', 'size_up')
  ),
  is_return_requested boolean not null default false,
  return_reason text not null default 'none' check (
    return_reason in (
      'none',
      'size_too_small',
      'size_too_large',
      'fit_mismatch',
      'color_mismatch',
      'quality_issue',
      'changed_mind',
      'other'
    )
  ),
  comment text check (comment is null or char_length(comment) <= 500),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint fit_feedback_order_item_product_fkey
    foreign key (order_item_id, product_id)
    references public.order_items (id, product_id)
    on delete restrict,
  constraint fit_feedback_return_reason_chk check (
    is_return_requested = false or return_reason <> 'none'
  )
);

create index fit_feedback_user_id_idx on public.fit_feedback (user_id);
create index fit_feedback_product_rating_idx on public.fit_feedback (product_id, fit_rating);
create index fit_feedback_return_reason_idx
  on public.fit_feedback (return_reason)
  where is_return_requested = true;

create trigger set_fit_feedback_updated_at
  before update on public.fit_feedback
  for each row execute function public.set_updated_at();

-- Guarantee purchased_size_label matches the authoritative order_items snapshot.
create or replace function private.sync_fit_feedback_snapshot()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_size_label text;
  v_product_id uuid;
begin
  select oi.size_label_snapshot, oi.product_id
  into v_size_label, v_product_id
  from public.order_items oi
  where oi.id = new.order_item_id;

  if not found then
    raise exception 'ORDER_ITEM_NOT_FOUND';
  end if;

  new.product_id := v_product_id;
  new.purchased_size_label := v_size_label;
  return new;
end;
$$;

revoke all on function private.sync_fit_feedback_snapshot() from public, anon, authenticated;

create trigger sync_fit_feedback_snapshot_before_write
  before insert or update of order_item_id, product_id, purchased_size_label
  on public.fit_feedback
  for each row execute function private.sync_fit_feedback_snapshot();

-- Row Level Security & explicit privileges
alter table public.cart_items enable row level security;
alter table public.orders enable row level security;
alter table public.order_items enable row level security;
alter table public.fit_feedback enable row level security;

revoke all on table public.cart_items from public, anon, authenticated;
grant select, insert, update, delete on table public.cart_items to authenticated;
grant all on table public.cart_items to service_role;

revoke all on table public.orders from public, anon, authenticated;
grant select on table public.orders to authenticated;
grant all on table public.orders to service_role;

revoke all on table public.order_items from public, anon, authenticated;
grant select on table public.order_items to authenticated;
grant all on table public.order_items to service_role;

revoke all on table public.fit_feedback from public, anon, authenticated;
grant select, insert, update on table public.fit_feedback to authenticated;
grant all on table public.fit_feedback to service_role;

-- Cart items policies (strictly owner-only)
create policy cart_items_select_own
  on public.cart_items
  for select
  to authenticated
  using ((select auth.uid()) = user_id);

create policy cart_items_insert_own
  on public.cart_items
  for insert
  to authenticated
  with check ((select auth.uid()) = user_id);

create policy cart_items_update_own
  on public.cart_items
  for update
  to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

create policy cart_items_delete_own
  on public.cart_items
  for delete
  to authenticated
  using ((select auth.uid()) = user_id);

-- Orders policies (read-only for owner; writes strictly via server-side atomic checkout)
create policy orders_select_own
  on public.orders
  for select
  to authenticated
  using ((select auth.uid()) = user_id);

-- Order items policies (read-only for parent order owner)
create policy order_items_select_own
  on public.order_items
  for select
  to authenticated
  using (
    exists (
      select 1
      from public.orders o
      where o.id = order_items.order_id
        and o.user_id = (select auth.uid())
    )
  );

-- Fit feedback policies (owner only, linked to confirmed/shipped/delivered/returned order item)
create policy fit_feedback_select_own
  on public.fit_feedback
  for select
  to authenticated
  using ((select auth.uid()) = user_id);

create policy fit_feedback_insert_own_verified_order
  on public.fit_feedback
  for insert
  to authenticated
  with check (
    (select auth.uid()) = user_id
    and exists (
      select 1
      from public.order_items oi
      join public.orders o on o.id = oi.order_id
      where oi.id = fit_feedback.order_item_id
        and oi.product_id = fit_feedback.product_id
        and o.user_id = (select auth.uid())
        and o.status in ('confirmed', 'shipped', 'delivered', 'returned')
    )
  );

create policy fit_feedback_update_own
  on public.fit_feedback
  for update
  to authenticated
  using ((select auth.uid()) = user_id)
  with check (
    (select auth.uid()) = user_id
    and exists (
      select 1
      from public.order_items oi
      join public.orders o on o.id = oi.order_id
      where oi.id = fit_feedback.order_item_id
        and oi.product_id = fit_feedback.product_id
        and o.user_id = (select auth.uid())
        and o.status in ('confirmed', 'shipped', 'delivered', 'returned')
    )
  );
