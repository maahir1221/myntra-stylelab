/**
 * Typed client wrapper for Myntra StyleLab Next.js App Router API routes.
 * Uses exact shared DTO contracts from `@/types/domain`.
 *
 * Returns discriminated results instead of throwing so UI components can
 * handle live responses and unconfigured/signed-out states cleanly.
 */
import type {
  ApiErrorEnvelope,
  CartItemDTO,
  CartSummaryDTO,
  CheckoutInput,
  FitFeedbackInput,
  FitFeedbackWithContextDTO,
  FitRecommendationDTO,
  FitType,
  Occasion,
  OrderDTO,
  OutfitDTO,
  OutfitSlot,
  OutfitVisibility,
  PaginatedResponse,
  ProductCategory,
  ProductDTO,
  ProductQueryParams,
  SharedOutfitDTO,
  StoreInsightsDTO,
} from "@/types/domain";

export type ApiResult<T> =
  | { ok: true; status: number; data: T }
  | { ok: false; status: number; code: string; message: string };

async function requestJson<T>(
  url: string,
  init?: RequestInit
): Promise<ApiResult<T>> {
  try {
    const res = await fetch(url, {
      ...init,
      headers: {
        ...(init?.body ? { "Content-Type": "application/json" } : {}),
        ...(init?.headers ?? {}),
      },
      credentials: "same-origin",
      cache: "no-store",
    });

    const json = (await res.json().catch(() => null)) as
      | T
      | ApiErrorEnvelope
      | null;

    if (!res.ok) {
      const err = (json as ApiErrorEnvelope | null)?.error;
      return {
        ok: false,
        status: res.status,
        code: err?.code ?? "REQUEST_FAILED",
        message: err?.message ?? `Request failed (${res.status})`,
      };
    }

    return { ok: true, status: res.status, data: json as T };
  } catch {
    return {
      ok: false,
      status: 0,
      code: "NETWORK_ERROR",
      message: "Unable to reach the server.",
    };
  }
}

/* -------------------------------------------------------------------------- */
/* Products                                                                   */
/* -------------------------------------------------------------------------- */

export function fetchProducts(
  params?: ProductQueryParams
): Promise<ApiResult<PaginatedResponse<ProductDTO>>> {
  const qs = new URLSearchParams();
  if (params?.category) qs.set("category", params.category);
  if (params?.occasion) qs.set("occasion", params.occasion);
  if (params?.gender) qs.set("gender", params.gender);
  if (params?.minPricePaise != null)
    qs.set("minPricePaise", String(params.minPricePaise));
  if (params?.maxPricePaise != null)
    qs.set("maxPricePaise", String(params.maxPricePaise));
  if (params?.size) qs.set("size", params.size);
  if (params?.q) qs.set("q", params.q);
  if (params?.sort) qs.set("sort", params.sort);
  if (params?.page != null) qs.set("page", String(params.page));
  if (params?.limit != null) qs.set("limit", String(params.limit));
  const query = qs.toString();
  return requestJson<PaginatedResponse<ProductDTO>>(
    `/api/products${query ? `?${query}` : ""}`
  );
}

export function fetchProductById(
  id: string
): Promise<ApiResult<{ product: ProductDTO }>> {
  return requestJson<{ product: ProductDTO }>(
    `/api/products/${encodeURIComponent(id)}`
  );
}

/* -------------------------------------------------------------------------- */
/* Outfits                                                                    */
/* -------------------------------------------------------------------------- */

export interface CreateOutfitPayload {
  title: string;
  occasion?: Occasion | null;
  notes?: string | null;
  visibility?: OutfitVisibility;
  items: Array<{
    slot: OutfitSlot;
    productId: string;
    productSizeId?: string | null;
  }>;
}

export function fetchOutfits(
  page = 1,
  limit = 12
): Promise<ApiResult<PaginatedResponse<OutfitDTO>>> {
  return requestJson<PaginatedResponse<OutfitDTO>>(
    `/api/outfits?page=${page}&limit=${limit}`
  );
}

