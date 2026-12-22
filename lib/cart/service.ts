import { z } from "zod";
import { AppError } from "@/lib/api/responses";
import { buildCartSummary } from "@/lib/cart/mappers";
import { addToCartSchema, updateCartItemSchema } from "@/lib/validators/shared";
import type { CartItemDTO, CartSummaryDTO } from "@/types/domain";

export const MAX_CART_ITEM_QUANTITY = 10 as const;

const uuidParamSchema = z.uuid();

export interface CartProductSizeLookup {
  productId: string;
  productStatus: string;
  sizeId: string;
  stockQty: number;
  pricePaise: number;
  priceDeltaPaise: number;
}

export interface CartRepository {
  getCartItems(userId: string): Promise<CartItemDTO[]>;
  findCartItemById(userId: string, cartItemId: string): Promise<CartItemDTO | null>;
  findCartItemByProductSize(
    userId: string,
    productSizeId: string
  ): Promise<{ id: string; quantity: number } | null>;
  findProductAndSize(
    productId: string,
    productSizeId: string
  ): Promise<CartProductSizeLookup | null>;
  insertCartItem(input: {
    userId: string;
    productId: string;
    productSizeId: string;
    quantity: number;
    sourceOutfitId: string | null;
  }): Promise<CartItemDTO>;
  updateCartItemQuantity(
    userId: string,
    cartItemId: string,
    quantity: number
  ): Promise<CartItemDTO | null>;
  deleteCartItem(userId: string, cartItemId: string): Promise<boolean>;
}

function validateCartItemId(rawId: string): string {
  const parsed = uuidParamSchema.safeParse(rawId.trim());
  if (!parsed.success) {
    throw new AppError(400, "INVALID_CART_ITEM_ID", "Cart item ID must be a valid UUID.");
  }
  return parsed.data;
}

export async function getCart(
  userId: string,
  repo: CartRepository
): Promise<CartSummaryDTO> {
  const items = await repo.getCartItems(userId);
  return buildCartSummary(items);
}

/**
 * Adds a product + size to the caller's cart, merging duplicate `(user_id, product_size_id)`
 * entries by summing quantities while enforcing stock and max-quantity limits.
 */
export async function addItemToCart(
  userId: string,
  rawBody: unknown,
  repo: CartRepository
): Promise<{ item: CartItemDTO; cart: CartSummaryDTO }> {
  const parsed = addToCartSchema.parse(rawBody);

  const productSize = await repo.findProductAndSize(
    parsed.productId,
    parsed.productSizeId
  );

  if (!productSize) {
    throw new AppError(
      400,
      "INVALID_PRODUCT_SIZE",
      "The selected size does not exist for this product."
    );
  }

  if (productSize.productStatus !== "published") {
    throw new AppError(
      400,
      "PRODUCT_NOT_AVAILABLE",
      "This product is not currently available for purchase."
    );
  }

  const existing = await repo.findCartItemByProductSize(userId, parsed.productSizeId);
  const nextQuantity = existing ? existing.quantity + parsed.quantity : parsed.quantity;

  if (nextQuantity > MAX_CART_ITEM_QUANTITY) {
    throw new AppError(
      400,
      "QUANTITY_LIMIT_EXCEEDED",
      `Maximum quantity per item size is ${MAX_CART_ITEM_QUANTITY}.`
    );
  }

  if (productSize.stockQty < nextQuantity) {
    throw new AppError(
      409,
      "INSUFFICIENT_STOCK",
      productSize.stockQty === 0
        ? "This size is currently out of stock."
        : `Only ${productSize.stockQty} item(s) available in stock for this size.`
    );
  }

  const item = existing
    ? await repo.updateCartItemQuantity(userId, existing.id, nextQuantity)
    : await repo.insertCartItem({
        userId,
        productId: parsed.productId,
        productSizeId: parsed.productSizeId,
        quantity: nextQuantity,
        sourceOutfitId: parsed.sourceOutfitId ?? null,
      });

  if (!item) {
    throw new AppError(500, "CART_UPDATE_FAILED", "Failed to save cart item.");
  }

  const cart = buildCartSummary(await repo.getCartItems(userId));
  return { item, cart };
}

export async function updateCartItem(
  userId: string,
  rawCartItemId: string,
  rawBody: unknown,
  repo: CartRepository
): Promise<{ item: CartItemDTO; cart: CartSummaryDTO }> {
  const cartItemId = validateCartItemId(rawCartItemId);
  const parsed = updateCartItemSchema.parse(rawBody);

  const existing = await repo.findCartItemById(userId, cartItemId);
  if (!existing) {
    throw new AppError(404, "CART_ITEM_NOT_FOUND", "Cart item not found.");
  }

  const productSize = await repo.findProductAndSize(
    existing.productId,
    existing.productSizeId
  );

  if (!productSize || productSize.productStatus !== "published") {
    throw new AppError(
      400,
      "PRODUCT_NOT_AVAILABLE",
      "This product is no longer available for purchase."
    );
  }

  if (productSize.stockQty < parsed.quantity) {
    throw new AppError(
      409,
      "INSUFFICIENT_STOCK",
      productSize.stockQty === 0
        ? "This size is currently out of stock."
        : `Only ${productSize.stockQty} item(s) available in stock for this size.`
    );
  }

  const updated = await repo.updateCartItemQuantity(userId, cartItemId, parsed.quantity);
  if (!updated) {
    throw new AppError(404, "CART_ITEM_NOT_FOUND", "Cart item not found.");
  }

  const cart = buildCartSummary(await repo.getCartItems(userId));
  return { item: updated, cart };
}

export async function removeCartItem(
  userId: string,
  rawCartItemId: string,
  repo: CartRepository
): Promise<{ deleted: true; id: string; cart: CartSummaryDTO }> {
  const cartItemId = validateCartItemId(rawCartItemId);
  const deleted = await repo.deleteCartItem(userId, cartItemId);

  if (!deleted) {
    throw new AppError(404, "CART_ITEM_NOT_FOUND", "Cart item not found.");
  }

  const cart = buildCartSummary(await repo.getCartItems(userId));
  return { deleted: true, id: cartItemId, cart };
}
