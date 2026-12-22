# Store Insights API (Phase 7 — Admin Only)

Aggregated analytics endpoint powering the Store Insights dashboard.

- **Authorization:** Requires a valid Supabase Auth session **and** server-controlled `app_metadata.role === "admin"` (`user_metadata` is **never** trusted).
  - Unauthenticated → `401 UNAUTHENTICATED`
  - Authenticated non-admin → `403 FORBIDDEN`
- **Privacy guarantee:** Never selects or returns `user_id`, `email`, `shipping_name`, `shipping_address`, `comment`, or `fit_profiles` (individual body measurements).
- **Monetary convention:** All prices and revenue are **integer INR paise** (`149900` = `₹1,499`).

---

## `GET /api/insights`

### Query Parameters

| Parameter | Type | Default | Constraints / Notes |
|---|---|---|---|
| `days` | integer | `30` | `1`–`365`. Used only when neither `from` nor `to` is supplied. Window is `[now - days*24h, now]` in UTC. |
| `from` | string | — | Valid calendar date `YYYY-MM-DD`. Interpreted inclusively as `YYYY-MM-DDT00:00:00.000Z` (UTC). |
| `to` | string | — | Valid calendar date `YYYY-MM-DD`. Interpreted inclusively as `YYYY-MM-DDT23:59:59.999Z` (UTC). Must be `>= from`. |
| `category` | enum | — | `top` \| `bottom` \| `footwear` \| `accessory` |
| `occasion` | enum | — | `casual` \| `ethnic` \| `party` \| `office` |

If only `from` is provided, `to` defaults to today (UTC). If only `to` is provided, `from` defaults to 30 days prior (UTC).

---

## Analytics Calculation Definitions

1. **Order Overview (`overview`):**
   - `orderCount`: Total orders placed in window (all statuses, filtered to orders containing at least one matching item when `category`/`occasion` is set).
   - `confirmedOrderCount`: Accepted mock orders with status in `confirmed | shipped | delivered | returned` (excludes `pending` and `cancelled`).
   - `cancelledOrderCount`: Orders with status `cancelled`.
   - `unitsOrdered`: Sum of `order_items.quantity` across accepted orders matching filters.
   - `orderValuePaise`: Sum of `orders.total_paise` when unfiltered (`orderValueBasis: "order_totals"`), or sum of matching `order_items.line_total_paise` when `category`/`occasion` filtered (`orderValueBasis: "matching_order_items"`) to avoid double-counting multi-category orders.
   - `feedbackCount`: Total `fit_feedback` records matching window and product filters.
   - `returnRequestCount`: `fit_feedback` records where `is_return_requested = true`.
2. **Most Saved Outfits (`mostSavedOutfits`, top 10):**
   - Groups saved outfits within the date range by exact sorted `productId` composition (anonymized — no owner IDs or emails).
   - `saveCount`: Number of saved outfit records sharing that composition.
   - `cartAdditions`: Count of `cart_items` referencing `source_outfit_id` (aligned with `analytics.most_saved_outfits`).
   - Ranked by `saveCount DESC`, `cartAdditions DESC`, `title ASC`.
3. **Popular Products (`popularProducts`):**
   - Ranked across accepted orders by `quantityOrdered DESC`, `orderCount DESC`, `title ASC`.
   - Includes `revenuePaise` (sum of `line_total_paise`).
4. **Sizing Issues (`sizingIssues`):**
   - Aggregates `fit_feedback` per published product matching filters (`tightCount` = `too_tight + slightly_tight`, `perfectCount` = `perfect`, `looseCount` = `slightly_loose + too_loose`, `returnCount` = `is_return_requested = true`).
   - Always includes sample size `feedbackCount` alongside rounded percentages (`tightPct`, `perfectPct`, `loosePct`).
   - Products with **0 feedback** remain included with zero counts and `null` percentages (never `NaN`).
5. **Fit Feedback Distribution (`fitDistribution`):**
   - Always returns all 5 ratings in order (`too_tight`, `slightly_tight`, `perfect`, `slightly_loose`, `too_loose`) with display labels, counts, and percentages (`null` when total feedback is `0`).
6. **Return Reasons (`returnReasons`):**
   - Aggregates **only** rows where `is_return_requested = true` and `return_reason !== "none"`.
   - Sorted by `count DESC`, `returnReason ASC`. Returns `[]` when there are no return requests.

