import type { SupabaseClient } from "@supabase/supabase-js";
import { AppError } from "@/lib/api/responses";
import { mapFitFeedbackRow, type FitFeedbackRow } from "@/lib/feedback/mappers";
import type {
  CreateFitFeedbackPersistenceInput,
  FeedbackRepository,
  OrderItemForFeedbackLookup,
} from "@/lib/feedback/service";
import type { FitFeedbackWithContextDTO, OrderStatus } from "@/types/domain";

const FEEDBACK_SELECT = `
  id,
  order_item_id,
  user_id,
  product_id,
  purchased_size_label,
  fit_rating,
  would_exchange_size,
  is_return_requested,
  return_reason,
  comment,
  created_at,
  updated_at,
  order_item:order_items (
    id,
    order_id,
    product_id,
    product_title_snapshot,
    brand_snapshot,
    image_url_snapshot,
    size_label_snapshot,
    unit_price_paise,
    quantity,
    order:orders (
      id,
      order_number,
      status
    )
  )
`;

export function createSupabaseFeedbackRepository(
  userClient: SupabaseClient
): FeedbackRepository {
  return {
    async findOrderItemForFeedback(
      userId: string,
      orderItemId: string
    ): Promise<OrderItemForFeedbackLookup | null> {
      const { data, error } = await userClient
        .from("order_items")
        .select(
          `id, order_id, product_id, size_label_snapshot, order:orders!inner(id, user_id, status), fit_feedback(id)`
        )
        .eq("id", orderItemId)
        .eq("order.user_id", userId)
        .maybeSingle();

      if (error) {
        throw new AppError(500, "FEEDBACK_QUERY_FAILED", "Failed to verify order item.");
      }

      if (!data) return null;

      const typed = data as unknown as {
        id: string;
        order_id: string;
        product_id: string;
        size_label_snapshot: string;
        order:
          | { id: string; user_id: string; status: OrderStatus }
          | Array<{ id: string; user_id: string; status: OrderStatus }>;
        fit_feedback?: { id: string } | Array<{ id: string }> | null;
      };
      const order = Array.isArray(typed.order) ? typed.order[0] : typed.order;
      if (!order) return null;

      const hasExistingFeedback = Array.isArray(typed.fit_feedback)
        ? typed.fit_feedback.length > 0
        : Boolean(typed.fit_feedback?.id);

      return {
        orderItemId: typed.id,
        orderId: typed.order_id,
        orderUserId: order.user_id,
        orderStatus: order.status,
        productId: typed.product_id,
        sizeLabelSnapshot: typed.size_label_snapshot,
        hasExistingFeedback,
      };
    },

    async insertFeedback(
      input: CreateFitFeedbackPersistenceInput
    ): Promise<FitFeedbackWithContextDTO> {
      const { data, error } = await userClient
        .from("fit_feedback")
        .insert({
          user_id: input.userId,
          order_item_id: input.orderItemId,
          product_id: input.productId,
          purchased_size_label: input.purchasedSizeLabel,
          fit_rating: input.fitRating,
          would_exchange_size: input.wouldExchangeSize,
          is_return_requested: input.isReturnRequested,
          return_reason: input.returnReason,
          comment: input.comment,
        })
        .select(FEEDBACK_SELECT)
        .single();

      if (error || !data) {
        if (error?.code === "23505") {
          throw new AppError(
            409,
            "FEEDBACK_ALREADY_EXISTS",
            "Fit feedback has already been submitted for this order item."
          );
        }
        if (error?.code === "23514") {
          throw new AppError(
            400,
            "VALIDATION_ERROR",
            "Feedback failed database validation constraints."
          );
        }
        if (error?.code === "42501") {
          throw new AppError(
            422,
            "ORDER_NOT_ELIGIBLE_FOR_FEEDBACK",
            "This order item is not eligible for fit feedback."
          );
        }
        throw new AppError(500, "FEEDBACK_CREATE_FAILED", "Failed to save fit feedback.");
      }

      const mapped = mapFitFeedbackRow(data as unknown as FitFeedbackRow);
      if (!mapped) {
        throw new AppError(500, "FEEDBACK_LOAD_FAILED", "Feedback saved but could not be loaded.");
      }
      return mapped;
    },

    async findUserFeedback(
      userId: string,
      page: number,
      limit: number
    ): Promise<{ items: FitFeedbackWithContextDTO[]; total: number }> {
      const offset = (page - 1) * limit;

      const { data, error, count } = await userClient
        .from("fit_feedback")
        .select(FEEDBACK_SELECT, { count: "exact" })
        .eq("user_id", userId)
        .order("created_at", { ascending: false })
        .order("id", { ascending: false })
        .range(offset, offset + limit - 1);

      if (error) {
        throw new AppError(500, "FEEDBACK_QUERY_FAILED", "Failed to retrieve fit feedback.");
      }

      const rows = (data ?? []) as unknown as FitFeedbackRow[];
      return {
        items: rows
          .map(mapFitFeedbackRow)
          .filter((item): item is FitFeedbackWithContextDTO => item !== null),
        total: count ?? rows.length,
      };
    },
  };
}
