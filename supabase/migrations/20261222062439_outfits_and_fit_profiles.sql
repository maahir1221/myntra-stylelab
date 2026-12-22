-- 004: Outfits, outfit_items, and fit_profiles
-- One item per slot; top and bottom are required via atomic create/update RPC & Zod validation.
-- Unlisted outfits are NOT exposed by RLS list queries (fetched strictly by share_token).

create table public.outfits (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  title text not null check (char_length(btrim(title)) between 1 and 100),
  occasion text check (occasion is null or occasion in ('casual', 'ethnic', 'party', 'office')),
  notes text check (notes is null or char_length(notes) <= 500),
  visibility text not null default 'private' check (visibility in ('private', 'unlisted', 'public')),
  share_token text unique check (share_token is null or char_length(share_token) >= 22),
  total_price_paise integer not null default 0 check (total_price_paise >= 0),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint outfits_share_token_required_chk check (visibility = 'private' or share_token is not null)
);

comment on column public.outfits.total_price_paise is 'Cached display total in integer INR paise maintained by trigger on outfit_items.';
comment on column public.outfits.share_token is 'Random URL-safe token required whenever visibility is unlisted or public.';

create index outfits_user_id_created_at_idx on public.outfits (user_id, created_at desc);
create index outfits_public_occasion_created_at_idx
  on public.outfits (occasion, created_at desc)
  where visibility = 'public';
create unique index outfits_share_token_uidx
  on public.outfits (share_token)
  where share_token is not null;

create trigger set_outfits_updated_at
  before update on public.outfits
  for each row execute function public.set_updated_at();

