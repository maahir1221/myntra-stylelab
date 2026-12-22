import type {
  Occasion,
  OutfitDTO,
  OutfitItemDTO,
  OutfitSlot,
  OutfitVisibility,
  ProductCategory,
  SharedOutfitDTO,
} from "@/types/domain";

const SLOT_ORDER: Record<OutfitSlot, number> = {
  top: 0,
  bottom: 1,
  footwear: 2,
  accessory: 3,
};

export interface OutfitItemProductRow {
  id: string;
  slug: string;
  title: string;
  brand: string;
  category: ProductCategory;
  occasion: Occasion;
  price_paise: number;
  mrp_paise: number;
  image_url: string;
  status: string;
}

export interface OutfitItemSizeRow {
  id: string;
  product_id: string;
  size_label: string;
  price_delta_paise: number;
  stock_qty: number;
}

export interface OutfitItemRow {
  id: string;
  slot: OutfitSlot;
  product_size_id: string | null;
  product: OutfitItemProductRow | OutfitItemProductRow[] | null;
  size: OutfitItemSizeRow | OutfitItemSizeRow[] | null;
}

export interface OutfitRow {
  id: string;
  user_id: string;
  title: string;
  occasion: Occasion | null;
  notes: string | null;
  visibility: OutfitVisibility;
  share_token: string | null;
  total_price_paise: number;
  created_at: string;
  updated_at: string;
  outfit_items?: OutfitItemRow[];
}

function unwrapSingle<T>(value: T | T[] | null | undefined): T | null {
  if (!value) return null;
  return Array.isArray(value) ? (value[0] ?? null) : value;
}

export function buildOutfitShareUrl(
  shareToken: string | null,
  baseUrl?: string | null
): string | null {
  if (!shareToken) return null;
  const origin = (baseUrl ?? process.env.NEXT_PUBLIC_APP_URL ?? "").replace(/\/+$/, "");
  if (origin.length === 0) {
    return `/outfits/shared/${shareToken}`;
  }
  return `${origin}/outfits/shared/${shareToken}`;
}

export function computeEffectivePricePaise(
  basePricePaise: number,
  priceDeltaPaise: number
): number {
  return Math.max(basePricePaise + priceDeltaPaise, 0);
}

export function computeOutfitTotalPaise(items: OutfitItemDTO[]): number {
  return items.reduce((sum, item) => sum + item.effectivePricePaise, 0);
}

export function sortOutfitItems(items: OutfitItemDTO[]): OutfitItemDTO[] {
  return [...items].sort((a, b) => SLOT_ORDER[a.slot] - SLOT_ORDER[b.slot]);
}

export function mapOutfitItemRow(row: OutfitItemRow): OutfitItemDTO | null {
  const product = unwrapSingle(row.product);
  if (!product) return null;
  const size = unwrapSingle(row.size);

  return {
    id: row.id,
    slot: row.slot,
    product: {
      id: product.id,
      slug: product.slug,
      title: product.title,
      brand: product.brand,
      category: product.category,
      occasion: product.occasion,
      pricePaise: product.price_paise,
      mrpPaise: product.mrp_paise,
      imageUrl: product.image_url,
    },
    productSizeId: row.product_size_id,
    sizeLabel: size ? size.size_label : null,
    effectivePricePaise: computeEffectivePricePaise(
      product.price_paise,
      size ? size.price_delta_paise : 0
    ),
  };
}

export function mapOutfitRow(row: OutfitRow, shareBaseUrl?: string | null): OutfitDTO {
  const items = sortOutfitItems(
    (row.outfit_items ?? [])
      .map(mapOutfitItemRow)
      .filter((item): item is OutfitItemDTO => item !== null)
  );

  // Authoritative sum derived from joined live database product/size prices.
  const computedTotal = computeOutfitTotalPaise(items);

  return {
    id: row.id,
    title: row.title,
    occasion: row.occasion,
    notes: row.notes,
    visibility: row.visibility,
    shareToken: row.visibility === "private" ? null : row.share_token,
    shareUrl:
      row.visibility === "private"
        ? null
        : buildOutfitShareUrl(row.share_token, shareBaseUrl),
    totalPricePaise: items.length > 0 ? computedTotal : row.total_price_paise,
    items,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

export function mapSharedOutfitJson(payload: Record<string, unknown>): SharedOutfitDTO {
  const rawItems = Array.isArray(payload.items) ? (payload.items as OutfitItemDTO[]) : [];
  const items = sortOutfitItems(rawItems);
  const visibility =
    payload.visibility === "public" ? "public" : "unlisted";

  return {
    id: String(payload.id),
    title: String(payload.title),
    occasion: (payload.occasion as Occasion | null) ?? null,
    notes: (payload.notes as string | null) ?? null,
    visibility,
    totalPricePaise:
      items.length > 0
        ? computeOutfitTotalPaise(items)
        : Number(payload.totalPricePaise ?? 0),
    items,
    createdAt: String(payload.createdAt),
    updatedAt: String(payload.updatedAt),
  };
}
