# Shopping Cart & Mock Checkout API (Phase 5)

All routes require an authenticated Supabase Auth email/password session (`401 UNAUTHENTICATED` otherwise). No real payment processing is performed.

- **Monetary convention:** All prices are **integer INR paise** (`149900` = `₹1,499`). Client-supplied prices/totals are ignored.
- **Shipping rule:** Free shipping at `subtotalPaise >= 99900` (`₹999`); otherwise `4900` paise (`₹49`). Matches `private.place_order_atomic`.
- **Shared types & validators:** [`types/domain.ts`](../types/domain.ts) and [`lib/validators/shared.ts`](../lib/validators/shared.ts).

---

## Routes Summary

| Method & Path | Auth | Purpose |
|---|---|---|
| `GET /api/cart` | User | Retrieve caller's cart with live DB prices & totals |
| `POST /api/cart` | User | Add a product + size (merges duplicate `(user, productSizeId)` entries) |
| `PATCH /api/cart/[id]` | Owner | Update cart item quantity (`1–10`) |
| `DELETE /api/cart/[id]` | Owner | Remove item from cart |
| `POST /api/orders` | User | Atomic mock checkout (creates order + price snapshots, decrements stock, clears cart) |
| `GET /api/orders` | User | Paginated order history for caller |
| `GET /api/orders/[id]` | Owner | Order details including item snapshots and `feedbackSubmitted` flag |

---

## Part A — Cart Endpoints

### `POST /api/cart`

Request:
```json
{
  "productId": "11111111-1111-4111-8111-111111111111",
  "productSizeId": "aaaa1111-1111-4111-8111-111111111111",
  "quantity": 1,
  "sourceOutfitId": null
}
```

Response (`201 Created`):
```json
{
  "item": {
    "id": "cart-item-uuid",
    "productId": "11111111-1111-4111-8111-111111111111",
    "productSizeId": "aaaa1111-1111-4111-8111-111111111111",
    "sizeLabel": "M",
    "quantity": 1,
    "unitPricePaise": 189900,
    "lineTotalPaise": 189900,
    "stockQty": 18,
    "title": "Embroidered Silk Blend Kurta",
    "brand": "Anouk",
    "imageUrl": "/images/catalog/anouk-embroidered-festive-kurta.jpg",
    "slug": "anouk-embroidered-festive-kurta",
    "sourceOutfitId": null
  },
  "cart": {
    "items": ["..."],
    "subtotalPaise": 189900,
    "itemCount": 1,
    "currency": "INR"
  }
}
```

- Adding an already-present `productSizeId` merges quantities (`existing + requested`), rejecting merged values `> 10` (`400 QUANTITY_LIMIT_EXCEEDED`) or `> stockQty` (`409 INSUFFICIENT_STOCK`).
- `PATCH /api/cart/[id]` expects `{ "quantity": 2 }` and returns `{ item, cart }`.
- `DELETE /api/cart/[id]` returns `{ deleted: true, id, cart }`.

---

## Part B — Mock Checkout (`POST /api/orders`)

Accepts an optional `idempotencyKey` (`8–128` chars) in the JSON body **or** via the `Idempotency-Key` HTTP header.

### Request

```json
{
  "shippingName": "Aarav Sharma",
  "shippingAddress": {
    "line1": "12 MG Road, Indiranagar",
    "city": "Bengaluru",
    "state": "Karnataka",
    "postalCode": "560038",
    "phone": "9876543210"
  },
  "idempotencyKey": "checkout-20261222-abc12345"
}
```

### Response (`201 Created` for new order, `200 OK` on idempotent replay)

