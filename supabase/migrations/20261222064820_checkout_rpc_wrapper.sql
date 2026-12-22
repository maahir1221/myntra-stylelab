-- 008: service_role-only public RPC wrapper for atomic checkout
-- Because `private` is intentionally NOT exposed via PostgREST, this thin wrapper lets
-- server-only Next.js Route Handlers invoke private.place_order_atomic safely.
-- EXECUTE is explicitly revoked from PUBLIC, anon, and authenticated.

create or replace function public.place_order_atomic(
  p_user_id uuid,
  p_shipping_name text,
  p_shipping_address jsonb,
  p_idempotency_key text default null
)
returns uuid
language sql
security definer
set search_path = ''
as $$
  select private.place_order_atomic(
    p_user_id,
    p_shipping_name,
    p_shipping_address,
    p_idempotency_key
  );
$$;

revoke all on function public.place_order_atomic(uuid, text, jsonb, text) from public, anon, authenticated;
grant execute on function public.place_order_atomic(uuid, text, jsonb, text) to service_role;
