# Myntra StyleLab — Master Backend API Reference

Complete reference of all **implemented** Next.js App Router API routes on branch `feature/backend`.

- **Base URL:** Same-origin `/api` (local dev: `http://localhost:3000/api`)
- **Monetary convention:** All prices, totals, shipping fees, and revenue values are **integer INR paise** (`100` paise = `₹1.00`). Use [`lib/money.ts`](../lib/money.ts) (`formatPaise`, `paiseToInr`, `inrToPaise`, `calculateDiscountPct`).
- **Shared types:** [`types/domain.ts`](../types/domain.ts)
- **Shared Zod v4 validators:** [`lib/validators/shared.ts`](../lib/validators/shared.ts)
- **Standard error envelope:** `{ "error": { "code": string, "message": string, "details"?: Record<string, string[]> } }`
- **Authentication:** Cookie-based Supabase Auth email/password session verified server-side via `supabase.auth.getUser()`. Never uses `getSession()` or `user_metadata` for authorization.

---

## Implemented Route Matrix (12 route files / 19 HTTP handlers)

| Endpoint | Method | Auth | Source | Detailed Doc |
|---|---|---|---|---|
| `/api/products` | `GET` | Public | `app/api/products/route.ts` | [api-products.md](api-products.md) |
| `/api/products/[id]` | `GET` | Public | `app/api/products/[id]/route.ts` | [api-products.md](api-products.md) |
| `/api/outfits` | `GET` | User | `app/api/outfits/route.ts` | [api-outfits.md](api-outfits.md) |
| `/api/outfits` | `POST` | User | `app/api/outfits/route.ts` | [api-outfits.md](api-outfits.md) |
| `/api/outfits/[id]` | `GET` | Owner | `app/api/outfits/[id]/route.ts` | [api-outfits.md](api-outfits.md) |
| `/api/outfits/[id]` | `PATCH` | Owner | `app/api/outfits/[id]/route.ts` | [api-outfits.md](api-outfits.md) |
| `/api/outfits/[id]` | `DELETE` | Owner | `app/api/outfits/[id]/route.ts` | [api-outfits.md](api-outfits.md) |
| `/api/outfits/shared/[token]` | `GET` | Public (token) | `app/api/outfits/shared/[token]/route.ts` | [api-outfits.md](api-outfits.md) |
| `/api/fit/recommend` | `POST` | Public | `app/api/fit/recommend/route.ts` | [api-fit.md](api-fit.md) |
| `/api/cart` | `GET` | User | `app/api/cart/route.ts` | [api-cart-checkout.md](api-cart-checkout.md) |
| `/api/cart` | `POST` | User | `app/api/cart/route.ts` | [api-cart-checkout.md](api-cart-checkout.md) |
| `/api/cart/[id]` | `PATCH` | Owner | `app/api/cart/[id]/route.ts` | [api-cart-checkout.md](api-cart-checkout.md) |
| `/api/cart/[id]` | `DELETE` | Owner | `app/api/cart/[id]/route.ts` | [api-cart-checkout.md](api-cart-checkout.md) |
| `/api/orders` | `GET` | User | `app/api/orders/route.ts` | [api-cart-checkout.md](api-cart-checkout.md) |
| `/api/orders` | `POST` | User | `app/api/orders/route.ts` | [api-cart-checkout.md](api-cart-checkout.md) |
| `/api/orders/[id]` | `GET` | Owner | `app/api/orders/[id]/route.ts` | [api-cart-checkout.md](api-cart-checkout.md) |
| `/api/feedback` | `GET` | User | `app/api/feedback/route.ts` | [api-feedback.md](api-feedback.md) |
| `/api/feedback` | `POST` | User | `app/api/feedback/route.ts` | [api-feedback.md](api-feedback.md) |
| `/api/insights` | `GET` | Admin | `app/api/insights/route.ts` | [api-insights.md](api-insights.md) |

