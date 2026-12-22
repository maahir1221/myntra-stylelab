# Product Catalogue API (Phase 2)

Read-only public catalogue endpoints serving **published** products (`status = 'published'`) and their size/availability metadata from Supabase PostgreSQL.

- **Monetary convention:** All prices are **integer INR paise** (`149900` = `₹1,499`). Use `paiseToInr`, `inrToPaise`, and `formatPaise` from [`lib/money.ts`](../lib/money.ts).
- **Shared types:** Import DTOs from [`types/domain.ts`](../types/domain.ts) and query validation from [`lib/validators/shared.ts`](../lib/validators/shared.ts).
- **Authentication:** None required (uses only publishable Supabase key; RLS enforces `status = 'published'`).

---

## 1. `GET /api/products`

Returns a paginated list of published products matching the supplied filters, along with **all** size records for each returned product.

### Query Parameters

| Parameter | Type | Default | Constraints / Notes |
|---|---|---|---|
| `category` | enum | — | `top` \| `bottom` \| `footwear` \| `accessory` |
| `occasion` | enum | — | `casual` \| `ethnic` \| `party` \| `office` |
| `gender` | enum | — | `men` \| `women` \| `unisex` |
| `minPricePaise` | integer | — | `>= 0`; must be `<= maxPricePaise` when both are set |
| `maxPricePaise` | integer | — | `>= 0`; must be `>= minPricePaise` when both are set |
| `size` | string | — | Case-insensitive, trimmed, 1–12 chars (e.g. `m` → `M`, `uk8` → `UK8`, `free` → `FREE`). Filters to products where that size has `stock_qty > 0`, while still returning all sizes on each product. |
| `q` | string | — | Full-text search (1–100 chars) against `title`, `brand`, `description`, and `color_primary` using PostgreSQL `websearch` config. |
| `sort` | enum | `newest` | `newest` \| `price_asc` \| `price_desc` (deterministic `id` tie-breaker for stable pagination) |
| `page` | integer | `1` | `1`–`500` |
| `limit` | integer | `12` | `1`–`50` |

Blank values (e.g. `?category=&q=`) are treated as omitted.

### Example Request

```http
GET /api/products?category=top&occasion=ethnic&minPricePaise=100000&maxPricePaise=250000&size=m&sort=price_asc&page=1&limit=12
```

### Example `200 OK` Response

```json
{
  "items": [
    {
      "id": "b6d9f1a0-5b7e-4c2d-9f44-1f9a2f0f8a01",
      "slug": "anouk-embroidered-festive-kurta",
      "skuCode": "MSL-TOP-003",
      "title": "Embroidered Silk Blend Kurta",
      "brand": "Anouk",
      "description": "Straight-cut festive kurta featuring subtle zari yoke embroidery for ethnic celebrations.",
      "category": "top",
      "occasion": "ethnic",
      "gender": "women",
      "fitType": "regular",
      "colorPrimary": "Maroon",
      "colorHex": "#7B1E2B",
      "fabric": "Silk Blend",
      "pricePaise": 189900,
      "mrpPaise": 299900,
      "currency": "INR",
      "imageUrl": "/images/catalog/anouk-embroidered-festive-kurta.jpg",
      "galleryUrls": [
        "/images/catalog/anouk-embroidered-festive-kurta-alt.jpg"
      ],
      "styleTags": ["festive", "zari", "kurta", "indian"],
      "sizes": [
        {
          "id": "c7e0a2b1-6c8f-4d3e-af55-2a0b3a1a9b02",
          "productId": "b6d9f1a0-5b7e-4c2d-9f44-1f9a2f0f8a01",
          "sizeLabel": "S",
          "sizeType": "apparel",
          "stockQty": 12,
          "priceDeltaPaise": 0,
          "chestCm": 91,
          "waistCm": null,
          "hipCm": null,
          "recommendedMinHeightCm": 155,
          "recommendedMaxHeightCm": 168,
          "recommendedMinWeightKg": 46,
          "recommendedMaxWeightKg": 60,
          "isAvailable": true,
          "sortOrder": 2
        },
        {
          "id": "d8f1b3c2-7d9a-4e4f-b066-3b1c4b2b0c03",
          "productId": "b6d9f1a0-5b7e-4c2d-9f44-1f9a2f0f8a01",
          "sizeLabel": "M",
          "sizeType": "apparel",
          "stockQty": 18,
          "priceDeltaPaise": 0,
          "chestCm": 97,
          "waistCm": null,
          "hipCm": null,
          "recommendedMinHeightCm": 163,
          "recommendedMaxHeightCm": 176,
          "recommendedMinWeightKg": 56,
          "recommendedMaxWeightKg": 72,
          "isAvailable": true,
          "sortOrder": 3
        }
      ]
    }
  ],
  "page": 1,
  "limit": 12,
  "total": 2
}
```

