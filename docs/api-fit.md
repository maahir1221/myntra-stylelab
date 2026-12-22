# Smart Size & Fit Confidence Advisor API (Phase 4)

Deterministic, explainable size recommendation endpoint grounded in product-specific database size charts (`public.product_sizes`).

> **Important:** `fitScore` is a **heuristic match score (`0..100`)**, **not** a statistically validated probability or measured accuracy percentage. Personal body measurements are **never** logged or persisted by this endpoint.

---

## `POST /api/fit/recommend`

- **Authentication:** None required (public read of published product size charts).
- **Shared types:** [`types/domain.ts`](../types/domain.ts) (`FitRecommendationDTO`)
- **Validation:** [`lib/validators/shared.ts`](../lib/validators/shared.ts) (`fitRecommendRequestSchema`)

### Request Body

| Field | Type | Required | Constraints |
|---|---|---|---|
| `productId` | `string` (UUID) | Yes | Must reference a published product |
| `heightCm` | `number` | Yes | `120`–`230` |
| `weightKg` | `number` | Yes | `30`–`200` |
| `preferredFit` | enum | Yes | `slim` \| `regular` \| `relaxed` |
| `chestCm` | `number \| null` | No | `60`–`160` (prioritized for `top`) |
| `waistCm` | `number \| null` | No | `50`–`150` (prioritized for `bottom` and waist-sized `belt`) |
| `hipCm` | `number \| null` | No | `65`–`170` (combined with waist for `bottom`) |

### Example Request

```json
{
  "productId": "b6d9f1a0-5b7e-4c2d-9f44-1f9a2f0f8a01",
  "heightCm": 172,
  "weightKg": 68,
  "preferredFit": "regular"
}
```

### Example `200 OK` Response

```json
{
  "recommendedSize": "M",
  "productSizeId": "d8f1b3c2-7d9a-4e4f-b066-3b1c4b2b0c03",
  "fitScore": 77,
  "scoreType": "heuristic",
  "alternativeSize": "L",
  "explanation": "Based on the product's size chart, your height and weight, and your regular-fit preference (regular-cut item). Add your chest measurement for a closer match.",
  "measurementsSufficient": false,
  "disclaimer": "Estimated fit based on a heuristic size-chart match. Check the product measurements for greater confidence."
}
```

---

## How Category-Aware Recommendation Works

1. **Stock filter:** Only available sizes (`isAvailable && stockQty > 0`) can be returned. If the closest ideal size is out of stock, the best available size is returned with a note in `explanation`. If nothing is in stock → `409 NO_AVAILABLE_SIZE`.
2. **One-size accessories (`FREE`):** Returns the available one-size option directly (`fitScore: 90`, `scoreType: "heuristic"`, `measurementsSufficient: true`, `alternativeSize: null`).
3. **Footwear (`UK6–UK11`):** Explicitly returns `422 FOOTWEAR_SIZE_REQUIRES_FOOT_LENGTH` rather than fabricating a shoe size from height/weight/torso inputs.
4. **Waist-sized accessories (belts):** Requires `waistCm`; scores against `product_sizes.waist_cm` with light ease for preferred fit. Missing `waistCm` → `422 WAIST_MEASUREMENT_REQUIRED`.
5. **Apparel (`top` & `bottom`):**
   - **Priority 1 — Body measurements** (`measurementsSufficient: true`, score capped at `95`):
     - `top`: `chestCm` matched against `product_sizes.chest_cm` with ease adjusted from `preferredFit` and `product.fitType`.
     - `bottom`: weighted `waistCm` (`0.6`) and/or `hipCm` (`0.4`) against `waist_cm` / `hip_cm`.
   - **Priority 2 — Height & weight fallback** (`measurementsSufficient: false`, score capped at `82`):
     - Weighted quality score (`weight 0.65`, `height 0.35`) against each size's `recommended_min/max_*` band with a deterministic fit-preference index shift.
   - **Minimum threshold:** If the best available size scores below `35`, returns `422 NO_SUITABLE_SIZE`.
   - **Alternative size:** Surfaces the runner-up available size only when its score is `>= 40` and within `20` points of the winner.

---

## Error Responses

| Status | `error.code` | Cause |
|---|---|---|
| `400` | `INVALID_JSON` | Request body is not valid JSON |
| `400` | `VALIDATION_ERROR` | Missing/invalid `productId`, out-of-range `heightCm`/`weightKg`/measurements, invalid `preferredFit` |
| `404` | `PRODUCT_NOT_FOUND` | No published product matches `productId` |
| `409` | `NO_AVAILABLE_SIZE` | Every size for this product has `stock_qty = 0` |
| `422` | `FOOTWEAR_SIZE_REQUIRES_FOOT_LENGTH` | Footwear cannot be reliably estimated from height/weight/body measurements |
| `422` | `WAIST_MEASUREMENT_REQUIRED` | Belt/waist accessory requested without `waistCm` |
| `422` | `INSUFFICIENT_SIZE_CHART` | Apparel product lacks both garment measurements and height/weight bands |
| `422` | `NO_SUITABLE_SIZE` | No available size closely matches the supplied measurements (`fitScore < 35`) |
| `503` | `DATABASE_NOT_CONFIGURED` | Supabase env vars missing |
