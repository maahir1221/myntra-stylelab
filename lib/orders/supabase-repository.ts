import type { SupabaseClient } from "@supabase/supabase-js";
import { AppError } from "@/lib/api/responses";
import { mapOrderRow, type OrderRow } from "@/lib/orders/mappers";
import type {
  OrderCartCheckItem,
  OrderRepository,
  PlaceOrderAtomicInput,
} from "@/lib/orders/service";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import type { OrderDTO } from "@/types/domain";

const ORDER_SELECT = `
  id,
  order_number,
  user_id,
  status,
  subtotal_paise,
  discount_paise,
  shipping_paise,
  total_paise,
  currency,
  shipping_name,
  shipping_address,
  placed_at,
  created_at,
  updated_at,
  order_items (
    id,
    product_id,
    product_size_id,
    product_title_snapshot,
    brand_snapshot,
    image_url_snapshot,
    size_label_snapshot,
    unit_price_paise,
    quantity,
    line_total_paise,
    fit_feedback (id)
  )
`;

function mapCheckoutRpcError(error: { message?: string }): AppError {
  const msg = error.message ?? "";

  if (msg.includes("EMPTY_CART")) {
    return new AppError(400, "EMPTY_CART", "Your cart is empty.");
  }
  if (msg.includes("INSUFFICIENT_STOCK")) {
    return new AppError(
      409,
      "INSUFFICIENT_STOCK",
      "One or more items in your cart no longer have enough stock."
    );
  }
  if (msg.includes("PRODUCT_UNAVAILABLE")) {
    return new AppError(
      400,
      "PRODUCT_UNAVAILABLE",
      "One or more items in your cart are no longer available."
    );
  }
  if (msg.includes("INVALID_PRODUCT_PRICE")) {
    return new AppError(
      400,
      "INVALID_PRODUCT_PRICE",
      "One or more items in your cart have an invalid price."
    );
  }
  if (msg.includes("INVALID_SHIPPING_NAME") || msg.includes("INVALID_SHIPPING_ADDRESS")) {
    return new AppError(400, "INVALID_SHIPPING_DETAILS", "Shipping details are invalid.");
  }

  return new AppError(500, "CHECKOUT_FAILED", "Order placement failed. Your cart was not modified.");
}

export function createSupabaseOrderRepository(options: {
  userClient: SupabaseClient;
  adminClient?: SupabaseClient;
}): OrderRepository {
  const getAdminClient = () => options.adminClient ?? createSupabaseAdminClient();

  return {
    async findOrderByIdempotencyKey(
      userId: string,
      idempotencyKey: string
    ): Promise<OrderDTO | null> {
      const { data, error } = await options.userClient
        .from("orders")
        .select(ORDER_SELECT)
        .eq("user_id", userId)
        .eq("idempotency_key", idempotencyKey)
        .maybeSingle();

      if (error) {
        throw new AppError(500, "ORDER_QUERY_FAILED", "Failed to verify order idempotency.");
      }

      if (!data) return null;
      return mapOrderRow(data as unknown as OrderRow);
    },

    async getCartItemsForCheckout(userId: string): Promise<OrderCartCheckItem[]> {
      const { data, error } = await options.userClient
        .from("cart_items")
        .select(
          `product_id, product_size_id, quantity, product:products!inner(status, price_paise), size:product_sizes!inner(stock_qty, price_delta_paise)`
        )
        .eq("user_id", userId);

      if (error) {
        throw new AppError(500, "CART_QUERY_FAILED", "Failed to load cart for checkout.");
      }

      return ((data ?? []) as unknown as Array<{
        product_id: string;
        product_size_id: string;
        quantity: number;
        product:
          | { status: string; price_paise: number }
          | Array<{ status: string; price_paise: number }>;
        size:
          | { stock_qty: number; price_delta_paise: number }
          | Array<{ stock_qty: number; price_delta_paise: number }>;
      }>).map((row) => {
        const product = Array.isArray(row.product) ? row.product[0] : row.product;
        const size = Array.isArray(row.size) ? row.size[0] : row.size;
        return {
          productId: row.product_id,
          productSizeId: row.product_size_id,
          quantity: Number(row.quantity),
          productStatus: product?.status ?? "archived",
          stockQty: Number(size?.stock_qty ?? 0),
          unitPricePaise: Number(product?.price_paise ?? 0) + Number(size?.price_delta_paise ?? 0),
        };
      });
    },

    async placeOrderAtomic(input: PlaceOrderAtomicInput): Promise<string> {
      const { data, error } = await getAdminClient().rpc("place_order_atomic", {
        p_user_id: input.userId,
        p_shipping_name: input.shippingName,
        p_shipping_address: input.shippingAddress,
        p_idempotency_key: input.idempotencyKey,
      });

      if (error || typeof data !== "string") {
        throw error
          ? mapCheckoutRpcError(error)
          : new AppError(
              500,
              "CHECKOUT_FAILED",
              "Order placement failed. Your cart was not modified."
            );
      }

      return data;
    },

    async findUserOrders(
      userId: string,
      page: number,
      limit: number
    ): Promise<{ items: OrderDTO[]; total: number }> {
      const offset = (page - 1) * limit;

      const { data, error, count } = await options.userClient
        .from("orders")
        .select(ORDER_SELECT, { count: "exact" })
        .eq("user_id", userId)
        .order("placed_at", { ascending: false })
        .order("id", { ascending: false })
        .range(offset, offset + limit - 1);

      if (error) {
        throw new AppError(500, "ORDER_QUERY_FAILED", "Failed to retrieve order history.");
      }

      const rows = (data ?? []) as unknown as OrderRow[];
      return {
        items: rows.map(mapOrderRow),
        total: count ?? rows.length,
      };
    },

    async findOrderById(userId: string, orderId: string): Promise<OrderDTO | null> {
      const { data, error } = await options.userClient
        .from("orders")
        .select(ORDER_SELECT)
        .eq("user_id", userId)
        .eq("id", orderId)
        .maybeSingle();

      if (error) {
        throw new AppError(500, "ORDER_QUERY_FAILED", "Failed to load order details.");
      }

      if (!data) return null;
      return mapOrderRow(data as unknown as OrderRow);
    },
  };
}