```json
{
  "order": {
    "id": "ord-uuid",
    "orderNumber": "MSL-20261222-8F3A2C",
    "status": "confirmed",
    "subtotalPaise": 189900,
    "discountPaise": 0,
    "shippingPaise": 0,
    "totalPaise": 189900,
    "currency": "INR",
    "shippingName": "Aarav Sharma",
    "shippingAddress": {
      "line1": "12 MG Road, Indiranagar",
      "city": "Bengaluru",
      "state": "Karnataka",
      "postalCode": "560038",
      "phone": "9876543210"
    },
    "items": [
      {
        "id": "ord-item-uuid",
        "productId": "11111111-1111-4111-8111-111111111111",
        "productSizeId": "aaaa1111-1111-4111-8111-111111111111",
        "title": "Embroidered Silk Blend Kurta",
        "brand": "Anouk",
        "imageUrl": "/images/catalog/anouk-embroidered-festive-kurta.jpg",
        "sizeLabel": "M",
        "unitPricePaise": 189900,
        "quantity": 1,
        "lineTotalPaise": 189900,
        "feedbackSubmitted": false
      }
    ],
    "placedAt": "2026-12-22T06:50:00.000Z",
    "createdAt": "2026-12-22T06:50:00.000Z",
    "updatedAt": "2026-12-22T06:50:00.000Z"
  },
  "replayed": false
}
```

### Atomic Checkout Flow
1. Authenticate user (`supabase.auth.getUser()`).
2. Validate shipping info (6-digit Indian PIN, 10-digit Indian mobile) and optional idempotency key with Zod.
3. Fast-path replay check: if `idempotencyKey` already produced an order for this user, return it immediately (`200 OK`, `replayed: true`).
4. Pre-validate non-empty cart, published status, and stock.
5. Invoke `public.place_order_atomic` (service-role-only wrapper around `private.place_order_atomic`):
   - Locks `cart_items` & `product_sizes` ordered by `product_size_id ASC` (`FOR UPDATE`).
   - Recomputes prices & shipping strictly from database values.
   - Inserts `orders` and immutable `order_items` snapshots.
   - Decrements `product_sizes.stock_qty` and clears `cart_items`.
   - Any failure rolls back the entire transaction — cart stays unchanged.

---

## Part C — Order History

- `GET /api/orders?page=1&limit=12` → `{ items: OrderDTO[], page, limit, total }`
- `GET /api/orders/[id]` → `{ order: OrderDTO }` (`400 INVALID_ORDER_ID`, `404 ORDER_NOT_FOUND` for missing/non-owned)

---

## Error Codes

| Status | `error.code` | Cause |
|---|---|---|
| `400` | `INVALID_JSON` | Malformed JSON body |
| `400` | `VALIDATION_ERROR` | Failed Zod validation (bad quantity, invalid PIN/phone, bad pagination) |
| `400` | `INVALID_CART_ITEM_ID` / `INVALID_ORDER_ID` | Non-UUID path param |
| `400` | `INVALID_PRODUCT_SIZE` | `productSizeId` does not belong to `productId` |
| `400` | `PRODUCT_NOT_AVAILABLE` / `PRODUCT_UNAVAILABLE` | Product missing or not published |
| `400` | `QUANTITY_LIMIT_EXCEEDED` | Merged quantity exceeds `10` |
| `400` | `EMPTY_CART` | Attempted checkout with an empty cart |
| `401` | `UNAUTHENTICATED` | Missing/invalid Supabase Auth session |
| `404` | `CART_ITEM_NOT_FOUND` / `ORDER_NOT_FOUND` | Missing or owned by another user |
| `409` | `INSUFFICIENT_STOCK` | Requested or merged quantity exceeds `stock_qty` |
| `500` | `CHECKOUT_FAILED` | Atomic checkout failed (cart left unchanged) |
| `503` | `DATABASE_NOT_CONFIGURED` | Supabase env vars missing |

---

## Frontend Integration Steps

1. Import `CartSummaryDTO`, `CartItemDTO`, `OrderDTO`, and `CheckoutInput` from `@/types/domain`.
2. Use `formatPaise` from `@/lib/money` to display all paise values.
3. On Add-to-Cart, use `productSizeId` (from selected size chip or `POST /api/fit/recommend`) and refresh cart UI from the returned `cart` summary.
4. Generate a unique UUID per checkout attempt (`crypto.randomUUID()`) and send it as `idempotencyKey` (or `Idempotency-Key` header) so double-clicks never create duplicate orders.
5. After `POST /api/orders` returns `201` (or `200` with `replayed: true`), clear local cart badge state and navigate to the order confirmation view using `order.orderNumber`.
