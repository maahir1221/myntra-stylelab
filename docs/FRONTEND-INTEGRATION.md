# Frontend Integration & Handoff Guide

Everything the frontend engineer needs to connect the Next.js UI directly to the `feature/backend` APIs without modifying backend code.

---

## 1. Environment Variables (Names Only)

Copy [`.env.example`](../.env.example) to `.env.local` and fill in values from your hosted Supabase project:

| Variable | Scope | Required By |
|---|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` | Public (browser + server) | All API routes & browser auth client |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | Public (browser + server) | Public catalog, user SSR auth, browser auth client |
| `NEXT_PUBLIC_APP_URL` | Public (browser + server) | Shareable outfit URLs (e.g. `http://localhost:3000`) |
| `SUPABASE_SECRET_KEY` | **Server-only** (never `NEXT_PUBLIC_`) | Outfit RPCs, shared token lookup, atomic checkout, admin insights |
| `SUPABASE_DB_URL` | Local CLI / CI only (optional) | Direct migration/seed commands |

Never commit `.env.local` or expose `SUPABASE_SECRET_KEY` to any Client Component.

---

## 2. Shared Imports (Safe for Client & Server)

- **DTOs & enums:** `import type { ProductDTO, OutfitDTO, SharedOutfitDTO, FitRecommendationDTO, CartSummaryDTO, OrderDTO, FitFeedbackWithContextDTO, StoreInsightsDTO, PaginatedResponse, ApiErrorEnvelope } from "@/types/domain";`
- **Money formatting/conversion:** `import { formatPaise, paiseToInr, inrToPaise, calculateDiscountPct } from "@/lib/money";`
- **Optional client pre-validation (Zod v4):** `import { signUpSchema, signInSchema, productQuerySchema, createOutfitSchema, fitRecommendRequestSchema, addToCartSchema, checkoutSchema, fitFeedbackSchema, insightsQuerySchema } from "@/lib/validators/shared";`

---

## 3. Authentication Setup (Email / Password MVP)

Backend routes read Supabase session cookies automatically via `lib/supabase/server.ts` (`@supabase/ssr`). In the browser, create a lightweight Supabase client using `@supabase/ssr`:

```ts
// Example: frontend-owned lib/supabase/browser.ts
import { createBrowserClient } from "@supabase/ssr";

export function createSupabaseBrowserClient() {
  return createBrowserClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!
  );
}
```

Use `supabase.auth.signUp({ email, password, options: { data: { full_name } } })`, `supabase.auth.signInWithPassword({ email, password })`, and `supabase.auth.signOut()`. The DB trigger `private.handle_new_user()` automatically creates the matching `public.profiles` row.

- All authenticated `fetch()` calls from the same origin automatically include the Supabase Auth cookies.
- If an API returns `401 UNAUTHENTICATED`, redirect to the sign-in screen.
- If `GET /api/insights` returns `403 FORBIDDEN`, show an admin-only access notice.
- Note: Email/password auth is configured in Supabase; no custom `/api/auth/*` wrapper routes are needed.

---

## 4. Page-to-API Wiring Map

| UI Feature / Screen | API Calls | Notes |
|---|---|---|
| Catalog & Smart Filters | `GET /api/products?...` | Send `minPricePaise` / `maxPricePaise` via `inrToPaise()`. Pass `size=m` to filter to stocked sizes; cards still receive all sizes. |
| Product Detail | `GET /api/products/[slug-or-uuid]` | Disable size chips where `!size.isAvailable`. Display `calculateDiscountPct(mrpPaise, pricePaise)`. |
| Smart Size Advisor | `POST /api/fit/recommend` | Works for guests too! Show `fitScore` as **heuristic estimate**, show `explanation` & `disclaimer`. Handle `422 FOOTWEAR_SIZE_REQUIRES_FOOT_LENGTH` and `422 WAIST_MEASUREMENT_REQUIRED`. |
| Outfit Builder (Lookbook) | `POST /api/outfits`, `GET /api/outfits`, `PATCH /api/outfits/[id]`, `DELETE /api/outfits/[id]` | Enforce `top` + `bottom` selected in UI; `footwear`/`accessory` optional; 1 item per slot. Always show server `totalPricePaise`. |
| Shareable Outfit Page | App page `/outfits/shared/[token]` → `GET /api/outfits/shared/[token]` | Works for guests when outfit visibility is `unlisted` or `public`. Returns no owner PII. |
| Cart Drawer / Page | `GET /api/cart`, `POST /api/cart`, `PATCH /api/cart/[id]`, `DELETE /api/cart/[id]` | Mutations return updated `cart` summary (`subtotalPaise`, `itemCount`) to sync badge state in 1 roundtrip. |
| Mock Checkout | `POST /api/orders` | Send `crypto.randomUUID()` as `idempotencyKey` (or `Idempotency-Key` header). Free shipping at `>= 99900` paise (`₹999`), else `4900` paise (`₹49`). No payment UI required beyond mock confirmation. |
| Order History & Detail | `GET /api/orders`, `GET /api/orders/[id]` | Use `item.feedbackSubmitted` to disable/hide the "Give Fit Feedback" action. |
| Post-Order Fit Feedback | `POST /api/feedback`, `GET /api/feedback` | Map UI label **"As expected"** to `fitRating: "perfect"`. Require non-`"none"` `returnReason` only when `isReturnRequested: true`. |
| Store Insights Dashboard | `GET /api/insights?days=30` | Admin-only. Render `overview`, `mostSavedOutfits`, `popularProducts`, `sizingIssues` (show `feedbackCount` sample size!), `fitDistribution` (always 5 buckets), and `returnReasons`. |

