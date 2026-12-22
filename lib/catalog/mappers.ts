import type {
  FitType,
  Gender,
  Occasion,
  ProductCategory,
  ProductDTO,
  ProductSizeDTO,
  SizeType,
} from "@/types/domain";

export interface ProductSizeRow {
  id: string;
  product_id: string;
  size_label: string;
  size_type: SizeType;
  stock_qty: number;
  price_delta_paise: number;
  chest_cm: number | string | null;
  waist_cm: number | string | null;
  hip_cm: number | string | null;
  recommended_min_height_cm: number | null;
  recommended_max_height_cm: number | null;
  recommended_min_weight_kg: number | string | null;
  recommended_max_weight_kg: number | string | null;
  is_available: boolean;
  sort_order: number;
}

export interface ProductRow {
  id: string;
  slug: string;
  sku_code: string;
  title: string;
  brand: string;
  description: string;
  category: ProductCategory;
  occasion: Occasion;
  gender: Gender;
  fit_type: FitType;
  color_primary: string;
  color_hex: string | null;
  fabric: string | null;
  price_paise: number;
  mrp_paise: number;
  currency: "INR";
  image_url: string;
  gallery_urls: string[];
  style_tags: string[];
  product_sizes?: ProductSizeRow[];
}

function toNullableNumber(value: number | string | null): number | null {
  if (value === null) return null;
  const parsed = typeof value === "number" ? value : Number(value);
  return Number.isFinite(parsed) ? parsed : null;
}

export function mapProductSizeRow(row: ProductSizeRow): ProductSizeDTO {
  return {
    id: row.id,
    productId: row.product_id,
    sizeLabel: row.size_label,
    sizeType: row.size_type,
    stockQty: row.stock_qty,
    priceDeltaPaise: row.price_delta_paise,
    chestCm: toNullableNumber(row.chest_cm),
    waistCm: toNullableNumber(row.waist_cm),
    hipCm: toNullableNumber(row.hip_cm),
    recommendedMinHeightCm: row.recommended_min_height_cm,
    recommendedMaxHeightCm: row.recommended_max_height_cm,
    recommendedMinWeightKg: toNullableNumber(row.recommended_min_weight_kg),
    recommendedMaxWeightKg: toNullableNumber(row.recommended_max_weight_kg),
    isAvailable: row.is_available,
    sortOrder: row.sort_order,
  };
}

export function sortProductSizes(sizes: ProductSizeDTO[]): ProductSizeDTO[] {
  return [...sizes].sort((a, b) => {
    if (a.sortOrder !== b.sortOrder) return a.sortOrder - b.sortOrder;
    return a.sizeLabel.localeCompare(b.sizeLabel);
  });
}

export function mapProductRow(row: ProductRow, sizeRows?: ProductSizeRow[]): ProductDTO {
  const rawSizes = sizeRows ?? row.product_sizes ?? [];
  return {
    id: row.id,
    slug: row.slug,
    skuCode: row.sku_code,
    title: row.title,
    brand: row.brand,
    description: row.description,
    category: row.category,
    occasion: row.occasion,
    gender: row.gender,
    fitType: row.fit_type,
    colorPrimary: row.color_primary,
    colorHex: row.color_hex,
    fabric: row.fabric,
    pricePaise: row.price_paise,
    mrpPaise: row.mrp_paise,
    currency: row.currency,
    imageUrl: row.image_url,
    galleryUrls: row.gallery_urls ?? [],
    styleTags: row.style_tags ?? [],
    sizes: sortProductSizes(rawSizes.map(mapProductSizeRow)),
  };
}
