# Outfit Management API (Phase 3)

Backend endpoints for the **Mix-and-Match Outfit Builder (Lookbook)**.

- **Monetary convention:** All prices are **integer INR paise** (`149900` = `₹1,499`). Client-supplied prices are ignored; `totalPricePaise` and `effectivePricePaise` are always calculated from PostgreSQL `products` and `product_sizes`.
- **Composition rules:** One item per slot (`top`, `bottom`, `footwear`, `accessory`). **`top` and `bottom` are required.** Duplicate slots, duplicate products, unpublished products, category/slot mismatches, and out-of-stock sizes are rejected.
- **Shared types & validators:** [`types/domain.ts`](../types/domain.ts) and [`lib/validators/shared.ts`](../lib/validators/shared.ts).

---

## Authentication & Visibility Rules

- All routes **except** `GET /api/outfits/shared/[token]` require a valid Supabase Auth email/password session cookie (`supabase.auth.getUser()`). Unauthenticated requests receive `401 UNAUTHENTICATED`.
- Users can only list, view, update, and delete **their own** outfits via `/api/outfits` and `/api/outfits/[id]` (non-owned IDs return `404 OUTFIT_NOT_FOUND` to prevent IDOR enumeration).
- **Visibility & share links:**
  - `private` — Owner only; `shareToken` and `shareUrl` are `null`. Transitioning an outfit back to `private` clears `share_token` so previously shared links stop working immediately.
  - `unlisted` — Excluded from PostgREST list queries; accessible **only** via its CSPRNG `shareToken` at `/api/outfits/shared/[token]`.
  - `public` — Accessible via share token and allowed by public RLS policies.
- **Share link format:** `{NEXT_PUBLIC_APP_URL}/outfits/shared/{shareToken}` (falls back to request origin or relative `/outfits/shared/{shareToken}`).

---

## Endpoints Summary

| Method & Path | Auth | Purpose |
|---|---|---|
| `POST /api/outfits` | User | Create a new outfit atomically |
| `GET /api/outfits` | User | List the current user's saved outfits (paginated) |
| `GET /api/outfits/[id]` | Owner | Retrieve a single outfit owned by the caller |
| `PATCH /api/outfits/[id]` | Owner | Update metadata, visibility, and/or replace outfit items atomically |
| `DELETE /api/outfits/[id]` | Owner | Delete an outfit owned by the caller |
| `GET /api/outfits/shared/[token]` | Public (token) | Retrieve a `public` or `unlisted` shared outfit (no owner ID/email exposed) |

---

## 1. `POST /api/outfits`

### Request Body

```json
{
  "title": "Festive Evening Look",
  "occasion": "ethnic",
  "notes": "Maroon kurta paired with ivory palazzos and juttis",
  "visibility": "unlisted",
  "items": [
    {
      "slot": "top",
      "productId": "11111111-1111-4111-8111-111111111111",
      "productSizeId": "aaaa1111-1111-4111-8111-111111111111"
    },
    {
      "slot": "bottom",
      "productId": "22222222-2222-4222-8222-222222222222",
      "productSizeId": "bbbb2222-2222-4222-8222-222222222222"
    },
    {
      "slot": "footwear",
      "productId": "33333333-3333-4333-8333-333333333333"
    }
  ]
}
```

### `201 Created` Response

