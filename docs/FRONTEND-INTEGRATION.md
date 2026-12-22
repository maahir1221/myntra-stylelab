# Frontend Integration & Handoff Guide

Practical integration guide for connecting the Myntra StyleLab frontend to the existing backend APIs on `feature/backend` / `feature/frontend`.

- **Central API reference:** [API.md](API.md)
- **Category & slot mapping:** [PRODUCT-CATEGORY-MAPPING.md](PRODUCT-CATEGORY-MAPPING.md)
- **Database schema & migrations:** [database-schema.md](database-schema.md)
- **Setup & demo runbook:** [DEMO.md](DEMO.md)

---

## 1. Local Setup Prerequisites & Environment Variables

Copy [`.env.example`](../.env.example) to `.env.local` (never commit `.env.local`):

| Variable | Scope | Purpose |
|---|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` | Public | Hosted Supabase project API URL |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | Public | Publishable client key (preferred over legacy anon key) |
| `NEXT_PUBLIC_APP_URL` | Public | Base URL for outfit `shareUrl` links (`http://localhost:3000`) |
| `SUPABASE_SECRET_KEY` | **Server-only** | Privileged key for outfit RPCs, share-token lookup, atomic checkout, and admin insights |
| `SUPABASE_DB_URL` | Local CLI / CI only | Optional direct Postgres URL for migration/seed CLI commands |

**Shared imports (safe in Client & Server Components):**
- Types: `@/types/domain` (`ProductDTO`, `OutfitDTO`, `SharedOutfitDTO`, `FitRecommendationDTO`, `CartSummaryDTO`, `OrderDTO`, `FitFeedbackWithContextDTO`, `StoreInsightsDTO`, `PaginatedResponse`, `ApiErrorEnvelope`)
- Money helpers: `@/lib/money` (`formatPaise`, `paiseToInr`, `inrToPaise`, `calculateDiscountPct`)
- Zod v4 validators: `@/lib/validators/shared`

---

## 2. Product Category Mapping Summary

| UI Label | Backend `category` / `slot` |
|---|---|
| Tops | `top` *(required in outfit)* |
| Bottoms | `bottom` *(required in outfit)* |
| Footwear | `footwear` *(optional)* |
| Accessories | `accessory` *(optional)* |

See [PRODUCT-CATEGORY-MAPPING.md](PRODUCT-CATEGORY-MAPPING.md) for editorial aliases (e.g. `outerwear` → `top`) and size types.

---

## 3. Current API Request & Response Examples

### Browse Catalogue (`GET /api/products?category=top&occasion=ethnic&size=m&sort=price_asc&page=1&limit=12`)
```json
{
  "items": [{ "id": "<uuid>", "slug": "anouk-embroidered-festive-kurta", "pricePaise": 189900, "mrpPaise": 299900, "sizes": [{ "id": "<size-uuid>", "sizeLabel": "M", "stockQty": 18, "isAvailable": true }] }],
  "page": 1,
  "limit": 12,
  "total": 2
}
```

### Create Outfit (`POST /api/outfits`, Auth required)
```json
// Request
{
  "title": "Festive Evening Look",
  "occasion": "ethnic",
  "visibility": "unlisted",
  "items": [
    { "slot": "top", "productId": "<top-uuid>", "productSizeId": "<top-size-uuid>" },
    { "slot": "bottom", "productId": "<bottom-uuid>", "productSizeId": "<bottom-size-uuid>" }
  ]
}
// Response 201: { "outfit": { "id": "...", "shareToken": "...", "shareUrl": "...", "totalPricePaise": 309800, "items": [...] } }
```

### Fit Recommendation (`POST /api/fit/recommend`, Public)
```json
// Current request contract (heightCm & weightKg are currently REQUIRED)
{ "productId": "<uuid>", "heightCm": 172, "weightKg": 68, "preferredFit": "regular", "chestCm": 97 }
// Response 200 (FitRecommendationDTO — unchanged in proposed contract)
{
  "recommendedSize": "M",
  "productSizeId": "<size-uuid>",
  "fitScore": 95,
  "scoreType": "heuristic",
  "alternativeSize": "L",
  "explanation": "Based on the product's size chart, your chest measurement, and your regular-fit preference (regular-cut item).",
  "measurementsSufficient": true,
  "disclaimer": "Estimated fit based on a heuristic size-chart match. Check the product measurements for greater confidence."
}
```

