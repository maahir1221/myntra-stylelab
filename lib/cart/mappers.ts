import type { CartItemDTO, CartSummaryDTO } from "@/types/domain";

export interface CartProductRow {
  id: string;
  slug: string;
  title: string;
  brand: string;
  image_url: string;
  price_paise: number;
  status: string;
}

export interface CartSizeRow {
  id: string;
  product_id: string;
  size_label: string;
  stock_qty: number;
  price_delta_paise: number;
}

export interface CartItemRow {
  id: string;
  user_id: string;
  product_id: string;
  product_size_id: string;
  quantity: number;
  source_outfit_id: string | null;
  product: CartProductRow | CartProductRow[] | null;
  size: CartSizeRow | CartSizeRow[] | null;
}

function unwrapSingle<T>(value: T | T[] | null | undefined): T | null {
  if (!value) return null;
  return Array.isArray(value) ? (value[0] ?? null) : value;
}

export function mapCartItemRow(row: CartItemRow): CartItemDTO | null {
  const product = unwrapSingle(row.product);
  const size = unwrapSingle(row.size);
  if (!product || !size) return null;

  const unitPricePaise = Math.max(product.price_paise + size.price_delta_paise, 0);

  return {
    id: row.id,
    productId: row.product_id,
    productSizeId: row.product_size_id,
    sizeLabel: size.size_label,
    quantity: row.quantity,
    unitPricePaise,
    lineTotalPaise: unitPricePaise * row.quantity,
    stockQty: size.stock_qty,
    title: product.title,
    brand: product.brand,
    imageUrl: product.image_url,
    slug: product.slug,
    sourceOutfitId: row.source_outfit_id,
  };
}

export function buildCartSummary(items: CartItemDTO[]): CartSummaryDTO {
  const subtotalPaise = items.reduce((sum, item) => sum + item.lineTotalPaise, 0);
  const itemCount = items.reduce((sum, item) => sum + item.quantity, 0);

  return {
    items,
    subtotalPaise,
    itemCount,
    currency: "INR",
  };
}
