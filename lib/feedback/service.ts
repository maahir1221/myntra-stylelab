import { z } from "zod";
import { AppError } from "@/lib/api/responses";
import { fitFeedbackSchema } from "@/lib/validators/shared";
import {
  FEEDBACK_ELIGIBLE_ORDER_STATUSES,
  type ExchangeAction,
  type FitFeedbackWithContextDTO,
  type FitRating,
  type OrderStatus,
  type PaginatedResponse,
  type ReturnReason,
} from "@/types/domain";

const ELIGIBLE_STATUS_SET = new Set<OrderStatus>(FEEDBACK_ELIGIBLE_ORDER_STATUSES);

const listFeedbackQuerySchema = z.object({
  page: z.coerce.number().int().min(1).max(500).default(1),
  limit: z.coerce.number().int().min(1).max(50).default(12),
});

export interface OrderItemForFeedbackLookup {
  orderItemId: string;
  orderId: string;
  orderUserId: string;
  orderStatus: OrderStatus;
  productId: string;
  sizeLabelSnapshot: string;
  hasExistingFeedback: boolean;
}

export interface CreateFitFeedbackPersistenceInput {
  userId: string;
  orderItemId: string;
  productId: string;
  purchasedSizeLabel: string;
  fitRating: FitRating;
  wouldExchangeSize: ExchangeAction | null;
  isReturnRequested: boolean;
  returnReason: ReturnReason;
  comment: string | null;
}

export interface FeedbackRepository {
  findOrderItemForFeedback(
    userId: string,
    orderItemId: string
  ): Promise<OrderItemForFeedbackLookup | null>;
  insertFeedback(
    input: CreateFitFeedbackPersistenceInput
  ): Promise<FitFeedbackWithContextDTO>;
  findUserFeedback(
    userId: string,
    page: number,
    limit: number
  ): Promise<{ items: FitFeedbackWithContextDTO[]; total: number }>;
}

export function parseFeedbackListParams(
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
 * Validates and submits post-order fit feedback.
 * - Verifies order item exists and belongs to the authenticated user.
 * - Optionally verifies `orderId` matches the item's parent order.
 * - Allows feedback only for confirmed, shipped, delivered, or returned orders.
 * - Prevents duplicate feedback per order item (409 FEEDBACK_ALREADY_EXISTS).
 * - Always derives `productId` and `purchasedSizeLabel` from the DB order item snapshot.
 */
export async function submitFitFeedback(
  userId: string,
  rawBody: unknown,
  repo: FeedbackRepository
): Promise<FitFeedbackWithContextDTO> {
  const parsed = fitFeedbackSchema.parse(rawBody);

  const orderItem = await repo.findOrderItemForFeedback(userId, parsed.orderItemId);
  if (!orderItem || orderItem.orderUserId !== userId) {
    throw new AppError(
      404,
      "ORDER_ITEM_NOT_FOUND",
      "Purchased order item not found."
    );
  }

  if (parsed.orderId !== undefined && orderItem.orderId !== parsed.orderId) {
    throw new AppError(
      400,
      "ORDER_ITEM_ORDER_MISMATCH",
      "The specified order item does not belong to that order."
    );
  }

  if (!ELIGIBLE_STATUS_SET.has(orderItem.orderStatus)) {
    throw new AppError(
      422,
      "ORDER_NOT_ELIGIBLE_FOR_FEEDBACK",
      `Fit feedback cannot be submitted for an order with status '${orderItem.orderStatus}'.`
    );
  }

  if (orderItem.hasExistingFeedback) {
    throw new AppError(
      409,
      "FEEDBACK_ALREADY_EXISTS",
      "Fit feedback has already been submitted for this order item."
    );
  }

  const normalizedComment =
    parsed.comment && parsed.comment.length > 0 ? parsed.comment : null;

  return repo.insertFeedback({
    userId,
    orderItemId: orderItem.orderItemId,
    productId: orderItem.productId,
    purchasedSizeLabel: orderItem.sizeLabelSnapshot,
    fitRating: parsed.fitRating,
    wouldExchangeSize: parsed.wouldExchangeSize ?? null,
    isReturnRequested: parsed.isReturnRequested,
    returnReason: parsed.returnReason,
    comment: normalizedComment,
  });
}

export async function listUserFeedback(
  userId: string,
  rawParams: Record<string, string | number | undefined>,
  repo: FeedbackRepository
): Promise<PaginatedResponse<FitFeedbackWithContextDTO>> {
  const parsed = listFeedbackQuerySchema.parse(rawParams);
  const { items, total } = await repo.findUserFeedback(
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
