-- 003: Fashion catalog tables (products and product_sizes)
-- All monetary values are stored in integer INR paise (100 paise = ₹1.00).

create table public.products (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique check (slug ~ '^[a-z0-9-]+$'),
  sku_code text not null unique,
  title text not null check (char_length(btrim(title)) between 2 and 160),
  brand text not null check (char_length(btrim(brand)) between 1 and 80),
  description text not null default '',
  category text not null check (category in ('top', 'bottom', 'footwear', 'accessory')),
  occasion text not null check (occasion in ('casual', 'ethnic', 'party', 'office')),
  gender text not null default 'unisex' check (gender in ('men', 'women', 'unisex')),
  fit_type text not null default 'regular' check (fit_type in ('slim', 'regular', 'relaxed')),
  color_primary text not null,
  color_hex text check (color_hex is null or color_hex ~ '^#[0-9A-Fa-f]{6}$'),
  fabric text,
  price_paise integer not null check (price_paise > 0),
  mrp_paise integer not null check (mrp_paise >= price_paise),
  currency text not null default 'INR' check (currency = 'INR'),
  image_url text not null check (image_url ~ '^https?://|^/'),
  gallery_urls text[] not null default '{}',
  style_tags text[] not null default '{}',
  status text not null default 'draft' check (status in ('draft', 'published', 'archived')),
  search_vector tsvector generated always as (
    to_tsvector(
      'english',
      coalesce(title, '') || ' ' ||
      coalesce(brand, '') || ' ' ||
      coalesce(description, '') || ' ' ||
      coalesce(color_primary, '')
    )
  ) stored,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

comment on column public.products.price_paise is 'Sale price in integer INR paise (149900 = ₹1,499.00).';
comment on column public.products.mrp_paise is 'Maximum retail price in integer INR paise (>= price_paise).';

create index products_published_filter_idx
  on public.products (category, occasion, price_paise)
  where status = 'published';

create index products_published_occasion_price_idx
  on public.products (occasion, price_paise)
  where status = 'published';

create index products_published_search_gin_idx
  on public.products using gin (search_vector)
  where status = 'published';

create index products_published_style_tags_gin_idx
  on public.products using gin (style_tags)
  where status = 'published';

create trigger set_products_updated_at
  before update on public.products
  for each row execute function public.set_updated_at();

create table public.product_sizes (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references public.products (id) on delete cascade,
  size_label text not null check (size_label = upper(btrim(size_label)) and char_length(size_label) between 1 and 12),
  size_type text not null default 'apparel' check (size_type in ('apparel', 'waist', 'footwear', 'one_size')),
  stock_qty integer not null default 0 check (stock_qty >= 0),
  price_delta_paise integer not null default 0,
  chest_cm numeric(5, 1) check (chest_cm is null or chest_cm between 60 and 160),
  waist_cm numeric(5, 1) check (waist_cm is null or waist_cm between 50 and 150),
  hip_cm numeric(5, 1) check (hip_cm is null or hip_cm between 65 and 170),
  recommended_min_height_cm integer check (recommended_min_height_cm is null or recommended_min_height_cm between 120 and 230),
  recommended_max_height_cm integer check (recommended_max_height_cm is null or recommended_max_height_cm between 120 and 230),
  recommended_min_weight_kg numeric(5, 1) check (recommended_min_weight_kg is null or recommended_min_weight_kg between 30 and 200),
  recommended_max_weight_kg numeric(5, 1) check (recommended_max_weight_kg is null or recommended_max_weight_kg between 30 and 200),
  is_available boolean generated always as (stock_qty > 0) stored,
  sort_order integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint product_sizes_product_size_label_key unique (product_id, size_label),
  constraint product_sizes_id_product_id_key unique (id, product_id),
  constraint product_sizes_height_range_chk check (
    recommended_min_height_cm is null
    or recommended_max_height_cm is null
    or recommended_min_height_cm <= recommended_max_height_cm
  ),
  constraint product_sizes_weight_range_chk check (
    recommended_min_weight_kg is null
    or recommended_max_weight_kg is null
    or recommended_min_weight_kg <= recommended_max_weight_kg
  )
);

comment on column public.product_sizes.price_delta_paise is 'Signed integer INR paise offset added to products.price_paise.';

create index product_sizes_product_id_idx on public.product_sizes (product_id);
create index product_sizes_available_label_idx
  on public.product_sizes (size_label, product_id)
  where stock_qty > 0;

create trigger set_product_sizes_updated_at
  before update on public.product_sizes
  for each row execute function public.set_updated_at();

-- Row Level Security & explicit privileges (public read for published catalog only; writes via service_role)
alter table public.products enable row level security;
alter table public.product_sizes enable row level security;

revoke all on table public.products from public, anon, authenticated;
grant select on table public.products to anon, authenticated;
grant all on table public.products to service_role;

revoke all on table public.product_sizes from public, anon, authenticated;
grant select on table public.product_sizes to anon, authenticated;
grant all on table public.product_sizes to service_role;

create policy products_select_published
  on public.products
  for select
  to anon, authenticated
  using (status = 'published');

create policy product_sizes_select_published
  on public.product_sizes
  for select
  to anon, authenticated
  using (
    exists (
      select 1
      from public.products p
      where p.id = product_sizes.product_id
        and p.status = 'published'
    )
  );
