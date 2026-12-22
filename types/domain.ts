/**
 * Shared domain types & API DTO contracts for Myntra StyleLab.
 *
 * Conventions:
 * - All monetary values are integer INR paise (`100` paise = `₹1.00`).
 *   Use helpers from `@/lib/money` when converting for display or input.
 * - All timestamps are ISO-8601 UTC strings from PostgreSQL `timestamptz`.
 * - This module contains zero server secrets and is safe for client & server imports.
 */

export const PRODUCT_CATEGORIES = ["top", "bottom", "footwear", "accessory"] as const;
export type ProductCategory = (typeof PRODUCT_CATEGORIES)[number];

export const OCCASIONS = ["casual", "ethnic", "party", "office"] as const;
export type Occasion = (typeof OCCASIONS)[number];

export const GENDERS = ["men", "women", "unisex"] as const;
export type Gender = (typeof GENDERS)[number];

export const FIT_TYPES = ["slim", "regular", "relaxed"] as const;
export type FitType = (typeof FIT_TYPES)[number];

export const APPAREL_SIZES = ["XS", "S", "M", "L", "XL", "XXL"] as const;
export type ApparelSize = (typeof APPAREL_SIZES)[number];

export const SIZE_TYPES = ["apparel", "waist", "footwear", "one_size"] as const;
export type SizeType = (typeof SIZE_TYPES)[number];

export const PRODUCT_STATUSES = ["draft", "published", "archived"] as const;
export type ProductStatus = (typeof PRODUCT_STATUSES)[number];

export const OUTFIT_VISIBILITIES = ["private", "unlisted", "public"] as const;
export type OutfitVisibility = (typeof OUTFIT_VISIBILITIES)[number];

export const REQUIRED_OUTFIT_SLOTS = ["top", "bottom"] as const;
export type RequiredOutfitSlot = (typeof REQUIRED_OUTFIT_SLOTS)[number];

export const OPTIONAL_OUTFIT_SLOTS = ["footwear", "accessory"] as const;
export type OptionalOutfitSlot = (typeof OPTIONAL_OUTFIT_SLOTS)[number];

export const OUTFIT_SLOTS = [...REQUIRED_OUTFIT_SLOTS, ...OPTIONAL_OUTFIT_SLOTS] as const;
export type OutfitSlot = (typeof OUTFIT_SLOTS)[number];

export const ORDER_STATUSES = [
  "pending",
  "confirmed",
  "shipped",
  "delivered",
  "cancelled",
  "returned",
] as const;
export type OrderStatus = (typeof ORDER_STATUSES)[number];

export const FEEDBACK_ELIGIBLE_ORDER_STATUSES = [
  "confirmed",
  "shipped",
  "delivered",
  "returned",
] as const satisfies readonly OrderStatus[];

export const FIT_RATINGS = [
  "too_tight",
  "slightly_tight",
  "perfect",
  "slightly_loose",
  "too_loose",
] as const;
export type FitRating = (typeof FIT_RATINGS)[number];

export const EXCHANGE_ACTIONS = ["size_down", "keep", "size_up"] as const;
export type ExchangeAction = (typeof EXCHANGE_ACTIONS)[number];

export const RETURN_REASONS = [
  "none",
  "size_too_small",
  "size_too_large",
  "fit_mismatch",
  "color_mismatch",
  "quality_issue",
  "changed_mind",
  "other",
] as const;
export type ReturnReason = (typeof RETURN_REASONS)[number];

