# Myntra StyleLab — Database Architecture & Shared Contracts

## Overview

This document describes the PostgreSQL schema (Supabase), Row Level Security (RLS) policies, atomic transaction functions, monetary conventions, and shared TypeScript contracts for **Myntra StyleLab**.

- **Target platform:** Hosted Supabase (PostgreSQL 15+ / 17)
- **Authentication:** Email/password via Supabase Auth (`auth.users`)
- **Exposed Data API schemas:** `public` (and `graphql_public`)
- **Non-exposed internal schemas:** `private` (privileged transactional RPCs/triggers) and `analytics` (admin-only Store Insights views)

---

## Monetary Convention (Integer INR Paise)

All monetary columns and API DTO fields store **exact integer minor units (paise)** with `currency = 'INR'` (`100 paise = ₹1.00`) to avoid floating-point rounding bugs.

| Representation | Example (₹1,499) | Example (₹1,499.50) |
|---|---|---|
| PostgreSQL column (`*_paise integer`) | `149900` | `149950` |
| API DTO (`*Paise: number`) | `149900` | `149950` |
| `paiseToInr(paise)` | `1499` | `1499.5` |
| `inrToPaise(inr)` | `149900` | `149950` |
| `formatPaise(paise)` | `"₹1,499"` | `"₹1,499.50"` |

Import conversion helpers from [`lib/money.ts`](../lib/money.ts) and domain types from [`types/domain.ts`](../types/domain.ts).

---

## Entity-Relationship Diagram

```mermaid
erDiagram
    AUTH_USERS ||--|| PROFILES : "1:1 id"
    PROFILES ||--o| FIT_PROFILES : "default profile"
    PROFILES ||--o{ OUTFITS : "owns"
    PROFILES ||--o{ CART_ITEMS : "holds"
    PROFILES ||--o{ ORDERS : "places"
    PROFILES ||--o{ FIT_FEEDBACK : "submits"

    PRODUCTS ||--o{ PRODUCT_SIZES : "has sizes"
    OUTFITS ||--|{ OUTFIT_ITEMS : "top+bottom req"
    PRODUCTS ||--o{ OUTFIT_ITEMS : "referenced"
    PRODUCT_SIZES ||--o{ OUTFIT_ITEMS : "optional size"

    PRODUCTS ||--o{ CART_ITEMS : "in cart"
    PRODUCT_SIZES ||--o{ CART_ITEMS : "selected size"
    OUTFITS ||--o{ CART_ITEMS : "source outfit"

    ORDERS ||--|{ ORDER_ITEMS : "snapshots"
    PRODUCTS ||--o{ ORDER_ITEMS : "referenced"
    PRODUCT_SIZES ||--o{ ORDER_ITEMS : "purchased size"

    ORDER_ITEMS ||--o| FIT_FEEDBACK : "rated once"
    PRODUCTS ||--o{ FIT_FEEDBACK : "aggregated"
```

---

## Migration Sequence

| File | Contents |
|---|---|
| `supabase/migrations/20261222062433_extensions_and_helpers.sql` | `private` and `analytics` schemas, `public.set_updated_at()`, `private.is_admin()`, `private.generate_share_token()` |
| `supabase/migrations/20261222062435_profiles_and_auth_trigger.sql` | `public.profiles`, `private.handle_new_user()` trigger on `auth.users`, RLS & column grants |
| `supabase/migrations/20261222062437_catalog_tables.sql` | `public.products`, `public.product_sizes`, FTS/partial/FK indexes, RLS (public read for `published`) |
| `supabase/migrations/20261222062439_outfits_and_fit_profiles.sql` | `public.outfits`, `public.outfit_items`, `public.fit_profiles`, `private.recompute_outfit_total()`, RLS |
| `supabase/migrations/20261222062441_cart_orders_feedback.sql` | `public.cart_items`, `public.orders`, `public.order_items`, `public.fit_feedback`, `private.sync_fit_feedback_snapshot()`, RLS |
| `supabase/migrations/20261222062443_checkout_rpc_and_analytics.sql` | `private.create_outfit_with_items()`, `private.get_outfit_by_share_token()`, `private.place_order_atomic()`, `analytics.*` views |
| `supabase/migrations/20261222063523_outfit_rpc_wrappers.sql` | `private.update_outfit_with_items()` + `service_role`-only `public` wrappers for outfit create/update/share lookup |
| `supabase/migrations/20261222064820_checkout_rpc_wrapper.sql` | `service_role`-only `public.place_order_atomic()` wrapper |
| `supabase/seed.sql` | Idempotent **32-product** catalog (`4 categories x 4 occasions`, 2 per cell) with realistic INR paise pricing, product-specific sizes, and measurement ranges |

