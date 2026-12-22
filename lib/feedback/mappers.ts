import type {
  ExchangeAction,
  FitFeedbackWithContextDTO,
  FitRating,
  OrderStatus,
  ReturnReason,
} from "@/types/domain";

export interface FeedbackOrderRow {
  id: string;
  order_number: string;
  status: OrderStatus;
}

export interface FeedbackOrderItemRow {
  id: string;
  order_id: string;
  product_id: string;
  product_title_snapshot: string;
  brand_snapshot: string;
  image_url_snapshot: string;
  size_label_snapshot: string;
  unit_price_paise: number;
  quantity: number;
  order: FeedbackOrderRow | FeedbackOrderRow[] | null;
}

export interface FitFeedbackRow {
  id: string;
  order_item_id: string;
  user_id: string;
  product_id: string;
  purchased_size_label: string;
  fit_rating: FitRating;
  would_exchange_size: ExchangeAction | null;
  is_return_requested: boolean;
  return_reason: ReturnReason;
  comment: string | null;
  created_at: string;
  updated_at: string;
  order_item: FeedbackOrderItemRow | FeedbackOrderItemRow[] | null;
}

function unwrapSingle<T>(value: T | T[] | null | undefined): T | null {
  if (!value) return null;
  return Array.isArray(value) ? (value[0] ?? null) : value;
}

export function mapFitFeedbackRow(
  row: FitFeedbackRow
): FitFeedbackWithContextDTO | null {
  const orderItem = unwrapSingle(row.order_item);
  const order = unwrapSingle(orderItem?.order);
  if (!orderItem || !order) return null;

  return {
    id: row.id,
    orderItemId: row.order_item_id,
    productId: row.product_id,
    purchasedSizeLabel: row.purchased_size_label,
    fitRating: row.fit_rating,
    wouldExchangeSize: row.would_exchange_size,
    isReturnRequested: row.is_return_requested,
    returnReason: row.return_reason,
    comment: row.comment,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
    orderId: order.id,
    orderNumber: order.order_number,
    orderStatus: order.status,
    productTitle: orderItem.product_title_snapshot,
    productBrand: orderItem.brand_snapshot,
    productImageUrl: orderItem.image_url_snapshot,
    unitPricePaise: orderItem.unit_price_paise,
    quantity: orderItem.quantity,
  };
}