### Cart, Mock Checkout, Feedback & Insights Examples
```json
// POST /api/orders (Auth required) -> 201 { order, replayed: false } | 200 { order, replayed: true }
{
  "shippingName": "Aarav Sharma",
  "shippingAddress": { "line1": "12 MG Road", "city": "Bengaluru", "state": "KA", "postalCode": "560001", "phone": "9876543210" },
  "idempotencyKey": "550e8400-e29b-41d4-a716-446655440000"
}

// POST /api/feedback (Auth required) -> 201 FitFeedbackWithContextDTO
{
  "orderItemId": "<order-item-uuid>",
  "orderId": "<order-uuid>",
  "fitRating": "too_loose",
  "wouldExchangeSize": "size_down",
  "isReturnRequested": true,
  "returnReason": "size_too_large",
  "comment": "Sleeves felt loose around the wrists."
}

// GET /api/insights?days=30 (Admin only: app_metadata.role === "admin") -> 200 StoreInsightsDTO
{
  "overview": { "orderCount": 1, "confirmedOrderCount": 1, "cancelledOrderCount": 0, "unitsOrdered": 2, "orderValuePaise": 259800, "orderValueBasis": "order_totals", "feedbackCount": 1, "returnRequestCount": 1 },
  "fitDistribution": [{ "fitRating": "too_loose", "label": "Too loose", "count": 1, "percentage": 100 }],
  "returnReasons": [{ "returnReason": "size_too_large", "label": "Size too large", "count": 1, "percentage": 100 }]
}
```

---

## 4. Fit Advisor Contract Status & Proposal

- **Current implementation (`fitRecommendRequestSchema`, UNCHANGED):**
  - **Required:** `productId`, `heightCm` (`120–230`), `weightKg` (`30–200`), `preferredFit` (`slim | regular | relaxed`).
  - **Optional:** `chestCm` (`60–160`), `waistCm` (`50–150`), `hipCm` (`65–170`).
- **Confirmed compatibility gap:** Sending `{ "productId": "<top-uuid>", "preferredFit": "regular", "chestCm": 97 }` without `heightCm`/`weightKg` currently returns `400 VALIDATION_ERROR`.
- **Proposed compatible contract (pending team agreement — NOT applied yet):**
  - Make `heightCm` and `weightKg` optional/nullable while keeping existing `{ heightCm, weightKg, preferredFit }` requests 100% supported.
  - Require **either** a category-relevant body measurement (`chestCm` for `top`, `waistCm`/`hipCm` for `bottom`, `waistCm` for belts) **or** both `heightCm` and `weightKg` (for apparel fallback).
  - One-size accessories (`FREE`) need no measurements (`fitScore: 90`, `measurementsSufficient: true`).
  - Insufficient inputs return `400 VALIDATION_ERROR` (apparel) with field-level `details`, or `422 WAIST_MEASUREMENT_REQUIRED` (belts).
  - **Response format preserved identically** (`FitRecommendationDTO`, `scoreType: "heuristic"`, max `95` with body measurements, max `82` with height/weight fallback).
  - Saved `fit_profiles` schema remains unchanged (`heightCm` and `weightKg` stay required in DB unless a separate migration is approved).
- **Category limits:** Footwear returns `422 FOOTWEAR_SIZE_REQUIRES_FOOT_LENGTH`; belts without `waistCm` return `422 WAIST_MEASUREMENT_REQUIRED`; all sizes out of stock return `409 NO_AVAILABLE_SIZE`; closest match `< 35` returns `422 NO_SUITABLE_SIZE`.

---

## 5. Cart & Mock Checkout Sequence

1. **Add item:** `POST /api/cart` with `{ productId, productSizeId, quantity, sourceOutfitId? }` → `201 { item, cart }`. Duplicate `(user, productSizeId)` merges quantity (`1–10`).
2. **Adjust quantity:** `PATCH /api/cart/[id]` with `{ quantity }` → `200 { item, cart }`.
3. **Remove item:** `DELETE /api/cart/[id]` → `200 { deleted: true, id, cart }`.
4. **Place mock order:** `POST /api/orders` with `{ shippingName, shippingAddress, idempotencyKey }` (send a fresh `crypto.randomUUID()` per checkout attempt). Free shipping at `>= 99900` paise (`₹999`), else `4900` paise (`₹49`). Returns `201 { order, replayed: false }` or `200 { order, replayed: true }` on retry. No real payment processing.
5. **Order history:** `GET /api/orders` / `GET /api/orders/[id]` — use `item.feedbackSubmitted` to disable repeat feedback.
6. **Post-order fit feedback:** `POST /api/feedback` with `{ orderItemId, orderId?, fitRating, wouldExchangeSize?, isReturnRequested, returnReason, comment? }`. Map UI **"As expected"** → `fitRating: "perfect"`.

