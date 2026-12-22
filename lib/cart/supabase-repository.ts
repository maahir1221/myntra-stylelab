import type { SupabaseClient } from "@supabase/supabase-js";
import { AppError } from "@/lib/api/responses";
import { mapCartItemRow, type CartItemRow } from "@/lib/cart/mappers";
import type { CartProductSizeLookup, CartRepository } from "@/lib/cart/service";
import type { CartItemDTO } from "@/types/domain";

const CART_SELECT = `
  id,
  user_id,
  product_id,
  product_size_id,
  quantity,
  source_outfit_id,
  product:products (
    id,
    slug,
    title,
    brand,
    image_url,
    price_paise,
    status
  ),
  size:product_sizes (
    id,
    product_id,
    size_label,
    stock_qty,
    price_delta_paise
  )
`;

export function createSupabaseCartRepository(
  userClient: SupabaseClient
): CartRepository {
  return {
    async getCartItems(userId: string): Promise<CartItemDTO[]> {
      const { data, error } = await userClient
        .from("cart_items")
        .select(CART_SELECT)
        .eq("user_id", userId)
        .order("created_at", { ascending: true })
        .order("id", { ascending: true });

      if (error) {
        throw new AppError(500, "CART_QUERY_FAILED", "Failed to load cart items.");
      }

      return ((data ?? []) as unknown as CartItemRow[])
        .map(mapCartItemRow)
        .filter((item): item is CartItemDTO => item !== null);
    },

    async findCartItemById(
      userId: string,
      cartItemId: string
    ): Promise<CartItemDTO | null> {
      const { data, error } = await userClient
        .from("cart_items")
        .select(CART_SELECT)
        .eq("user_id", userId)
        .eq("id", cartItemId)
        .maybeSingle();

      if (error) {
        throw new AppError(500, "CART_QUERY_FAILED", "Failed to load cart item.");
      }

      if (!data) return null;
      return mapCartItemRow(data as unknown as CartItemRow);
    },

    async findCartItemByProductSize(
      userId: string,
      productSizeId: string
    ): Promise<{ id: string; quantity: number } | null> {
      const { data, error } = await userClient
        .from("cart_items")
        .select("id, quantity")
        .eq("user_id", userId)
        .eq("product_size_id", productSizeId)
        .maybeSingle();

      if (error) {
        throw new AppError(500, "CART_QUERY_FAILED", "Failed to check existing cart item.");
      }

      if (!data) return null;
      return {
        id: String(data.id),
        quantity: Number(data.quantity),
      };
    },

    async findProductAndSize(
      productId: string,
      productSizeId: string
    ): Promise<CartProductSizeLookup | null> {
      const { data, error } = await userClient
        .from("product_sizes")
        .select(
          `id, product_id, stock_qty, price_delta_paise, product:products!inner(id, status, price_paise)`
        )
        .eq("id", productSizeId)
        .eq("product_id", productId)
        .maybeSingle();

      if (error) {
        throw new AppError(500, "CART_QUERY_FAILED", "Failed to validate product size.");
      }

      if (!data) return null;

      const rawProduct = (data as unknown as {
        product:
          | { id: string; status: string; price_paise: number }
          | Array<{ id: string; status: string; price_paise: number }>;
      }).product;
      const product = Array.isArray(rawProduct) ? rawProduct[0] : rawProduct;
      if (!product) return null;

      return {
        productId: String(data.product_id),
        productStatus: product.status,
        sizeId: String(data.id),
        stockQty: Number(data.stock_qty),
        pricePaise: Number(product.price_paise),
        priceDeltaPaise: Number(data.price_delta_paise),
      };
    },

    async insertCartItem(input): Promise<CartItemDTO> {
      const { data, error } = await userClient
        .from("cart_items")
        .insert({
          user_id: input.userId,
          product_id: input.productId,
          product_size_id: input.productSizeId,
          quantity: input.quantity,
          source_outfit_id: input.sourceOutfitId,
        })
        .select(CART_SELECT)
        .single();

      if (error || !data) {
        if (error?.code === "23503") {
          throw new AppError(
            400,
            "INVALID_PRODUCT_SIZE",
            "The selected size or referenced outfit is invalid."
          );
        }
        throw new AppError(500, "CART_UPDATE_FAILED", "Failed to add item to cart.");
      }

      const mapped = mapCartItemRow(data as unknown as CartItemRow);
      if (!mapped) {
        throw new AppError(500, "CART_UPDATE_FAILED", "Failed to load added cart item.");
      }
      return mapped;
    },

    async updateCartItemQuantity(
      userId: string,
      cartItemId: string,
      quantity: number
    ): Promise<CartItemDTO | null> {
      const { data, error } = await userClient
        .from("cart_items")
        .update({ quantity })
        .eq("user_id", userId)
        .eq("id", cartItemId)
        .select(CART_SELECT)
        .maybeSingle();

      if (error) {
        throw new AppError(500, "CART_UPDATE_FAILED", "Failed to update cart item quantity.");
      }

      if (!data) return null;
      return mapCartItemRow(data as unknown as CartItemRow);
    },

    async deleteCartItem(userId: string, cartItemId: string): Promise<boolean> {
      const { data, error } = await userClient
        .from("cart_items")
        .delete()
        .eq("user_id", userId)
        .eq("id", cartItemId)
        .select("id")
        .maybeSingle();

      if (error) {
        throw new AppError(500, "CART_DELETE_FAILED", "Failed to remove cart item.");
      }

      return data !== null;
    },
  };
}