*(Note: 12 route files expose **19** HTTP method handlers total. Compared to the early Phase 1 draft plan, final implemented paths are `/api/outfits/shared/[token]` for shared links, `POST /api/orders` for mock checkout, `POST /api/fit/recommend` for size recommendations, and `/api/products/[id]` accepting either UUID or slug. Database tables `profiles` and `fit_profiles` exist in migrations, but dedicated REST endpoints for them were intentionally out of scope for Phases 2–7.)*

---

## Endpoint Quick Contracts

### 1. Product Catalogue (Public)
- **`GET /api/products`**
  - Query: `category`, `occasion`, `gender`, `minPricePaise`, `maxPricePaise`, `size`, `q`, `sort` (`newest` | `price_asc` | `price_desc`), `page` (`1`), `limit` (`12`, max `50`).
  - Response `200`: `PaginatedResponse<ProductDTO>` (`{ items, page, limit, total }`).
- **`GET /api/products/[id]`**
  - Accepts UUID (`products.id`) or kebab-case `slug` (`products.slug`).
  - Response `200`: `{ product: ProductDTO }`.

### 2. Outfit Management (Mix-and-Match Lookbook)
- **`POST /api/outfits`** (User)
  - Body: `{ title, occasion?, notes?, visibility ("private"|"unlisted"|"public"), items: [{ slot, productId, productSizeId? }] }` (`top` + `bottom` required, 1 item per slot, 2–4 items, published & in-stock).
  - Response `201`: `{ outfit: OutfitDTO }`. Totals calculated strictly from DB prices.
- **`GET /api/outfits`** (User)
  - Query: `page` (`1`), `limit` (`12`).
  - Response `200`: `PaginatedResponse<OutfitDTO>`.
- **`GET /api/outfits/[id]`** (Owner) → `200 { outfit: OutfitDTO }`.
- **`PATCH /api/outfits/[id]`** (Owner) → partial update + optional full `items` replace; changing to `private` clears `shareToken`. Response `200 { outfit: OutfitDTO }`.
- **`DELETE /api/outfits/[id]`** (Owner) → `200 { deleted: true, id }`.
- **`GET /api/outfits/shared/[token]`** (Public token) → `200 { outfit: SharedOutfitDTO }` (omits `userId`, `email`, `shareToken`, `shareUrl`).

### 3. Smart Size & Fit Confidence Advisor (Public)
- **`POST /api/fit/recommend`**
  - Body: `{ productId, heightCm (120–230), weightKg (30–200), preferredFit ("slim"|"regular"|"relaxed"), chestCm?, waistCm?, hipCm? }`.
  - Response `200`: `FitRecommendationDTO` (`recommendedSize`, `productSizeId`, `fitScore`, `scoreType: "heuristic"`, `alternativeSize`, `explanation`, `measurementsSufficient`, `disclaimer`).
  - Category behavior: `one_size` → `FREE` (`fitScore: 90`); `footwear` → `422 FOOTWEAR_SIZE_REQUIRES_FOOT_LENGTH`; waist belts without `waistCm` → `422 WAIST_MEASUREMENT_REQUIRED`; all out-of-stock → `409 NO_AVAILABLE_SIZE`; extreme measurements → `422 NO_SUITABLE_SIZE`.

### 4. Shopping Cart & Mock Checkout (User)
- **`GET /api/cart`** → `200 CartSummaryDTO` (`{ items, subtotalPaise, itemCount, currency: "INR" }`).
- **`POST /api/cart`** → Body `{ productId, productSizeId, quantity (1–10), sourceOutfitId? }`. Merges duplicates; `201 { item, cart }`.
- **`PATCH /api/cart/[id]`** → Body `{ quantity (1–10) }`. Returns `200 { item, cart }`.
- **`DELETE /api/cart/[id]`** → `200 { deleted: true, id, cart }`.
- **`POST /api/orders`** → Body `{ shippingName, shippingAddress: { line1, line2?, city, state, postalCode, phone }, idempotencyKey? }` (also reads `Idempotency-Key` header).
  - Atomic transaction via `public.place_order_atomic` (free shipping at `>= 99900` paise / `₹999`, else `4900` paise / `₹49`).
  - Response: `201 { order: OrderDTO, replayed: false }` or `200 { order: OrderDTO, replayed: true }` on idempotent replay.
