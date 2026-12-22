# Product Category & Slot Mapping

Single source of truth mapping frontend display labels to canonical backend PostgreSQL / API enum values (`types/domain.ts` and `supabase/migrations/20261222062437_catalog_tables.sql`).

---

## 1. Core Category Mapping

| Frontend Label | Backend Value (`category`) | Outfit Slot (`slot`) | Required in Outfit? | Seeded Products |
|---|---|---|---|---|
| **Tops** | `top` | `top` | **Yes** | 8 (2 per occasion) |
| **Bottoms** | `bottom` | `bottom` | **Yes** | 8 (2 per occasion) |
| **Footwear** | `footwear` | `footwear` | Optional | 8 (2 per occasion) |
| **Accessories** | `accessory` | `accessory` | Optional | 8 (2 per occasion) |

*Note: Backend CHECK constraint on `public.products.category` allows strictly `('top', 'bottom', 'footwear', 'accessory')`. Values are always lowercase singular strings in API query parameters and JSON payloads.*

---

## 2. Additional Editorial / Frontend Labels Needing Explicit Mapping

| Frontend / Editorial Term | Recommended Backend Value | Notes / Action Needed |
|---|---|---|
| `outerwear` *(appeared in early Phase 1 mock draft)* | `top` *(recommended)* | Removed from `lib/frontend/types.ts` in Phase 2. Jackets, overshirts, and blazers currently map to `top`. If separate layering slots are required later, add a dedicated DB migration (do **not** send `outerwear` to `/api/products`). |
| Shirts, Overshirts, T-shirts, Kurtas, Blouses, Camisoles | `top` | Handled by `q` search / `styleTags` filtering. |
| Jeans, Chinos, Trousers, Cargo Pants, Palazzos, Skirts, Pyjamas | `bottom` | Handled by `q` search / `styleTags` filtering. |
| Sneakers, Loafers, Juttis, Mules, Heels, Boots, Flats | `footwear` | Handled by `q` search / `styleTags` filtering. |
| Bags, Sunglasses, Jewelry, Jhumkas, Pocket Squares, Clutches, Necklaces, Watches, Belts | `accessory` | Handled by `q` search / `styleTags` filtering. |

---

## 3. Occasion & Gender Mappings

| Field | Frontend Labels | Backend Enum Values |
|---|---|---|
| `occasion` | Casual, Ethnic, Party, Office | `casual`, `ethnic`, `party`, `office` |
| `gender` | Men, Women, Unisex | `men`, `women`, `unisex` |
| `fitType` | Slim, Regular, Relaxed | `slim`, `regular`, `relaxed` |

---

## 4. Size Type Mapping by Category (`supabase/seed.sql`)

| Category | `sizeType` | Seeded Labels | Advisor Behavior (`POST /api/fit/recommend`) |
|---|---|---|---|
| `top` | `apparel` | `XS`, `S`, `M`, `L`, `XL`, `XXL` (48 rows) | Prioritizes `chestCm`; falls back to `heightCm` + `weightKg`. |
| `bottom` | `apparel` | `S`, `M`, `L`, `XL` (32 rows) | Prioritizes `waistCm` / `hipCm`; falls back to `heightCm` + `weightKg`. |
| `footwear` | `footwear` | `UK6`, `UK7`, `UK8`, `UK9`, `UK10`, `UK11` (48 rows) | Returns `422 FOOTWEAR_SIZE_REQUIRES_FOOT_LENGTH` (no apparel logic applied). |
| `accessory` (belt) | `waist` | `30`, `32`, `34`, `36` (4 rows) | Requires `waistCm`; otherwise `422 WAIST_MEASUREMENT_REQUIRED`. |
| `accessory` (other) | `one_size` | `FREE` (7 rows) | Returns `FREE` (`fitScore: 90`, `measurementsSufficient: true`). |