---

## 6. Expected Application Errors (`ApiErrorEnvelope`)

All non-2xx responses return `{ error: { code, message, details? } }`.

| Status | Common `error.code` | Recommended UI Handling |
|---|---|---|
| `400` | `VALIDATION_ERROR`, `INVALID_JSON`, `INVALID_*_ID`, `EMPTY_CART`, `QUANTITY_LIMIT_EXCEEDED`, `SLOT_CATEGORY_MISMATCH`, `ORDER_ITEM_ORDER_MISMATCH` | Show inline validation message (`error.details`). |
| `401` | `UNAUTHENTICATED` | Prompt user to sign in via Supabase email/password auth. |
| `403` | `FORBIDDEN` | Show admin-only notice on `/api/insights` (`app_metadata.role = "admin"`). |
| `404` | `*_NOT_FOUND` | Show empty/not-found card with back link. |
| `409` | `INSUFFICIENT_STOCK`, `SIZE_OUT_OF_STOCK`, `NO_AVAILABLE_SIZE`, `FEEDBACK_ALREADY_EXISTS` | Refresh product/order state and explain conflict. |
| `422` | `FOOTWEAR_SIZE_REQUIRES_FOOT_LENGTH`, `WAIST_MEASUREMENT_REQUIRED`, `NO_SUITABLE_SIZE`, `ORDER_NOT_ELIGIBLE_FOR_FEEDBACK` | Show domain guidance without pretending an estimate exists. |
| `503` | `DATABASE_NOT_CONFIGURED` | Show Supabase setup notice; offer explicit opt-in Dev Preview (never silent fallback). |

---

## 7. Image Inventory & Fallback Strategy

- **Available image assets on `feature/backend` worktree (`public/`):** default starter SVGs only (`file.svg`, `globe.svg`, `next.svg`, `vercel.svg`, `window.svg`). No product catalog or ghost-mannequin images are committed on `feature/backend`.
- **Available ghost-mannequin assets on separate `feature/frontend` working tree (`public/images/ghost/`, uncommitted):**
  - `hero-outfit.jpg` (homepage hero campaign visual)
  - `structured-linen-overshirt.png` → mapped to mock slug `structured-linen-overshirt` (`slot: "top"`)
  - `relaxed-pleated-wide-trousers.png` → mapped to mock slug `relaxed-pleated-wide-trousers` (`slot: "bottom"`)
  - `minimal-leather-loafers.png` → mapped to mock slug `minimal-leather-loafers` (`slot: "footwear"`)
  - *Note:* None of these 3 mock slugs match the 32 real `supabase/seed.sql` slugs below; real ghost-mannequin cutouts must be mapped to `seed.sql` slugs in `GHOST_ASSET_MAP` (`lib/frontend/ghost-assets.ts`).
- **Missing catalog images referenced by `supabase/seed.sql` (`64 / 64` missing — `public/images/catalog/` does not exist):**