create table public.outfit_items (
  id uuid primary key default gen_random_uuid(),
  outfit_id uuid not null references public.outfits (id) on delete cascade,
  product_id uuid not null references public.products (id) on delete restrict,
  product_size_id uuid,
  slot text not null check (slot in ('top', 'bottom', 'footwear', 'accessory')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint outfit_items_outfit_slot_key unique (outfit_id, slot),
  constraint outfit_items_outfit_product_key unique (outfit_id, product_id),
  constraint outfit_items_size_matches_product_fkey
    foreign key (product_size_id, product_id)
    references public.product_sizes (id, product_id)
    on delete set null (product_size_id)
);

comment on table public.outfit_items is 'One item per slot per outfit (top and bottom required at API/RPC boundary; footwear and accessory optional).';

create index outfit_items_outfit_id_idx on public.outfit_items (outfit_id);
create index outfit_items_product_id_idx on public.outfit_items (product_id);
create index outfit_items_product_size_id_idx
  on public.outfit_items (product_size_id)
  where product_size_id is not null;

create trigger set_outfit_items_updated_at
  before update on public.outfit_items
  for each row execute function public.set_updated_at();

-- Keep outfits.total_price_paise synchronized from authoritative product/size prices.
create or replace function private.recompute_outfit_total(p_outfit_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_total integer;
begin
  select coalesce(sum(greatest(p.price_paise + coalesce(ps.price_delta_paise, 0), 0)), 0)
  into v_total
  from public.outfit_items oi
  join public.products p on p.id = oi.product_id
  left join public.product_sizes ps on ps.id = oi.product_size_id
  where oi.outfit_id = p_outfit_id;

  update public.outfits
  set total_price_paise = v_total
  where id = p_outfit_id;
end;
$$;

revoke all on function private.recompute_outfit_total(uuid) from public, anon, authenticated;
grant execute on function private.recompute_outfit_total(uuid) to service_role;

create or replace function private.handle_outfit_items_change()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if tg_op = 'DELETE' then
    perform private.recompute_outfit_total(old.outfit_id);
    return old;
  elsif tg_op = 'UPDATE' then
    perform private.recompute_outfit_total(new.outfit_id);
    if old.outfit_id is distinct from new.outfit_id then
      perform private.recompute_outfit_total(old.outfit_id);
    end if;
    return new;
  else
    perform private.recompute_outfit_total(new.outfit_id);
    return new;
  end if;
end;
$$;

revoke all on function private.handle_outfit_items_change() from public, anon, authenticated;

create trigger recompute_outfit_total_after_items_change
  after insert or update or delete on public.outfit_items
  for each row execute function private.handle_outfit_items_change();

create table public.fit_profiles (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null unique references public.profiles (id) on delete cascade,
  height_cm numeric(5, 1) not null check (height_cm between 120 and 230),
  weight_kg numeric(5, 1) not null check (weight_kg between 30 and 200),
  preferred_fit text not null check (preferred_fit in ('slim', 'regular', 'relaxed')),
  chest_cm numeric(5, 1) check (chest_cm is null or chest_cm between 60 and 160),
  waist_cm numeric(5, 1) check (waist_cm is null or waist_cm between 50 and 150),
  hip_cm numeric(5, 1) check (hip_cm is null or hip_cm between 65 and 170),
  recommended_size text check (recommended_size is null or recommended_size in ('XS', 'S', 'M', 'L', 'XL', 'XXL')),
  confidence_pct integer check (confidence_pct is null or confidence_pct between 0 and 100),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create trigger set_fit_profiles_updated_at
  before update on public.fit_profiles
  for each row execute function public.set_updated_at();

-- Row Level Security & explicit privileges
alter table public.outfits enable row level security;
alter table public.outfit_items enable row level security;
alter table public.fit_profiles enable row level security;

revoke all on table public.outfits from public, anon, authenticated;
grant select on table public.outfits to anon, authenticated;
grant insert (user_id, title, occasion, notes, visibility, share_token) on table public.outfits to authenticated;
grant update (title, occasion, notes, visibility, share_token) on table public.outfits to authenticated;
grant delete on table public.outfits to authenticated;
grant all on table public.outfits to service_role;

revoke all on table public.outfit_items from public, anon, authenticated;
grant select on table public.outfit_items to anon, authenticated;
grant insert (outfit_id, product_id, product_size_id, slot) on table public.outfit_items to authenticated;
grant update (product_id, product_size_id, slot) on table public.outfit_items to authenticated;
grant delete on table public.outfit_items to authenticated;
grant all on table public.outfit_items to service_role;

revoke all on table public.fit_profiles from public, anon, authenticated;
grant select, insert, update, delete on table public.fit_profiles to authenticated;
grant all on table public.fit_profiles to service_role;

-- Outfits policies (NOTE: 'unlisted' intentionally excluded from broad SELECT policy)
create policy outfits_select_public
  on public.outfits
  for select
  to anon, authenticated
  using (visibility = 'public');

create policy outfits_select_own
  on public.outfits
  for select
  to authenticated
  using ((select auth.uid()) = user_id);

create policy outfits_insert_own
  on public.outfits
  for insert
  to authenticated
  with check ((select auth.uid()) = user_id);

create policy outfits_update_own
  on public.outfits
  for update
  to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

create policy outfits_delete_own
  on public.outfits
  for delete
  to authenticated
  using ((select auth.uid()) = user_id);

-- Outfit items policies mirror parent outfit ownership/visibility
create policy outfit_items_select_public
  on public.outfit_items
  for select
  to anon, authenticated
  using (
    exists (
      select 1
      from public.outfits o
      where o.id = outfit_items.outfit_id
        and o.visibility = 'public'
    )
  );

create policy outfit_items_select_own
  on public.outfit_items
  for select
  to authenticated
  using (
    exists (
      select 1
      from public.outfits o
      where o.id = outfit_items.outfit_id
        and o.user_id = (select auth.uid())
    )
  );

create policy outfit_items_insert_own
  on public.outfit_items
  for insert
  to authenticated
  with check (
    exists (
      select 1
      from public.outfits o
      where o.id = outfit_items.outfit_id
        and o.user_id = (select auth.uid())
    )
  );

create policy outfit_items_update_own
  on public.outfit_items
  for update
  to authenticated
  using (
    exists (
      select 1
      from public.outfits o
      where o.id = outfit_items.outfit_id
        and o.user_id = (select auth.uid())
    )
  )
  with check (
    exists (
      select 1
      from public.outfits o
      where o.id = outfit_items.outfit_id
        and o.user_id = (select auth.uid())
    )
  );

create policy outfit_items_delete_own
  on public.outfit_items
  for delete
  to authenticated
  using (
    exists (
      select 1
      from public.outfits o
      where o.id = outfit_items.outfit_id
        and o.user_id = (select auth.uid())
    )
  );

-- Fit profiles policies (strictly owner-only)
create policy fit_profiles_select_own
  on public.fit_profiles
  for select
  to authenticated
  using ((select auth.uid()) = user_id);

create policy fit_profiles_insert_own
  on public.fit_profiles
  for insert
  to authenticated
  with check ((select auth.uid()) = user_id);

create policy fit_profiles_update_own
  on public.fit_profiles
  for update
  to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

create policy fit_profiles_delete_own
  on public.fit_profiles
  for delete
  to authenticated
  using ((select auth.uid()) = user_id);