```json
{
  "outfit": {
    "id": "99999999-9999-4999-8999-999999999999",
    "title": "Festive Evening Look",
    "occasion": "ethnic",
    "notes": "Maroon kurta paired with ivory palazzos and juttis",
    "visibility": "unlisted",
    "shareToken": "6f8c2a1e9b4d4f7c8a1b2c3d4e5f6a7b",
    "shareUrl": "http://localhost:3000/outfits/shared/6f8c2a1e9b4d4f7c8a1b2c3d4e5f6a7b",
    "totalPricePaise": 479700,
    "items": [
      {
        "id": "item-1",
        "slot": "top",
        "product": {
          "id": "11111111-1111-4111-8111-111111111111",
          "slug": "anouk-embroidered-festive-kurta",
          "title": "Embroidered Silk Blend Kurta",
          "brand": "Anouk",
          "category": "top",
          "occasion": "ethnic",
          "pricePaise": 189900,
          "mrpPaise": 299900,
          "imageUrl": "/images/catalog/anouk-embroidered-festive-kurta.jpg"
        },
        "productSizeId": "aaaa1111-1111-4111-8111-111111111111",
        "sizeLabel": "M",
        "effectivePricePaise": 189900
      },
      {
        "id": "item-2",
        "slot": "bottom",
        "product": {
          "id": "22222222-2222-4222-8222-222222222222",
          "slug": "biba-ivory-palazzo-trousers",
          "title": "Flared Cotton Palazzo Trousers",
          "brand": "Biba",
          "category": "bottom",
          "occasion": "ethnic",
          "pricePaise": 119900,
          "mrpPaise": 179900,
          "imageUrl": "/images/catalog/biba-ivory-palazzo-trousers.jpg"
        },
        "productSizeId": "bbbb2222-2222-4222-8222-222222222222",
        "sizeLabel": "M",
        "effectivePricePaise": 119900
      },
      {
        "id": "item-3",
        "slot": "footwear",
        "product": {
          "id": "33333333-3333-4333-8333-333333333333",
          "slug": "house-of-pataudi-mojaris",
          "title": "Handcrafted Embroidered Juttis",
          "brand": "House of Pataudi",
          "category": "footwear",
          "occasion": "ethnic",
          "pricePaise": 169900,
          "mrpPaise": 249900,
          "imageUrl": "/images/catalog/house-of-pataudi-mojaris.jpg"
        },
        "productSizeId": null,
        "sizeLabel": null,
        "effectivePricePaise": 169900
      }
    ],
    "createdAt": "2026-12-22T06:40:00.000Z",
    "updatedAt": "2026-12-22T06:40:00.000Z"
  }
}
```

---

## 2. `GET /api/outfits`

Query parameters: `page` (default `1`, max `500`), `limit` (default `12`, max `50`).

Returns `{ items: OutfitDTO[], page: number, limit: number, total: number }`.

---

## 3. `GET /api/outfits/[id]`

Returns `{ outfit: OutfitDTO }` if owned by the authenticated user; `400 INVALID_OUTFIT_ID` for non-UUID values; `404 OUTFIT_NOT_FOUND` if missing or owned by another user.

---

## 4. `PATCH /api/outfits/[id]`

Accepts any non-empty subset of `{ title, occasion, notes, visibility, items }`. When `items` is supplied, the full outfit composition is revalidated (`top` + `bottom` required, 1 item per slot, published products, available sizes) and replaced atomically with a recalculated `totalPricePaise`.

Returns `{ outfit: OutfitDTO }`.

---

## 5. `DELETE /api/outfits/[id]`

Deletes the caller's outfit (cascading `outfit_items`).

Returns `{ "deleted": true, "id": "<outfit-uuid>" }`.

---

## 6. `GET /api/outfits/shared/[token]`

Public endpoint returning `{ outfit: SharedOutfitDTO }` for any `public` or `unlisted` outfit matching `token`. Excludes `userId`, `email`, `shareToken`, and `shareUrl`.

---

## Error Responses

All errors use `ApiErrorEnvelope`: `{ error: { code, message, details? } }`.

| Status | `error.code` | Cause |
|---|---|---|
| `400` | `INVALID_JSON` | Malformed JSON body |
| `400` | `VALIDATION_ERROR` | Failed Zod validation (missing `top`/`bottom`, duplicate slot/product, empty patch, invalid page/limit) |
| `400` | `INVALID_OUTFIT_ID` | Non-UUID outfit path param |
| `400` | `INVALID_SHARE_TOKEN` | Share token shorter than 22 chars or contains invalid characters |
| `400` | `PRODUCT_NOT_AVAILABLE` | Referenced product does not exist or is not published |
| `400` | `SLOT_CATEGORY_MISMATCH` | Product's category does not match its outfit slot |
| `400` | `INVALID_PRODUCT_SIZE` | `productSizeId` does not belong to `productId` |
| `401` | `UNAUTHENTICATED` | Missing or invalid Supabase Auth session |
| `404` | `OUTFIT_NOT_FOUND` | Outfit missing, private/unowned, or share token inactive |
| `409` | `SIZE_OUT_OF_STOCK` / `PRODUCT_OUT_OF_STOCK` | Selected size or entire product has `stock_qty = 0` |
| `503` | `DATABASE_NOT_CONFIGURED` | Supabase env vars missing |
| `500` | `OUTFIT_QUERY_FAILED` / `OUTFIT_DELETE_FAILED` / `OUTFIT_LOAD_FAILED` | Unexpected database error |