| # | SKU | Category | Primary Path (Missing) | Gallery Path (Missing) |
|---|---|---|---|---|
| 01 | `MSL-TOP-001` | `top` | `/images/catalog/roadster-linen-casual-shirt.jpg` | `/images/catalog/roadster-linen-casual-shirt-alt.jpg` |
| 02 | `MSL-TOP-002` | `top` | `/images/catalog/hrx-heavyweight-cotton-tee.jpg` | `/images/catalog/hrx-heavyweight-cotton-tee-alt.jpg` |
| 03 | `MSL-TOP-003` | `top` | `/images/catalog/anouk-embroidered-festive-kurta.jpg` | `/images/catalog/anouk-embroidered-festive-kurta-alt.jpg` |
| 04 | `MSL-TOP-004` | `top` | `/images/catalog/manyavar-chikankari-mens-kurta.jpg` | `/images/catalog/manyavar-chikankari-mens-kurta-alt.jpg` |
| 05 | `MSL-TOP-005` | `top` | `/images/catalog/mango-satin-party-camisole.jpg` | `/images/catalog/mango-satin-party-camisole-alt.jpg` |
| 06 | `MSL-TOP-006` | `top` | `/images/catalog/jack-jones-velvet-party-shirt.jpg` | `/images/catalog/jack-jones-velvet-party-shirt-alt.jpg` |
| 07 | `MSL-TOP-007` | `top` | `/images/catalog/van-heusen-oxford-office-shirt.jpg` | `/images/catalog/van-heusen-oxford-office-shirt-alt.jpg` |
| 08 | `MSL-TOP-008` | `top` | `/images/catalog/allen-solly-poplin-wrap-blouse.jpg` | `/images/catalog/allen-solly-poplin-wrap-blouse-alt.jpg` |
| 09 | `MSL-BTM-001` | `bottom` | `/images/catalog/levis-511-washed-denim.jpg` | `/images/catalog/levis-511-washed-denim-alt.jpg` |
| 10 | `MSL-BTM-002` | `bottom` | `/images/catalog/roadster-parachutes-cargo-pants.jpg` | `/images/catalog/roadster-parachutes-cargo-pants-alt.jpg` |
| 11 | `MSL-BTM-003` | `bottom` | `/images/catalog/biba-ivory-palazzo-trousers.jpg` | `/images/catalog/biba-ivory-palazzo-trousers-alt.jpg` |
| 12 | `MSL-BTM-004` | `bottom` | `/images/catalog/manyavar-raw-silk-churidar.jpg` | `/images/catalog/manyavar-raw-silk-churidar-alt.jpg` |
| 13 | `MSL-BTM-005` | `bottom` | `/images/catalog/marks-spencer-pleated-party-trousers.jpg` | `/images/catalog/marks-spencer-pleated-party-trousers-alt.jpg` |
| 14 | `MSL-BTM-006` | `bottom` | `/images/catalog/vero-moda-metallic-midi-skirt.jpg` | `/images/catalog/vero-moda-metallic-midi-skirt-alt.jpg` |
| 15 | `MSL-BTM-007` | `bottom` | `/images/catalog/allen-solly-tailored-chinos.jpg` | `/images/catalog/allen-solly-tailored-chinos-alt.jpg` |
| 16 | `MSL-BTM-008` | `bottom` | `/images/catalog/van-heusen-cigarette-trousers.jpg` | `/images/catalog/van-heusen-cigarette-trousers-alt.jpg` |
| 17 | `MSL-FTW-001` | `footwear` | `/images/catalog/puma-minimal-white-sneakers.jpg` | `/images/catalog/puma-minimal-white-sneakers-alt.jpg` |
| 18 | `MSL-FTW-002` | `footwear` | `/images/catalog/nike-retro-canvas-slipons.jpg` | `/images/catalog/nike-retro-canvas-slipons-alt.jpg` |
| 19 | `MSL-FTW-003` | `footwear` | `/images/catalog/house-of-pataudi-mojaris.jpg` | `/images/catalog/house-of-pataudi-mojaris-alt.jpg` |
| 20 | `MSL-FTW-004` | `footwear` | `/images/catalog/fizzy-goblet-mirrorwork-mules.jpg` | `/images/catalog/fizzy-goblet-mirrorwork-mules-alt.jpg` |
| 21 | `MSL-FTW-005` | `footwear` | `/images/catalog/aldo-strappy-party-heels.jpg` | `/images/catalog/aldo-strappy-party-heels-alt.jpg` |
| 22 | `MSL-FTW-006` | `footwear` | `/images/catalog/steve-madden-patent-chelsea-boots.jpg` | `/images/catalog/steve-madden-patent-chelsea-boots-alt.jpg` |
| 23 | `MSL-FTW-007` | `footwear` | `/images/catalog/clarks-penny-office-loafers.jpg` | `/images/catalog/clarks-penny-office-loafers-alt.jpg` |
| 24 | `MSL-FTW-008` | `footwear` | `/images/catalog/hush-puppies-pointed-work-flats.jpg` | `/images/catalog/hush-puppies-pointed-work-flats-alt.jpg` |
| 25 | `MSL-ACC-001` | `accessory` | `/images/catalog/fossil-canvas-crossbody.jpg` | `/images/catalog/fossil-canvas-crossbody-alt.jpg` |
| 26 | `MSL-ACC-002` | `accessory` | `/images/catalog/rayban-classic-tortoise-sunglasses.jpg` | `/images/catalog/rayban-classic-tortoise-sunglasses-alt.jpg` |
| 27 | `MSL-ACC-003` | `accessory` | `/images/catalog/zaveri-kundan-jhumkas.jpg` | `/images/catalog/zaveri-kundan-jhumkas-alt.jpg` |
| 28 | `MSL-ACC-004` | `accessory` | `/images/catalog/manyavar-brocade-pocket-square.jpg` | `/images/catalog/manyavar-brocade-pocket-square-alt.jpg` |
| 29 | `MSL-ACC-005` | `accessory` | `/images/catalog/accessorize-crystal-clutch.jpg` | `/images/catalog/accessorize-crystal-clutch-alt.jpg` |
| 30 | `MSL-ACC-006` | `accessory` | `/images/catalog/swarovski-minimal-layer-necklace.jpg` | `/images/catalog/swarovski-minimal-layer-necklace-alt.jpg` |
| 31 | `MSL-ACC-007` | `accessory` | `/images/catalog/titan-minimalist-watch.jpg` | `/images/catalog/titan-minimalist-watch-alt.jpg` |
| 32 | `MSL-ACC-008` | `accessory` | `/images/catalog/da-milano-leather-work-belt.jpg` | `/images/catalog/da-milano-leather-work-belt-alt.jpg` |

