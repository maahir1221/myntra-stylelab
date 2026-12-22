# Myntra StyleLab — Setup & Demo Runbook

Guide for bringing up the hosted Supabase database, verifying backend endpoints, and running a smooth hackathon demo.

---

## 1. Hosted Supabase Setup

> **Current status:** Local migrations (`001–008`), `supabase/seed.sql` (32 products), and `.env.example` are ready on branch `feature/backend`. No hosted Supabase project is linked yet and no remote migrations have been applied.

### Step 1 — Create/Configure Project
1. Create a Supabase project (PostgreSQL 15+ / 17).
2. In **Authentication → Providers → Email**, ensure **Email** sign-in is enabled.
3. Keep **Anonymous Sign-Ins** disabled (MVP uses email/password auth).
4. *(Optional for fast hackathon testing)* Disable email confirmations under **Authentication → Providers → Email → Confirm email** so newly signed-up demo users can sign in immediately.

### Step 2 — Configure Environment Variables
Copy `.env.example` to `.env.local` (never commit `.env.local`):

```bash
cp .env.example .env.local
```

Fill in:
- `NEXT_PUBLIC_SUPABASE_URL` — Project API URL from **Settings → API**
- `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` — Publishable client key (preferred over legacy anon key)
- `SUPABASE_SECRET_KEY` — Server-only secret key (**never** expose with `NEXT_PUBLIC_`)
- `NEXT_PUBLIC_APP_URL` — `http://localhost:3000` (or deployed app URL)
- `SUPABASE_DB_URL` — Optional direct Postgres URI for CLI/psql seeding

### Step 3 — Link & Push Migrations (Run only after explicit approval)

```bash
npx supabase login
npx supabase link --project-ref <your-project-ref>
npx supabase db push
```

Migration order applied automatically:
1. `20261222062433_extensions_and_helpers.sql`
2. `20261222062435_profiles_and_auth_trigger.sql`
3. `20261222062437_catalog_tables.sql`
4. `20261222062439_outfits_and_fit_profiles.sql`
5. `20261222062441_cart_orders_feedback.sql`
6. `20261222062443_checkout_rpc_and_analytics.sql`
7. `20261222063523_outfit_rpc_wrappers.sql`
8. `20261222064820_checkout_rpc_wrapper.sql`

### Step 4 — Seed Product Catalogue (32 products)
Run [`supabase/seed.sql`](../supabase/seed.sql) in the **Supabase SQL Editor** (or via `psql "$SUPABASE_DB_URL" -f supabase/seed.sql`). It is idempotent and safe to re-run.

Expected counts after seeding:
- `public.products`: **32** (8 tops, 8 bottoms, 8 footwear, 8 accessories — 2 per category × occasion)
- `public.product_sizes`: **139** rows (tops: 8×6=48, bottoms: 8×4=32, footwear: 8×6=48, belt: 4, other accessories: 7).

### Step 5 — Run Security Advisors
```bash
npx supabase db advisors
```
Confirm zero RLS, `SECURITY DEFINER`, or exposed-table warnings.

### Step 6 — Provision Demo Admin Account (for Store Insights)
1. Sign up a demo user via email/password (e.g. `admin-demo@example.com`).
2. Promote the account via **server-controlled `app_metadata`** (never `user_metadata`) using the Supabase Dashboard or SQL Editor:

```sql
update auth.users
set raw_app_meta_data = coalesce(raw_app_meta_data, '{}'::jsonb) || '{"role": "admin"}'::jsonb
where email = 'admin-demo@example.com';
```

3. Sign out and sign back in so the refreshed JWT contains `app_metadata.role = "admin"`.

---

## 2. Live Smoke-Test Checklist (Once Supabase Is Linked)

1. `GET /api/products` → returns `items` (12 of 32), `total: 32`.
2. `GET /api/products?category=top&occasion=ethnic&size=m&sort=price_asc` → returns filtered ethnic tops in stock for `M`.
3. `GET /api/products/anouk-embroidered-festive-kurta` → returns full product + sizes.
4. `POST /api/fit/recommend` (height/weight + with `chestCm`) → returns deterministic `recommendedSize`, `productSizeId`, `fitScore`, `scoreType: "heuristic"`, and disclaimer.
5. Sign in as shopper → `POST /api/outfits` (`visibility: "unlisted"`) → verify `shareUrl` works anonymously via `GET /api/outfits/shared/<token>`, then `PATCH` to `private` and confirm token returns `404`.
6. `POST /api/cart` twice with same `productSizeId` → verify quantities merge cleanly.
7. `POST /api/orders` with `idempotencyKey` → verify `201`, stock decremented, cart cleared; retry same request → verify `200` with `replayed: true` and no duplicate order.
8. `POST /api/feedback` for that `orderItemId` → verify `201`; retry → verify `409`; check `GET /api/orders/[id]` shows `feedbackSubmitted: true`.
9. `GET /api/insights` as shopper → verify `403 FORBIDDEN`.
10. `GET /api/insights` as admin → verify `200` with populated `overview`, `mostSavedOutfits`, `popularProducts`, `sizingIssues`, `fitDistribution`, and `returnReasons`.

---

## 3. 3-Minute Hackathon Judge Demo Flow

1. **Smart Catalog:** Filter to *Ethnic → Tops → Size M → Price low to high*; show real INR prices formatted from integer paise.
2. **Smart Size Advisor:** Pick a kurta, enter `172 cm / 68 kg / Regular`, show the heuristic score + explanation + disclaimer, then add `chestCm` and switch to `Relaxed` to show live recommendation updates.
3. **Outfit Builder & Share Link:** Combine `Top + Bottom + Footwear`, save as `Unlisted`, copy `shareUrl`, open in an incognito window to prove the link works with zero PII leaked.
4. **Cart & Atomic Mock Checkout:** Add the recommended size, show free shipping threshold (`₹999`), place order, show server-generated `MSL-...` order confirmation & empty cart.
5. **Fit Feedback Loop:** Submit `"Too loose"` + return reason `"Size too large"` on the confirmed order item; show `feedbackSubmitted: true` in Order History.
6. **Store Insights (Admin):** Switch to admin demo account, open Store Insights, show KPI cards, 5-bucket fit distribution, return reasons, and sizing alert with sample size (`n`).