export function createOutfit(
  payload: CreateOutfitPayload
): Promise<ApiResult<{ outfit: OutfitDTO }>> {
  return requestJson<{ outfit: OutfitDTO }>("/api/outfits", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export function deleteOutfit(
  id: string
): Promise<ApiResult<{ deleted: true; id: string }>> {
  return requestJson<{ deleted: true; id: string }>(
    `/api/outfits/${encodeURIComponent(id)}`,
    { method: "DELETE" }
  );
}

export function fetchSharedOutfit(
  token: string
): Promise<ApiResult<{ outfit: SharedOutfitDTO }>> {
  return requestJson<{ outfit: SharedOutfitDTO }>(
    `/api/outfits/shared/${encodeURIComponent(token)}`
  );
}

/* -------------------------------------------------------------------------- */
/* Smart Fit Advisor                                                          */
/* -------------------------------------------------------------------------- */

export interface FitRecommendPayload {
  productId: string;
  heightCm: number;
  weightKg: number;
  preferredFit: FitType;
  chestCm?: number | null;
  waistCm?: number | null;
  hipCm?: number | null;
}

export function requestFitRecommendation(
  payload: FitRecommendPayload
): Promise<ApiResult<FitRecommendationDTO>> {
  return requestJson<FitRecommendationDTO>("/api/fit/recommend", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

/* -------------------------------------------------------------------------- */
/* Cart & Checkout                                                            */
/* -------------------------------------------------------------------------- */

export interface AddToCartPayload {
  productId: string;
  productSizeId: string;
  quantity?: number;
  sourceOutfitId?: string | null;
}

export function fetchCart(): Promise<ApiResult<CartSummaryDTO>> {
  return requestJson<CartSummaryDTO>("/api/cart");
}

export function addToCart(
  payload: AddToCartPayload
): Promise<ApiResult<{ item: CartItemDTO; cart: CartSummaryDTO }>> {
  return requestJson<{ item: CartItemDTO; cart: CartSummaryDTO }>("/api/cart", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export function updateCartItem(
  id: string,
  quantity: number
): Promise<ApiResult<{ item: CartItemDTO; cart: CartSummaryDTO }>> {
  return requestJson<{ item: CartItemDTO; cart: CartSummaryDTO }>(
    `/api/cart/${encodeURIComponent(id)}`,
    {
      method: "PATCH",
      body: JSON.stringify({ quantity }),
    }
  );
}

export function removeCartItem(
  id: string
): Promise<ApiResult<{ deleted: true; id: string; cart: CartSummaryDTO }>> {
  return requestJson<{ deleted: true; id: string; cart: CartSummaryDTO }>(
    `/api/cart/${encodeURIComponent(id)}`,
    { method: "DELETE" }
  );
}

export function placeOrder(
  payload: CheckoutInput
): Promise<ApiResult<{ order: OrderDTO; replayed: boolean }>> {
  return requestJson<{ order: OrderDTO; replayed: boolean }>("/api/orders", {
    method: "POST",
    body: JSON.stringify(payload),
    headers: payload.idempotencyKey
      ? { "Idempotency-Key": payload.idempotencyKey }
      : undefined,
  });
}

export function fetchOrders(
  page = 1,
  limit = 12
): Promise<ApiResult<PaginatedResponse<OrderDTO>>> {
  return requestJson<PaginatedResponse<OrderDTO>>(
    `/api/orders?page=${page}&limit=${limit}`
  );
}

/* -------------------------------------------------------------------------- */
/* Fit Feedback                                                               */
/* -------------------------------------------------------------------------- */

export function submitFitFeedback(
  payload: FitFeedbackInput
): Promise<ApiResult<{ feedback: FitFeedbackWithContextDTO }>> {
  return requestJson<{ feedback: FitFeedbackWithContextDTO }>("/api/feedback", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

/* -------------------------------------------------------------------------- */
/* Store Insights (Admin)                                                     */
/* -------------------------------------------------------------------------- */

export interface InsightsQuery {
  days?: number;
  from?: string;
  to?: string;
  category?: ProductCategory;
  occasion?: Occasion;
}

export function fetchInsights(
  query?: InsightsQuery
): Promise<ApiResult<StoreInsightsDTO>> {
  const qs = new URLSearchParams();
  if (query?.days != null) qs.set("days", String(query.days));
  if (query?.from) qs.set("from", query.from);
  if (query?.to) qs.set("to", query.to);
  if (query?.category) qs.set("category", query.category);
  if (query?.occasion) qs.set("occasion", query.occasion);
  const str = qs.toString();
  return requestJson<StoreInsightsDTO>(
    `/api/insights${str ? `?${str}` : ""}`
  );
}

/** True when a value is a canonical PostgreSQL UUID v1-v5 string. */
export function isUuid(value: string): boolean {
  return /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(
    value
  );
}
