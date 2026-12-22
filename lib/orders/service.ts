import { z } from "zod";
import { AppError } from "@/lib/api/responses";
import { checkoutSchema } from "@/lib/validators/shared";
import type {
  OrderDTO,
  PaginatedResponse,
  ShippingAddress,
} from "@/types/domain";

const uuidParamSchema = z.uuid();

const listOrdersQuerySchema = z.object({
  page: z.coerce.number().int().min(1).max(500).default(1),
  limit: z.coerce.number().int().min(1).max(50).default(12),
});

export interface OrderCartCheckItem {
  productId: string;
  productSizeId: string;
  quantity: number;
  productStatus: string;
  stockQty: number;
  unitPricePaise: number;
}

export interface PlaceOrderAtomicInput {
  userId: string;
  shippingName: string;
  shippingAddress: ShippingAddress;
  idempotencyKey: string | null;
}

export interface OrderRepository {
  findOrderByIdempotencyKey(
    userId: string,
    idempotencyKey: string
  ): Promise<OrderDTO | null>;
  getCartItemsForCheckout(userId: string): Promise<OrderCartCheckItem[]>;
  placeOrderAtomic(input: PlaceOrderAtomicInput): Promise<string>;
  findUserOrders(
    userId: string,
    page: number,
    limit: number
  ): Promise<{ items: OrderDTO[]; total: number }>;
  findOrderById(userId: string, orderId: string): Promise<OrderDTO | null>;
}

export function parseOrderListParams(
  searchParams: URLSearchParams
): Record<string, string> {
  const raw: Record<string, string> = {};
  const page = searchParams.get("page");
  const limit = searchParams.get("limit");
  if (page && page.trim().length > 0) raw.page = page.trim();
  if (limit && limit.trim().length > 0) raw.limit = limit.trim();
  return raw;
}

/**
 * Orchestrates mock checkout without real payment processing.
 * - Supports idempotency key from body or `Idempotency-Key` header.
 * - Ignores any client-supplied prices or totals.
 * - Relies on `place_order_atomic` so stock decrement, order snapshot insert,
 *   and cart clearing happen in a single DB transaction (cart stays untouched on failure).
 */
export async function placeMockOrder(
  userId: string,
  rawBody: unknown,
  repo: OrderRepository,
  headerIdempotencyKey?: string | null
): Promise<{ order: OrderDTO; replayed: boolean }> {
  const bodyObject =
    rawBody && typeof rawBody === "object" && !Array.isArray(rawBody)
      ? (rawBody as Record<string, unknown>)
      : rawBody;

  const mergedBody =
    bodyObject &&
    typeof bodyObject === "object" &&
    !("idempotencyKey" in bodyObject && bodyObject.idempotencyKey) &&
    headerIdempotencyKey &&
    headerIdempotencyKey.trim().length > 0
      ? { ...bodyObject, idempotencyKey: headerIdempotencyKey.trim() }
      : bodyObject;

  const parsed = checkoutSchema.parse(mergedBody);
  const idempotencyKey = parsed.idempotencyKey ?? null;

  // Fast-path idempotent replay (safe even after the cart has been cleared).
  if (idempotencyKey) {
    const existing = await repo.findOrderByIdempotencyKey(userId, idempotencyKey);
    if (existing) {
      return { order: existing, replayed: true };
    }
  }

  // Pre-flight cart checks for clear domain error messages before acquiring DB row locks.
  const cartItems = await repo.getCartItemsForCheckout(userId);
  if (cartItems.length === 0) {
    throw new AppError(400, "EMPTY_CART", "Your cart is empty.");
  }

  for (const item of cartItems) {
    if (item.productStatus !== "published") {
      throw new AppError(
        400,
        "PRODUCT_UNAVAILABLE",
        `Product '${item.productId}' is no longer available for purchase.`
      );
    }
    if (item.unitPricePaise <= 0) {
      throw new AppError(
        400,
        "INVALID_PRODUCT_PRICE",
        `Product '${item.productId}' has an invalid price.`
      );
    }
    if (item.stockQty < item.quantity) {
      throw new AppError(
        409,
        "INSUFFICIENT_STOCK",
        item.stockQty === 0
          ? `Size '${item.productSizeId}' is currently out of stock.`
          : `Only ${item.stockQty} item(s) available for size '${item.productSizeId}'.`
      );
    }
  }

  const orderId = await repo.placeOrderAtomic({
    userId,
    shippingName: parsed.shippingName,
    shippingAddress: parsed.shippingAddress,
    idempotencyKey,
  });

  const order = await repo.findOrderById(userId, orderId);
  if (!order) {
    throw new AppError(500, "ORDER_LOAD_FAILED", "Order was placed but could not be reloaded.");
  }

  return { order, replayed: false };
}

export async function listUserOrders(
  userId: string,
  rawParams: Record<string, string | number | undefined>,
  repo: OrderRepository
): Promise<PaginatedResponse<OrderDTO>> {
  const parsed = listOrdersQuerySchema.parse(rawParams);
  const { items, total } = await repo.findUserOrders(
    userId,
    parsed.page,
    parsed.limit
  );

  return {
    items,
    page: parsed.page,
    limit: parsed.limit,
    total,
  };
}

export async function getOrderById(
  userId: string,
  rawOrderId: string,
  repo: OrderRepository
): Promise<OrderDTO> {
  const parsed = uuidParamSchema.safeParse(rawOrderId.trim());
  if (!parsed.success) {
    throw new AppError(400, "INVALID_ORDER_ID", "Order ID must be a valid UUID.");
  }

  const order = await repo.findOrderById(userId, parsed.data);
  if (!order) {
    throw new AppError(404, "ORDER_NOT_FOUND", "Order not found.");
  }

  return order;
}