---

## Key Business & Security Rules

1. **Email/password Auth MVP** (`enable_anonymous_sign_ins = false` in `supabase/config.jsonc`). Profile rows are created automatically by `private.handle_new_user()` on `auth.users` insert; admin roles are stored **only** in `auth.users.raw_app_meta_data` (`{"role": "admin"}`), never in `profiles` or `raw_user_meta_data`.
2. **Public catalog reads:** `anon` and `authenticated` can `SELECT` only `products` where `status = 'published'` and their `product_sizes`. Catalog writes require `service_role`.
3. **Outfit slots & sharing:**
   - Each outfit allows **one item per slot** (`UNIQUE (outfit_id, slot)`).
   - **`top` and `bottom` are required**; `footwear` and `accessory` are optional — enforced atomically by `private.create_outfit_with_items()` and `outfitItemsSchema` in [`lib/validators/shared.ts`](../lib/validators/shared.ts).
   - `visibility = 'unlisted'` outfits are intentionally **excluded** from RLS list queries so tokens cannot be enumerated via `/rest/v1/outfits`. Fetch them exclusively through `private.get_outfit_by_share_token(token)` from a Next.js Route Handler (omitting owner ID/email).
   - `outfits.total_price_paise` is excluded from client `INSERT`/`UPDATE` grants and maintained by DB trigger.
4. **Atomic mock checkout (`private.place_order_atomic`):**
   - Idempotent via `(user_id, idempotency_key)` partial unique index.
   - Locks `cart_items` and `product_sizes` rows ordered by `product_size_id ASC` (`FOR UPDATE`) to prevent race conditions and deadlocks.
   - Computes authoritative prices strictly on the server from `products.price_paise + product_sizes.price_delta_paise`.
   - MVP shipping rule: free at `>= 99900` paise (`₹999`), otherwise `4900` paise (`₹49`).
   - Snapshots title, brand, image URL, size label, and unit price into `order_items`, decrements `product_sizes.stock_qty`, and clears `cart_items` in a single transaction.
5. **Post-order fit feedback:**
   - Allowed only for purchased `order_items` belonging to the authenticated user with parent `orders.status IN ('confirmed', 'shipped', 'delivered', 'returned')`.
   - Composite FK `(order_item_id, product_id)` and `BEFORE INSERT/UPDATE` trigger lock `product_id` and `purchased_size_label` to the order snapshot.
6. **Admin-only Store Insights:**
   - Views `analytics.most_saved_outfits`, `analytics.top_sizing_issues`, and `analytics.return_reason_breakdown` live in the non-exposed `analytics` schema with `security_invoker = true` and `REVOKE ALL FROM public, anon, authenticated`.
   - Only `service_role` may read them (inside `GET /api/insights` after verifying `user.app_metadata?.role === 'admin'`).
7. **Service key hygiene:**
   - Never prefix `SUPABASE_SECRET_KEY` with `NEXT_PUBLIC_`.
   - Browser clients use only `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`.

---

## Remaining Setup Steps for Hosted Supabase

1. Create a hosted Supabase project (or retrieve your existing project ref) and ensure **Email** provider is enabled with **Anonymous Sign-Ins** disabled.
2. Copy `.env.example` to `.env.local` and fill in:
   - `NEXT_PUBLIC_SUPABASE_URL`
   - `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`
   - `SUPABASE_SECRET_KEY` (server-only)
   - `NEXT_PUBLIC_APP_URL`
   - `SUPABASE_DB_URL` (optional, for CLI migrations)
3. Link and push migrations (only once approved):
   ```bash
   npx supabase login
   npx supabase link --project-ref <your-project-ref>
   npx supabase db push
   ```
4. Load the catalog seed (via Supabase SQL Editor or `psql "$SUPABASE_DB_URL" -f supabase/seed.sql`).
5. Grant admin role to your demo Store Insights user via Supabase Dashboard or Auth Admin API (`app_metadata: { role: "admin" }` — **not** `user_metadata`).
6. Run `npx supabase db advisors` (requires linked project) to confirm zero RLS or security advisor warnings.
