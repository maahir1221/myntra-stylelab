# Customer Fit Feedback API (Phase 6)

Authenticated endpoints for submitting and retrieving post-order fit feedback tied directly to purchased `order_items`. Feeds directly into the `analytics.top_sizing_issues` and `analytics.return_reason_breakdown` views (and sets `feedbackSubmitted: true` on `GET /api/orders` & `GET /api/orders/[id]`).

- **Authentication:** Required (`supabase.auth.getUser()`, `401 UNAUTHENTICATED` otherwise).
- **Shared types & validators:** [`types/domain.ts`](../types/domain.ts) (`FitFeedbackWithContextDTO`) and [`lib/validators/shared.ts`](../lib/validators/shared.ts) (`fitFeedbackSchema`).

---

## Schema Alignment Notes

The existing `public.fit_feedback` table (migration `005`) defines these canonical column values:

- **`fitRating`** (required):
  - `too_tight`
  - `slightly_tight`
  - `perfect` *(use this for "as expected" / true-to-size UI options)*
  - `slightly_loose`
  - `too_loose`
- **`wouldExchangeSize`** (optional): `size_down` | `keep` | `size_up` | `null`
- **`isReturnRequested`** (optional, default `false`): boolean
- **`returnReason`** (optional, default `"none"`):
  - `none` *(only valid when `isReturnRequested` is `false`)*
  - `size_too_small`
  - `size_too_large`
  - `fit_mismatch`
  - `color_mismatch`
  - `quality_issue`
  - `changed_mind`
  - `other`
- **`comment`** (optional): trimmed string, max `500` characters, or `null`
- **`orderId`** (optional): UUID — when supplied, verified against the item's parent `order_id` (`400 ORDER_ITEM_ORDER_MISMATCH` if mismatched).

---

## Eligibility & Integrity Rules

1. `orderItemId` must exist and belong to an order owned by the authenticated user (otherwise `404 ORDER_ITEM_NOT_FOUND` — prevents leaking other users' order items).
2. Parent order status must be one of `confirmed`, `shipped`, `delivered`, or `returned` (`pending` and `cancelled` return `422 ORDER_NOT_ELIGIBLE_FOR_FEEDBACK`).
3. Only **one** feedback record is allowed per `order_item_id` (enforced by pre-check + database `UNIQUE` constraint → `409 FEEDBACK_ALREADY_EXISTS`).
4. When `isReturnRequested` is `true`, `returnReason` must not be `"none"` (enforced by Zod and DB `CHECK` constraint).
5. `productId` and `purchasedSizeLabel` are **always** derived from the database `order_items` snapshot (and locked by `private.sync_fit_feedback_snapshot()` trigger), never trusted from the client.

---

## 1. `POST /api/feedback`

### Request Body

```json
{
  "orderItemId": "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa",
  "orderId": "bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb",
  "fitRating": "too_loose",
  "wouldExchangeSize": "size_down",
  "isReturnRequested": true,
  "returnReason": "size_too_large",
  "comment": "The sleeves felt slightly loose around the wrists."
}
```

### `201 Created` Response

```json
{
  "feedback": {
    "id": "cccccccc-cccc-4ccc-8ccc-cccccccccccc",
    "orderItemId": "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa",
    "productId": "11111111-1111-4111-8111-111111111111",
    "purchasedSizeLabel": "M",
    "fitRating": "too_loose",
    "wouldExchangeSize": "size_down",
    "isReturnRequested": true,
    "returnReason": "size_too_large",
    "comment": "The sleeves felt slightly loose around the wrists.",
    "createdAt": "2026-12-22T07:00:00.000Z",
    "updatedAt": "2026-12-22T07:00:00.000Z",
    "orderId": "bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb",
    "orderNumber": "MSL-20261222-8F3A2C",
    "orderStatus": "confirmed",
    "productTitle": "Embroidered Silk Blend Kurta",
    "productBrand": "Anouk",
    "productImageUrl": "/images/catalog/anouk-embroidered-festive-kurta.jpg",
    "unitPricePaise": 189900,
    "quantity": 1
  }
}
```

---

## 2. `GET /api/feedback`

Query parameters: `page` (default `1`, max `500`), `limit` (default `12`, max `50`).

Returns `{ items: FitFeedbackWithContextDTO[], page, limit, total }` for the authenticated user, ordered newest first.

---

## Order History Consistency (`feedbackSubmitted`)

`GET /api/orders` and `GET /api/orders/[id]` join `fit_feedback(id)` on each `order_items` row and compute `feedbackSubmitted: boolean` via `lib/orders/mappers.ts`. After a successful `POST /api/feedback`, re-fetching orders automatically reports `feedbackSubmitted: true` for that `orderItemId`.

---

## Error Responses

| Status | `error.code` | Cause |
|---|---|---|
| `400` | `INVALID_JSON` | Malformed JSON body |
| `400` | `VALIDATION_ERROR` | Invalid UUID, invalid `fitRating`/`returnReason`, comment > 500 chars, or `isReturnRequested: true` with `returnReason: "none"` |
| `400` | `ORDER_ITEM_ORDER_MISMATCH` | Optional `orderId` does not match the order item's parent order |
| `401` | `UNAUTHENTICATED` | Missing or invalid Supabase Auth session |
| `404` | `ORDER_ITEM_NOT_FOUND` | Order item missing or belongs to another user |
| `409` | `FEEDBACK_ALREADY_EXISTS` | Duplicate feedback submission for the same `orderItemId` |
| `422` | `ORDER_NOT_ELIGIBLE_FOR_FEEDBACK` | Order status is `pending` or `cancelled` |
| `503` | `DATABASE_NOT_CONFIGURED` | Supabase env vars missing |
