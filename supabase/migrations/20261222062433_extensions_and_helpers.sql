-- 001: Extensions, private/analytics schemas, and shared trigger helpers
-- Safe for PostgreSQL 15+ / 17 on Supabase.

-- Non-exposed schemas (NOT listed in Supabase Data API schemas).
create schema if not exists private;
create schema if not exists analytics;

revoke all on schema private from public, anon, authenticated;
revoke all on schema analytics from public, anon, authenticated;

grant usage on schema private to service_role;
grant usage on schema analytics to service_role;

-- Generic updated_at maintenance trigger.
create or replace function public.set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

-- Helper to check admin role strictly from server-controlled app_metadata.
-- Never use user_metadata / raw_user_meta_data for authorization.
create or replace function private.is_admin()
returns boolean
language sql
stable
set search_path = ''
as $$
  select coalesce((select auth.jwt() -> 'app_metadata' ->> 'role'), '') = 'admin';
$$;

revoke all on function private.is_admin() from public, anon, authenticated;
grant execute on function private.is_admin() to service_role;

-- URL-safe CSPRNG token generator using built-in gen_random_uuid() (122 bits entropy).
-- Avoids schema dependency on pgcrypto extension placement.
create or replace function private.generate_share_token()
returns text
language sql
volatile
set search_path = ''
as $$
  select replace(gen_random_uuid()::text, '-', '');
$$;

revoke all on function private.generate_share_token() from public, anon, authenticated;
grant execute on function private.generate_share_token() to service_role;