> **Relation to `analytics.*` SQL views:** Because the `analytics` schema is intentionally non-exposed via PostgREST, `lib/insights/supabase-repository.ts` queries only non-PII columns using `service_role` (after `requireAdminUser()`) so date, category, and occasion filters work accurately while staying aligned with the definitions in `analytics.most_saved_outfits`, `analytics.top_sizing_issues`, and `analytics.return_reason_breakdown`.

---

## Example `200 OK` Response

```json
{
  "filters": {
    "from": "2026-11-22T07:00:00.000Z",
    "to": "2026-12-22T07:00:00.000Z",
    "days": 30,
    "category": null,
    "occasion": null
  },
  "overview": {
    "orderCount": 4,
    "confirmedOrderCount": 3,
    "cancelledOrderCount": 1,
    "unitsOrdered": 5,
    "orderValuePaise": 789500,
    "orderValueBasis": "order_totals",
    "feedbackCount": 3,
    "returnRequestCount": 1
  },
  "mostSavedOutfits": [
    {
      "outfitId": "99999999-9999-4999-8999-999999999999",
      "title": "Festive Evening Look",
      "occasion": "ethnic",
      "visibility": "public",
      "saveCount": 2,
      "cartAdditions": 3,
      "totalPricePaise": 479700,
      "products": [
        {
          "productId": "11111111-1111-4111-8111-111111111111",
          "title": "Embroidered Silk Blend Kurta",
          "category": "top",
          "imageUrl": "/images/catalog/anouk-embroidered-festive-kurta.jpg"
        }
      ]
    }
  ],
  "popularProducts": [
    {
      "productId": "11111111-1111-4111-8111-111111111111",
      "title": "Embroidered Silk Blend Kurta",
      "brand": "Anouk",
      "category": "top",
      "occasion": "ethnic",
      "imageUrl": "/images/catalog/anouk-embroidered-festive-kurta.jpg",
      "quantityOrdered": 3,
      "orderCount": 2,
      "revenuePaise": 569700
    }
  ],
  "sizingIssues": [
    {
      "productId": "11111111-1111-4111-8111-111111111111",
      "title": "Embroidered Silk Blend Kurta",
      "brand": "Anouk",
      "category": "top",
      "occasion": "ethnic",
      "feedbackCount": 3,
      "tightCount": 1,
      "perfectCount": 1,
      "looseCount": 1,
      "returnCount": 1,
      "tightPct": 33.3,
      "perfectPct": 33.3,
      "loosePct": 33.3
    }
  ],
  "fitDistribution": [
    { "fitRating": "too_tight", "label": "Too tight", "count": 1, "percentage": 33.3 },
    { "fitRating": "slightly_tight", "label": "Slightly tight", "count": 0, "percentage": 0 },
    { "fitRating": "perfect", "label": "Perfect fit", "count": 1, "percentage": 33.3 },
    { "fitRating": "slightly_loose", "label": "Slightly loose", "count": 0, "percentage": 0 },
    { "fitRating": "too_loose", "label": "Too loose", "count": 1, "percentage": 33.3 }
  ],
  "returnReasons": [
    { "returnReason": "size_too_large", "label": "Size too large", "count": 1, "percentage": 100 }
  ]
}
```

---

## Error Codes

| Status | `error.code` | Cause |
|---|---|---|
| `400` | `VALIDATION_ERROR` | Invalid `days`, malformed/impossible `from`/`to` date, `from > to`, or unknown `category`/`occasion` |
| `401` | `UNAUTHENTICATED` | Missing or invalid Supabase Auth session |
| `403` | `FORBIDDEN` | Authenticated user does not have `app_metadata.role = "admin"` |
| `500` | `INSIGHTS_QUERY_FAILED` | Database query error while loading analytics |
| `503` | `DATABASE_NOT_CONFIGURED` | Supabase env vars missing |

---

## Frontend Usage Guide

- **KPI Cards:** Bind directly to `overview` (`formatPaise(overview.orderValuePaise)`).
- **Bar / Donut Charts:** Use `fitDistribution` (always 5 ordered buckets) and `returnReasons` (`label` + `count` + `percentage`). Show empty states when `percentage === null` or `returnReasons.length === 0`.
- **Rankings Tables:** Render `mostSavedOutfits` (thumbnail strip from `products`, `saveCount`, `cartAdditions`, `formatPaise(totalPricePaise)`) and `popularProducts`.
- **Sizing Alert Table:** Display `feedbackCount` (`n = ...`) next to `tightPct` / `loosePct` so store operators see sample size before acting; show `"No feedback yet"` when `feedbackCount === 0`.