- **`GET /api/orders`** → Query `page` (`1`), `limit` (`12`). Response `200 PaginatedResponse<OrderDTO>`.
- **`GET /api/orders/[id]`** → `200 { order: OrderDTO }` (each item includes `feedbackSubmitted: boolean`).

### 5. Customer Fit Feedback (User)
- **`POST /api/feedback`**
  - Body: `{ orderItemId, orderId?, fitRating ("too_tight"|"slightly_tight"|"perfect"|"slightly_loose"|"too_loose"), wouldExchangeSize? ("size_down"|"keep"|"size_up"), isReturnRequested (default false), returnReason (default "none"), comment? (<= 500) }`.
  - Eligible statuses: `confirmed`, `shipped`, `delivered`, `returned`. One feedback per `orderItemId` (`409 FEEDBACK_ALREADY_EXISTS`).
  - Response `201`: `{ feedback: FitFeedbackWithContextDTO }`.
- **`GET /api/feedback`** → Query `page` (`1`), `limit` (`12`). Response `200 PaginatedResponse<FitFeedbackWithContextDTO>`.

### 6. Store Insights (Admin Only)
- **`GET /api/insights`**
  - Requires authenticated user with `app_metadata.role === "admin"` (`401` if signed out, `403` if non-admin).
  - Query: `days` (default `30`, `1–365`), `from` (`YYYY-MM-DD`), `to` (`YYYY-MM-DD`), `category`, `occasion`.
  - Response `200`: `StoreInsightsDTO` (`filters`, `overview`, `mostSavedOutfits`, `popularProducts`, `sizingIssues`, `fitDistribution`, `returnReasons`). Zero PII exposed.

---

## Common Error Codes

| HTTP | Code | Meaning |
|---|---|---|
| `400` | `INVALID_JSON` / `VALIDATION_ERROR` | Malformed JSON or failed Zod validation |
| `400` | `INVALID_PRODUCT_ID` / `INVALID_OUTFIT_ID` / `INVALID_CART_ITEM_ID` / `INVALID_ORDER_ID` / `INVALID_SHARE_TOKEN` | Bad path/token format |
| `400` | `EMPTY_CART` / `QUANTITY_LIMIT_EXCEEDED` / `SLOT_CATEGORY_MISMATCH` / `ORDER_ITEM_ORDER_MISMATCH` | Business rule violation |
| `401` | `UNAUTHENTICATED` | Missing or invalid Supabase Auth session |
| `403` | `FORBIDDEN` | Authenticated user lacks `app_metadata.role = "admin"` |
| `404` | `PRODUCT_NOT_FOUND` / `OUTFIT_NOT_FOUND` / `CART_ITEM_NOT_FOUND` / `ORDER_NOT_FOUND` / `ORDER_ITEM_NOT_FOUND` | Missing or non-owned record |
| `409` | `INSUFFICIENT_STOCK` / `SIZE_OUT_OF_STOCK` / `PRODUCT_OUT_OF_STOCK` / `NO_AVAILABLE_SIZE` / `FEEDBACK_ALREADY_EXISTS` | Stock or uniqueness conflict |
| `422` | `FOOTWEAR_SIZE_REQUIRES_FOOT_LENGTH` / `WAIST_MEASUREMENT_REQUIRED` / `INSUFFICIENT_SIZE_CHART` / `NO_SUITABLE_SIZE` / `ORDER_NOT_ELIGIBLE_FOR_FEEDBACK` | Domain eligibility constraint |
| `503` | `DATABASE_NOT_CONFIGURED` | Required Supabase env vars are missing |
| `500` | `INTERNAL_ERROR` / `*_QUERY_FAILED` / `CHECKOUT_FAILED` | Unexpected server/database error |