---

## 5. Missing Product Images & Asset Handoff Needs

**All 64 image paths referenced by `supabase/seed.sql` are currently missing from `public/images/catalog/`.**

`public/` currently contains only starter Next.js SVGs (`file.svg`, `globe.svg`, `next.svg`, `vercel.svg`, `window.svg`).

- **32 primary images:** `/images/catalog/<slug>.jpg` (e.g. `/images/catalog/roadster-linen-casual-shirt.jpg`)
- **32 gallery images:** `/images/catalog/<slug>-alt.jpg`

**Options to resolve before the demo:**
1. Add matching `.jpg` files under `public/images/catalog/` for all 32 slugs in [`supabase/seed.sql`](../supabase/seed.sql), **or**
2. Upload product photos to a public Supabase Storage bucket or image CDN and update `image_url` / `gallery_urls` in `supabase/seed.sql` (and configure `images.remotePatterns` in `next.config.ts` if using `next/image`), **or**
3. Provide a graceful client-side fallback placeholder image while assets are being prepared.

---

## 6. Recommended Loading & Error UI States

- **Standard error parsing:** All non-2xx responses return `ApiErrorEnvelope` (`{ error: { code, message, details? } }`). Show field-level validation messages from `error.details` when `code === "VALIDATION_ERROR"`.
- **Loading skeletons:** Disable mutation buttons (`Save Outfit`, `Add to Cart`, `Place Order`, `Submit Feedback`) while requests are in flight; use `idempotencyKey` on `POST /api/orders` to protect against double-clicks.
- **Auth & config banners:** Redirect `401 UNAUTHENTICATED` to sign-in; show an admin-only notice for `403 FORBIDDEN` on `/api/insights`; surface a clear setup banner if `503 DATABASE_NOT_CONFIGURED` occurs in local dev.
- **Empty & null-safe chart states:** Handle `items.length === 0` for catalog/outfits/orders/feedback, and treat `percentage === null` / `tightPct === null` in `StoreInsightsDTO` as `"No feedback yet"` (never render `NaN%`).

### Minimal `fetch` Helper Pattern

```ts
import type { ApiErrorEnvelope } from "@/types/domain";

export async function apiFetch<T>(url: string, init?: RequestInit): Promise<T> {
  const res = await fetch(url, {
    ...init,
    headers: { "Content-Type": "application/json", ...init?.headers },
  });
  if (!res.ok) {
    const body = (await res.json()) as ApiErrorEnvelope;
    throw new Error(body.error?.message ?? `Request failed (${res.status})`);
  }
  return (await res.json()) as T;
}
```

---

## 7. Important Handoff Notes

1. **No dedicated `profiles` / `fit_profiles` REST routes yet:** Those tables exist in migrations `002` and `004` with owner-only RLS, so the frontend can either read/upsert them directly via the Supabase browser client (using RLS) or request API routes in a follow-up sprint. `POST /api/fit/recommend` works statelessly without saved `fit_profiles`.
2. **Next.js 16 (`cacheComponents: true`):** Read `AGENTS.md` and `node_modules/next/dist/docs/` before adding Server Components that read `cookies()`/`headers()`. Wrap cookie-dependent subtrees in `<Suspense>`.
3. **Do not modify backend files under `app/api/`, `lib/`, `types/`, or `supabase/`** without coordinating contracts.
4. **Add a clean route page** at `app/outfits/shared/[token]/page.tsx` so copied `shareUrl` links from `POST /api/outfits` resolve directly in the browser.