- **Recommended local fallback strategy (no invented URLs):**
  1. Keep `ProductImage` loading shimmer + editorial brand fallback for any missing `/images/catalog/*` asset.
  2. Supply real `.jpg` files matching the exact 32 slugs above inside `public/images/catalog/`, or upload to a public Supabase Storage bucket and update `products.image_url` / `gallery_urls` (note 4 slugs differ from updated brand names: `nike-retro-canvas-slipons`, `rayban-classic-tortoise-sunglasses`, `fizzy-goblet-mirrorwork-mules`, `swarovski-minimal-layer-necklace`).
  3. Register transparent PNG/WebP cutouts keyed by real `seed.sql` slugs in `GHOST_ASSET_MAP` (`lib/frontend/ghost-assets.ts`); unmapped products automatically display the explicitly labelled silhouette fallback in `/studio`.

---

## 8. Live vs Mocked Test Status & Remaining Setup Tasks

| Layer | Status | Details |
|---|---|---|
| TypeScript (`tsc --noEmit`) & ESLint (`feature/backend` worktree) | **PASS** | Verified in isolated worktree (0 errors, 0 warnings). |
| Next.js production build (Turbopack) | **BLOCKED in worktree** | Backend worktree has no local `node_modules` (Turbopack rejects symlinked external `node_modules`). Run `npm ci && npm run build` inside the backend worktree before merging. |
| Static SQL, seed counts & migration ordering | **PASS (static)** | 8 ordered migrations + `supabase/seed.sql` verified statically: **32 products**, **139 `product_sizes` rows** (`48 + 32 + 48 + 4 + 7`). **Not executed on Postgres.** |
| Domain service unit tests (all 8 API domains) | **PASS (mocked)** | Products, outfits, fit advisor (current contract + gap confirmed), cart, mock checkout/shipping/idempotency, order history, fit feedback, and store insights passed in-memory. **Not live HTTP/DB tests.** |
| Live Supabase migrations, seed loading, RPC concurrency & HTTP E2E | **PENDING (blocked)** | No `.env.local`, `psql`, `docker`, or `supabase` CLI configured locally. |
| Authentication/session, ownership/RLS enforcement & secret-exposure audit | **OUTSTANDING** | Requires live staging Supabase verification and review by a qualified security reviewer. |

**Remaining setup tasks before demo:**
1. Create/select a staging Supabase project and populate `.env.local` (never commit secrets).
2. Obtain approval to apply migrations `001–008` and `supabase/seed.sql`; verify live row counts (`32` / `139`).
3. Create 2 customer accounts + 1 admin account (`app_metadata.role = "admin"`) and run live HTTP/RLS smoke tests.
4. Reach team agreement on the proposed measurement-first Fit Advisor contract before editing `lib/validators/shared.ts`.
5. Supply the 64 `/images/catalog/*.jpg` product photos and real `seed.sql`-keyed ghost-mannequin cutouts.
