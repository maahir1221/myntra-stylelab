import type {
  OrderDTO,
  OrderItemDTO,
  OrderStatus,
  ShippingAddress,
} from "@/types/domain";

/** Matches private.place_order_atomic shipping rule in migration 006. */
export const FREE_SHIPPING_THRESHOLD_PAISE = 99900 as const; // ₹999
export const STANDARD_SHIPPING_PAISE = 4900 as const; // ₹49

export function calculateShippingPaise(subtotalPaise: number): number {
  return subtotalPaise >= FREE_SHIPPING_THRESHOLD_PAISE ? 0 : STANDARD_SHIPPING_PAISE;
}

export function calculateOrderTotals(
  subtotalPaise: number,
  discountPaise = 0
): {
  subtotalPaise: number;
  discountPaise: number;
  shippingPaise: number;
  totalPaise: number;
} {
  const shippingPaise = calculateShippingPaise(subtotalPaise);
  return {
    subtotalPaise,
    discountPaise,
    shippingPaise,
    totalPaise: subtotalPaise - discountPaise + shippingPaise,
  };
}

export interface OrderItemFeedbackRow {
  id: string;
}

export interface OrderItemRow {
  id: string;
  product_id: string;
  product_size_id: string;
  product_title_snapshot: string;
  brand_snapshot: string;
  image_url_snapshot: string;
  size_label_snapshot: string;
  unit_price_paise: number;
  quantity: number;
  line_total_paise: number;
  fit_feedback?: OrderItemFeedbackRow | OrderItemFeedbackRow[] | null;
}

export interface OrderRow {
  id: string;
  order_number: string;
  user_id: string;
  status: OrderStatus;
  subtotal_paise: number;
  discount_paise: number;
  shipping_paise: number;
  total_paise: number;
  currency: "INR";
  shipping_name: string;
  shipping_address: ShippingAddress;
  placed_at: string;
  created_at: string;
  updated_at: string;
  order_items?: OrderItemRow[];
}

function hasFeedbackRow(
  feedback: OrderItemFeedbackRow | OrderItemFeedbackRow[] | null | undefined
): boolean {
  if (!feedback) return false;
  return Array.isArray(feedback) ? feedback.length > 0 : Boolean(feedback.id);
}

export function mapOrderItemRow(row: OrderItemRow): OrderItemDTO {
  return {
    id: row.id,
    productId: row.product_id,
    productSizeId: row.product_size_id,
    title: row.product_title_snapshot,
    brand: row.brand_snapshot,
    imageUrl: row.image_url_snapshot,
    sizeLabel: row.size_label_snapshot,
    unitPricePaise: row.unit_price_paise,
    quantity: row.quantity,
    lineTotalPaise: row.line_total_paise,
    feedbackSubmitted: hasFeedbackRow(row.fit_feedback),
  };
}

export function mapOrderRow(row: OrderRow): OrderDTO {
  return {
    id: row.id,
    orderNumber: row.order_number,
    status: row.status,
    subtotalPaise: row.subtotal_paise,
    discountPaise: row.discount_paise,
    shippingPaise: row.shipping_paise,
    totalPaise: row.total_paise,
    currency: row.currency,
    shippingName: row.shipping_name,
    shippingAddress: row.shipping_address,
    items: (row.order_items ?? []).map(mapOrderItemRow),
    placedAt: row.placed_at,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}
