import { z } from "zod";
import { AppError } from "@/lib/api/responses";
import { computeEffectivePricePaise } from "@/lib/outfits/mappers";
import {
  createOutfitSchema,
  shareTokenSchema,
  updateOutfitSchema,
} from "@/lib/validators/shared";
import type {
  OutfitDTO,
  OutfitSlot,
  OutfitVisibility,
  PaginatedResponse,
  ProductCategory,
  SharedOutfitDTO,
} from "@/types/domain";

const uuidParamSchema = z.uuid();

const listOutfitsQuerySchema = z.object({
  page: z.coerce.number().int().min(1).max(500).default(1),
  limit: z.coerce.number().int().min(1).max(50).default(12),
});

export interface CatalogValidationProduct {
  id: string;
  category: ProductCategory;
  status: string;
  pricePaise: number;
  sizes: Array<{
    id: string;
    productId: string;
    stockQty: number;
    priceDeltaPaise: number;
  }>;
}

export interface NormalizedOutfitItemInput {
  slot: OutfitSlot;
  productId: string;
  productSizeId: string | null;
}

export interface CreateOutfitPersistenceInput {
  userId: string;
  title: string;
  occasion: string | null;
  notes: string | null;
  visibility: OutfitVisibility;
  items: NormalizedOutfitItemInput[];
}

export interface UpdateOutfitPersistenceInput {
  outfitId: string;
  userId: string;
  title?: string;
  setOccasion: boolean;
  occasion: string | null;
  setNotes: boolean;
  notes: string | null;
  visibility?: OutfitVisibility;
  items?: NormalizedOutfitItemInput[];
}

export interface OutfitRepository {
  findPublishedProductsByIds(ids: string[]): Promise<CatalogValidationProduct[]>;
  createOutfitAtomic(input: CreateOutfitPersistenceInput): Promise<string>;
  updateOutfitAtomic(input: UpdateOutfitPersistenceInput): Promise<boolean>;
  findUserOutfits(
    userId: string,
    page: number,
    limit: number,
    shareBaseUrl?: string | null
  ): Promise<{ items: OutfitDTO[]; total: number }>;
  findOutfitById(
    outfitId: string,
    requesterUserId: string,
    shareBaseUrl?: string | null
  ): Promise<OutfitDTO | null>;
  findSharedOutfitByToken(token: string): Promise<SharedOutfitDTO | null>;
  deleteOutfit(outfitId: string, userId: string): Promise<boolean>;
}

/**
 * Validates that every selected product exists, is published, matches its slot category,
 * and (when a specific size is provided) references an in-stock size belonging to that product.
 * Also returns the authoritative server-calculated total price in integer paise.
 */
export async function validateOutfitComposition(
  items: NormalizedOutfitItemInput[],
  repo: OutfitRepository
): Promise<number> {
  const productIds = items.map((item) => item.productId);
  const products = await repo.findPublishedProductsByIds(productIds);
  const productMap = new Map(products.map((p) => [p.id, p]));

  let totalPricePaise = 0;

  for (const item of items) {
    const product = productMap.get(item.productId);
    if (!product || product.status !== "published") {
      throw new AppError(
        400,
        "PRODUCT_NOT_AVAILABLE",
        `Product '${item.productId}' does not exist or is not published.`
      );
    }

    if (product.category !== item.slot) {
      throw new AppError(
        400,
        "SLOT_CATEGORY_MISMATCH",
        `Product '${item.productId}' belongs to category '${product.category}', not slot '${item.slot}'.`
      );
    }

    let priceDeltaPaise = 0;
    if (item.productSizeId) {
      const size = product.sizes.find(
        (s) => s.id === item.productSizeId && s.productId === product.id
      );
      if (!size) {
        throw new AppError(
          400,
          "INVALID_PRODUCT_SIZE",
          `Size '${item.productSizeId}' does not belong to product '${item.productId}'.`
        );
      }
      if (size.stockQty <= 0) {
        throw new AppError(
          409,
          "SIZE_OUT_OF_STOCK",
          `Selected size '${item.productSizeId}' for product '${item.productId}' is out of stock.`
        );
      }
      priceDeltaPaise = size.priceDeltaPaise;
    } else if (!product.sizes.some((s) => s.stockQty > 0)) {
      throw new AppError(
        409,
        "PRODUCT_OUT_OF_STOCK",
        `Product '${item.productId}' has no sizes currently in stock.`
      );
    }

    totalPricePaise += computeEffectivePricePaise(product.pricePaise, priceDeltaPaise);
  }

  return totalPricePaise;
}

function normalizeItems(
  items: Array<{ slot: OutfitSlot; productId: string; productSizeId?: string | null }>
): NormalizedOutfitItemInput[] {
  return items.map((item) => ({
    slot: item.slot,
    productId: item.productId,
    productSizeId: item.productSizeId ?? null,
  }));
}