---

## 2. `GET /api/products/[id]`

Returns a single published product with all its `sizes`. Accepts either:
- a **UUID** (`products.id`), or
- a lowercase kebab-case **slug** (`products.slug`, e.g. `roadster-linen-casual-shirt`).

### Example Request

```http
GET /api/products/anouk-embroidered-festive-kurta
```

### Example `200 OK` Response

```json
{
  "product": {
    "id": "b6d9f1a0-5b7e-4c2d-9f44-1f9a2f0f8a01",
    "slug": "anouk-embroidered-festive-kurta",
    "skuCode": "MSL-TOP-003",
    "title": "Embroidered Silk Blend Kurta",
    "brand": "Anouk",
    "description": "Straight-cut festive kurta featuring subtle zari yoke embroidery for ethnic celebrations.",
    "category": "top",
    "occasion": "ethnic",
    "gender": "women",
    "fitType": "regular",
    "colorPrimary": "Maroon",
    "colorHex": "#7B1E2B",
    "fabric": "Silk Blend",
    "pricePaise": 189900,
    "mrpPaise": 299900,
    "currency": "INR",
    "imageUrl": "/images/catalog/anouk-embroidered-festive-kurta.jpg",
    "galleryUrls": [
      "/images/catalog/anouk-embroidered-festive-kurta-alt.jpg"
    ],
    "styleTags": ["festive", "zari", "kurta", "indian"],
    "sizes": [
      {
        "id": "d8f1b3c2-7d9a-4e4f-b066-3b1c4b2b0c03",
        "productId": "b6d9f1a0-5b7e-4c2d-9f44-1f9a2f0f8a01",
        "sizeLabel": "M",
        "sizeType": "apparel",
        "stockQty": 18,
        "priceDeltaPaise": 0,
        "chestCm": 97,
        "waistCm": null,
        "hipCm": null,
        "recommendedMinHeightCm": 163,
        "recommendedMaxHeightCm": 176,
        "recommendedMinWeightKg": 56,
        "recommendedMaxWeightKg": 72,
        "isAvailable": true,
        "sortOrder": 3
      }
    ]
  }
}
```

---

## Error Responses

All errors share `ApiErrorEnvelope`:

```json
{
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "One or more request parameters are invalid.",
    "details": {
      "maxPricePaise": [
        "minPricePaise must be less than or equal to maxPricePaise"
      ]
    }
  }
}
```

| HTTP Status | `error.code` | When Returned |
|---|---|---|
| `400` | `VALIDATION_ERROR` | Invalid query parameter value, type, or `minPricePaise > maxPricePaise` |
| `400` | `INVALID_PRODUCT_ID` | Path param is neither a valid UUID nor a lowercase kebab-case slug |
| `404` | `PRODUCT_NOT_FOUND` | No published product matches the supplied UUID or slug |
| `500` | `CATALOG_QUERY_FAILED` | Supabase query returned an error |
| `503` | `DATABASE_NOT_CONFIGURED` | `NEXT_PUBLIC_SUPABASE_URL` or `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` is missing |
| `500` | `INTERNAL_ERROR` | Unexpected runtime error |

---

## Architecture Separation

- **Route handlers (thin HTTP layer):** `app/api/products/route.ts`, `app/api/products/[id]/route.ts`
- **Service & validation layer (DB-agnostic):** `lib/catalog/service.ts`
- **Mappers (row → DTO):** `lib/catalog/mappers.ts`
- **Supabase repository:** `lib/catalog/supabase-repository.ts`
- **Public Supabase client:** `lib/supabase/catalog-client.ts`
- **Response/error helpers:** `lib/api/responses.ts`