export interface ProfileDTO {
  id: string;
  email: string;
  fullName: string | null;
  avatarUrl: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface ProductSizeDTO {
  id: string;
  productId: string;
  sizeLabel: string;
  sizeType: SizeType;
  stockQty: number;
  /** Signed integer paise delta added to `ProductDTO.pricePaise` (may be 0 or negative). */
  priceDeltaPaise: number;
  chestCm: number | null;
  waistCm: number | null;
  hipCm: number | null;
  recommendedMinHeightCm: number | null;
  recommendedMaxHeightCm: number | null;
  recommendedMinWeightKg: number | null;
  recommendedMaxWeightKg: number | null;
  isAvailable: boolean;
  sortOrder: number;
}

export interface ProductDTO {
  id: string;
  slug: string;
  skuCode: string;
  title: string;
  brand: string;
  description: string;
  category: ProductCategory;
  occasion: Occasion;
  gender: Gender;
  fitType: FitType;
  colorPrimary: string;
  colorHex: string | null;
  fabric: string | null;
  /** Integer INR paise (149900 = ₹1,499). */
  pricePaise: number;
  /** Integer INR paise MRP (>= pricePaise). */
  mrpPaise: number;
  currency: "INR";
  imageUrl: string;
  galleryUrls: string[];
  styleTags: string[];
  sizes: ProductSizeDTO[];
}

export interface ProductQueryParams {
  category?: ProductCategory;
  occasion?: Occasion;
  gender?: Gender;
  minPricePaise?: number;
  maxPricePaise?: number;
  size?: string;
  q?: string;
  sort?: "newest" | "price_asc" | "price_desc";
  page?: number;
  limit?: number;
}

export interface OutfitProductSummaryDTO {
  id: string;
  slug: string;
  title: string;
  brand: string;
  category: ProductCategory;
  occasion: Occasion;
  pricePaise: number;
  mrpPaise: number;
  imageUrl: string;
}

export interface OutfitItemDTO {
  id: string;
  slot: OutfitSlot;
  product: OutfitProductSummaryDTO;
  productSizeId: string | null;
  sizeLabel: string | null;
  /** Effective item price in integer paise (`pricePaise + size.priceDeltaPaise`). */
  effectivePricePaise: number;
}

export interface OutfitDTO {
  id: string;
  title: string;
  occasion: Occasion | null;
  notes: string | null;
  visibility: OutfitVisibility;
  shareToken: string | null;
  shareUrl: string | null;
  /** Sum of item effective prices in integer paise (cached server-side). */
  totalPricePaise: number;
  items: OutfitItemDTO[];
  createdAt: string;
  updatedAt: string;
}

/** Public view of a shared outfit (no owner ID/email exposed). */
export type SharedOutfitDTO = Omit<OutfitDTO, "shareToken" | "shareUrl"> & {
  visibility: Exclude<OutfitVisibility, "private">;
};

export interface FitProfileInput {
  heightCm: number;
  weightKg: number;
  preferredFit: FitType;
  chestCm?: number | null;
  waistCm?: number | null;
  hipCm?: number | null;
}

export interface FitProfileDTO extends FitProfileInput {
  id: string;
  userId: string;
  recommendedSize: ApparelSize | null;
  confidencePct: number | null;
  createdAt: string;
  updatedAt: string;
}

export interface FitRecommendationDTO {
  /** Recommended available size label from the product's size chart (e.g. "M", "32", "FREE"). */
  recommendedSize: string;
  /** Database UUID of the recommended `product_sizes` row. */
  productSizeId: string;
  /** Deterministic heuristic match score in `0..100` (not a validated probability). */
  fitScore: number;
  scoreType: "heuristic";
  /** Second-best available size label when reasonably close, otherwise `null`. */
  alternativeSize: string | null;
  /** Short human-readable rationale for the recommendation. */
  explanation: string;
  /** True when relevant body measurements (or one-size fit) were sufficient. */
  measurementsSufficient: boolean;
  /** Clear statement that `fitScore` is an estimate. */
  disclaimer: string;
}

export interface CartItemDTO {
  id: string;
  productId: string;
  productSizeId: string;
  sizeLabel: string;
  quantity: number;
  /** Authoritative price resolved live from `products` + `product_sizes` (paise). */
  unitPricePaise: number;
  lineTotalPaise: number;
  stockQty: number;
  title: string;
  brand: string;
  imageUrl: string;
  slug: string;
  sourceOutfitId: string | null;
}

export interface CartSummaryDTO {
  items: CartItemDTO[];
  subtotalPaise: number;
  itemCount: number;
  currency: "INR";
}

export interface ShippingAddress {
  line1: string;
  line2?: string;
  city: string;
  state: string;
  postalCode: string;
  phone: string;
}

export interface CheckoutInput {
  shippingName: string;
  shippingAddress: ShippingAddress;
  /** Optional client-generated key to make mock checkout idempotent across retries. */
  idempotencyKey?: string;
}

export interface OrderItemDTO {
  id: string;
  productId: string;
  productSizeId: string;
  title: string;
  brand: string;
  imageUrl: string;
  sizeLabel: string;
  /** Server-captured snapshot price in integer paise at purchase time. */
  unitPricePaise: number;
  quantity: number;
  lineTotalPaise: number;
  feedbackSubmitted: boolean;
}

export interface OrderDTO {
  id: string;
  orderNumber: string;
  status: OrderStatus;
  subtotalPaise: number;
  discountPaise: number;
  shippingPaise: number;
  totalPaise: number;
  currency: "INR";
  shippingName: string;
  shippingAddress: ShippingAddress;
  items: OrderItemDTO[];
  placedAt: string;
  createdAt: string;
  updatedAt: string;
}

export interface FitFeedbackInput {
  orderItemId: string;
  /** Optional parent order UUID check to guard against cross-order item references. */
  orderId?: string;
  fitRating: FitRating;
  wouldExchangeSize?: ExchangeAction | null;
  isReturnRequested: boolean;
  returnReason: ReturnReason;
  comment?: string | null;
}

export interface FitFeedbackDTO {
  id: string;
  orderItemId: string;
  productId: string;
  purchasedSizeLabel: string;
  fitRating: FitRating;
  wouldExchangeSize?: ExchangeAction | null;
  isReturnRequested: boolean;
  returnReason: ReturnReason;
  comment?: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface FitFeedbackWithContextDTO extends FitFeedbackDTO {
  orderId: string;
  orderNumber: string;
  orderStatus: OrderStatus;
  productTitle: string;
  productBrand: string;
  productImageUrl: string;
  unitPricePaise: number;
  quantity: number;
}

export interface InsightsFiltersDTO {
  from: string;
  to: string;
  days: number | null;
  category: ProductCategory | null;
  occasion: Occasion | null;
}

export interface InsightsOverviewDTO {
  /** Total orders placed within the date range (all statuses). */
  orderCount: number;
  /** Accepted mock orders (`confirmed`, `shipped`, `delivered`, `returned`). */
  confirmedOrderCount: number;
  /** Orders with status `cancelled`. */
  cancelledOrderCount: number;
  /** Sum of ordered item quantities across accepted orders matching filters. */
  unitsOrdered: number;
  /** Integer INR paise value across accepted orders (line-item sum when category/occasion filtered). */
  orderValuePaise: number;
  /** Basis used for `orderValuePaise` (`order_totals` unfiltered vs `matching_order_items` filtered). */
  orderValueBasis: "order_totals" | "matching_order_items";
  /** Total fit feedback submissions matching filters. */
  feedbackCount: number;
  /** Total return requests (`isReturnRequested = true`) matching filters. */
  returnRequestCount: number;
}

export interface InsightsOutfitProductSummaryDTO {
  productId: string;
  title: string;
  category: ProductCategory;
  imageUrl: string;
}

export interface MostSavedOutfitInsightDTO {
  outfitId: string;
  title: string;
  occasion: Occasion | null;
  visibility: OutfitVisibility;
  /** Number of saved outfit records sharing this exact sorted product composition (anonymized). */
  saveCount: number;
  /** Number of cart additions attributed to this outfit via `source_outfit_id`. */
  cartAdditions: number;
  totalPricePaise: number;
  products: InsightsOutfitProductSummaryDTO[];
}

export interface PopularProductInsightDTO {
  productId: string;
  title: string;
  brand: string;
  category: ProductCategory;
  occasion: Occasion;
  imageUrl: string;
  quantityOrdered: number;
  orderCount: number;
  revenuePaise: number;
}

export interface SizingIssueInsightDTO {
  productId: string;
  title: string;
  brand: string;
  category: ProductCategory;
  occasion: Occasion;
  /** Sample size (`fit_feedback` count for this product matching filters). */
  feedbackCount: number;
  tightCount: number;
  perfectCount: number;
  looseCount: number;
  returnCount: number;
  /** Percentage of `feedbackCount` rated tight (`too_tight` + `slightly_tight`); `null` when sample is 0. */
  tightPct: number | null;
  /** Percentage of `feedbackCount` rated `perfect`; `null` when sample is 0. */
  perfectPct: number | null;
  /** Percentage of `feedbackCount` rated loose (`slightly_loose` + `too_loose`); `null` when sample is 0. */
  loosePct: number | null;
}

export interface FitDistributionBucketDTO {
  fitRating: FitRating;
  label: string;
  count: number;
  /** Percentage of total feedback in the filtered window; `null` when total feedback is 0. */
  percentage: number | null;
}

export interface ReturnReasonInsightDTO {
  returnReason: Exclude<ReturnReason, "none">;
  label: string;
  count: number;
  /** Percentage of requested returns in the filtered window; `null` when total returns is 0. */
  percentage: number | null;
}

export interface StoreInsightsDTO {
  filters: InsightsFiltersDTO;
  overview: InsightsOverviewDTO;
  mostSavedOutfits: MostSavedOutfitInsightDTO[];
  popularProducts: PopularProductInsightDTO[];
  sizingIssues: SizingIssueInsightDTO[];
  fitDistribution: FitDistributionBucketDTO[];
  returnReasons: ReturnReasonInsightDTO[];
}

export interface ApiErrorEnvelope {
  error: {
    code: string;
    message: string;
    details?: Record<string, string[]>;
  };
}

export interface PaginatedResponse<T> {
  items: T[];
  page: number;
  limit: number;
  total: number;
}