export function parseOutfitListParams(
  searchParams: URLSearchParams
): Record<string, string> {
  const raw: Record<string, string> = {};
  const page = searchParams.get("page");
  const limit = searchParams.get("limit");
  if (page && page.trim().length > 0) raw.page = page.trim();
  if (limit && limit.trim().length > 0) raw.limit = limit.trim();
  return raw;
}

function validateOutfitId(rawId: string): string {
  const parsed = uuidParamSchema.safeParse(rawId.trim());
  if (!parsed.success) {
    throw new AppError(400, "INVALID_OUTFIT_ID", "Outfit ID must be a valid UUID.");
  }
  return parsed.data;
}

export async function createOutfit(
  userId: string,
  rawBody: unknown,
  repo: OutfitRepository,
  shareBaseUrl?: string | null
): Promise<OutfitDTO> {
  const parsed = createOutfitSchema.parse(rawBody);
  const items = normalizeItems(parsed.items);

  // Validates published status, slot/category match, size ownership & stock availability.
  // Any client-supplied price fields are stripped by Zod and ignored.
  await validateOutfitComposition(items, repo);

  const outfitId = await repo.createOutfitAtomic({
    userId,
    title: parsed.title,
    occasion: parsed.occasion ?? null,
    notes: parsed.notes ?? null,
    visibility: parsed.visibility,
    items,
  });

  const saved = await repo.findOutfitById(outfitId, userId, shareBaseUrl);
  if (!saved) {
    throw new AppError(500, "OUTFIT_LOAD_FAILED", "Outfit was saved but could not be reloaded.");
  }

  return saved;
}

export async function listUserOutfits(
  userId: string,
  rawParams: Record<string, string | number | undefined>,
  repo: OutfitRepository,
  shareBaseUrl?: string | null
): Promise<PaginatedResponse<OutfitDTO>> {
  const parsed = listOutfitsQuerySchema.parse(rawParams);
  const { items, total } = await repo.findUserOutfits(
    userId,
    parsed.page,
    parsed.limit,
    shareBaseUrl
  );

  return {
    items,
    page: parsed.page,
    limit: parsed.limit,
    total,
  };
}

export async function getOutfitById(
  userId: string,
  rawId: string,
  repo: OutfitRepository,
  shareBaseUrl?: string | null
): Promise<OutfitDTO> {
  const outfitId = validateOutfitId(rawId);
  const outfit = await repo.findOutfitById(outfitId, userId, shareBaseUrl);

  if (!outfit) {
    throw new AppError(404, "OUTFIT_NOT_FOUND", "Outfit not found.");
  }

  return outfit;
}

export async function updateOutfit(
  userId: string,
  rawId: string,
  rawBody: unknown,
  repo: OutfitRepository,
  shareBaseUrl?: string | null
): Promise<OutfitDTO> {
  const outfitId = validateOutfitId(rawId);
  const parsed = updateOutfitSchema.parse(rawBody);

  let normalizedItems: NormalizedOutfitItemInput[] | undefined;
  if (parsed.items !== undefined) {
    normalizedItems = normalizeItems(parsed.items);
    await validateOutfitComposition(normalizedItems, repo);
  }

  const updated = await repo.updateOutfitAtomic({
    outfitId,
    userId,
    title: parsed.title,
    setOccasion: parsed.occasion !== undefined,
    occasion: parsed.occasion ?? null,
    setNotes: parsed.notes !== undefined,
    notes: parsed.notes ?? null,
    visibility: parsed.visibility,
    items: normalizedItems,
  });

  if (!updated) {
    throw new AppError(404, "OUTFIT_NOT_FOUND", "Outfit not found.");
  }

  const saved = await repo.findOutfitById(outfitId, userId, shareBaseUrl);
  if (!saved) {
    throw new AppError(500, "OUTFIT_LOAD_FAILED", "Outfit was updated but could not be reloaded.");
  }

  return saved;
}

export async function deleteOutfit(
  userId: string,
  rawId: string,
  repo: OutfitRepository
): Promise<{ deleted: true; id: string }> {
  const outfitId = validateOutfitId(rawId);
  const deleted = await repo.deleteOutfit(outfitId, userId);

  if (!deleted) {
    throw new AppError(404, "OUTFIT_NOT_FOUND", "Outfit not found.");
  }

  return { deleted: true, id: outfitId };
}

export async function getSharedOutfit(
  rawToken: string,
  repo: OutfitRepository
): Promise<SharedOutfitDTO> {
  const parsed = shareTokenSchema.safeParse(rawToken);
  if (!parsed.success) {
    throw new AppError(
      400,
      "INVALID_SHARE_TOKEN",
      "Invalid outfit share token format."
    );
  }

  const outfit = await repo.findSharedOutfitByToken(parsed.data);
  if (!outfit) {
    throw new AppError(
      404,
      "OUTFIT_NOT_FOUND",
      "Shared outfit not found or is no longer shared."
    );
  }

  return outfit;
}
