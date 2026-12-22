import type { SupabaseClient } from "@supabase/supabase-js";
import { AppError } from "@/lib/api/responses";
import {
  mapOutfitRow,
  mapSharedOutfitJson,
  type OutfitRow,
} from "@/lib/outfits/mappers";
import type {
  CatalogValidationProduct,
  CreateOutfitPersistenceInput,
  OutfitRepository,
  UpdateOutfitPersistenceInput,
} from "@/lib/outfits/service";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import type { OutfitDTO, SharedOutfitDTO } from "@/types/domain";

const OUTFIT_SELECT = `
  id,
  user_id,
  title,
  occasion,
  notes,
  visibility,
  share_token,
  total_price_paise,
  created_at,
  updated_at,
  outfit_items (
    id,
    slot,
    product_size_id,
    product:products (
      id,
      slug,
      title,
      brand,
      category,
      occasion,
      price_paise,
      mrp_paise,
      image_url,
      status
    ),
    size:product_sizes (
      id,
      product_id,
      size_label,
      price_delta_paise,
      stock_qty
    )
  )
`;

function mapRpcError(error: { message?: string; code?: string }): AppError {
  const msg = error.message ?? "";

  if (msg.includes("TOP_AND_BOTTOM_REQUIRED")) {
    return new AppError(400, "TOP_AND_BOTTOM_REQUIRED", "Outfit must include both top and bottom items.");
  }
  if (msg.includes("DUPLICATE_OUTFIT_SLOT")) {
    return new AppError(400, "DUPLICATE_OUTFIT_SLOT", "Only one item per outfit slot is allowed.");
  }
  if (msg.includes("DUPLICATE_OUTFIT_PRODUCT")) {
    return new AppError(400, "DUPLICATE_OUTFIT_PRODUCT", "Duplicate products are not allowed in an outfit.");
  }
  if (msg.includes("PRODUCT_NOT_AVAILABLE")) {
    return new AppError(400, "PRODUCT_NOT_AVAILABLE", "One or more selected products are unavailable.");
  }
  if (msg.includes("OUTFIT_ITEM_COUNT_OUT_OF_RANGE") || msg.includes("INVALID_OUTFIT_ITEMS")) {
    return new AppError(400, "INVALID_OUTFIT_ITEMS", "Outfit items must contain 2 to 4 valid slots.");
  }
  if (error.code === "23503") {
    return new AppError(400, "INVALID_PRODUCT_SIZE", "Selected size does not match the product.");
  }

  return new AppError(500, "OUTFIT_QUERY_FAILED", "Failed to process outfit request.");
}

export function createSupabaseOutfitRepository(options: {
  userClient?: SupabaseClient;
  adminClient?: SupabaseClient;
}): OutfitRepository {
  const getAdminClient = () => options.adminClient ?? createSupabaseAdminClient();
  const getReadClient = () => options.userClient ?? getAdminClient();

  return {
    async findPublishedProductsByIds(ids: string[]): Promise<CatalogValidationProduct[]> {
      if (ids.length === 0) return [];

      const { data, error } = await getAdminClient()
        .from("products")
        .select(
          `id, category, status, price_paise, product_sizes(id, product_id, stock_qty, price_delta_paise)`
        )
        .in("id", ids);

      if (error) {
        throw new AppError(500, "OUTFIT_QUERY_FAILED", "Failed to validate selected products.");
      }

      const rows = (data ?? []) as Array<{
        id: string;
        category: CatalogValidationProduct["category"];
        status: string;
        price_paise: number;
        product_sizes?: Array<{
          id: string;
          product_id: string;
          stock_qty: number;
          price_delta_paise: number;
        }>;
      }>;

      return rows.map((row) => ({
        id: row.id,
        category: row.category,
        status: row.status,
        pricePaise: row.price_paise,
        sizes: (row.product_sizes ?? []).map((s) => ({
          id: s.id,
          productId: s.product_id,
          stockQty: s.stock_qty,
          priceDeltaPaise: s.price_delta_paise,
        })),
      }));
    },

    async createOutfitAtomic(input: CreateOutfitPersistenceInput): Promise<string> {
      const rpcItems = input.items.map((item) => ({
        slot: item.slot,
        product_id: item.productId,
        product_size_id: item.productSizeId,
      }));

      const { data, error } = await getAdminClient().rpc("create_outfit_with_items", {
        p_user_id: input.userId,
        p_title: input.title,
        p_occasion: input.occasion,
        p_notes: input.notes,
        p_visibility: input.visibility,
        p_items: rpcItems,
      });

      if (error || typeof data !== "string") {
        throw error
          ? mapRpcError(error)
          : new AppError(500, "OUTFIT_CREATE_FAILED", "Failed to create outfit.");
      }

      return data;
    },

    async updateOutfitAtomic(input: UpdateOutfitPersistenceInput): Promise<boolean> {
      const rpcItems = input.items
        ? input.items.map((item) => ({
            slot: item.slot,
            product_id: item.productId,
            product_size_id: item.productSizeId,
          }))
        : null;

      const { data, error } = await getAdminClient().rpc("update_outfit_with_items", {
        p_outfit_id: input.outfitId,
        p_user_id: input.userId,
        p_title: input.title ?? null,
        p_set_occasion: input.setOccasion,
        p_occasion: input.occasion,
        p_set_notes: input.setNotes,
        p_notes: input.notes,
        p_visibility: input.visibility ?? null,
        p_items: rpcItems,
      });

      if (error) {
        throw mapRpcError(error);
      }

      return data === true;
    },

    async findUserOutfits(
      userId: string,
      page: number,
      limit: number,
      shareBaseUrl?: string | null
    ): Promise<{ items: OutfitDTO[]; total: number }> {
      const offset = (page - 1) * limit;

      const { data, error, count } = await getReadClient()
        .from("outfits")
        .select(OUTFIT_SELECT, { count: "exact" })
        .eq("user_id", userId)
        .order("created_at", { ascending: false })
        .order("id", { ascending: false })
        .range(offset, offset + limit - 1);

      if (error) {
        throw new AppError(500, "OUTFIT_QUERY_FAILED", "Failed to retrieve saved outfits.");
      }

      const rows = (data ?? []) as unknown as OutfitRow[];
      return {
        items: rows.map((row) => mapOutfitRow(row, shareBaseUrl)),
        total: count ?? rows.length,
      };
    },

    async findOutfitById(
      outfitId: string,
      requesterUserId: string,
      shareBaseUrl?: string | null
    ): Promise<OutfitDTO | null> {
      const { data, error } = await getReadClient()
        .from("outfits")
        .select(OUTFIT_SELECT)
        .eq("id", outfitId)
        .eq("user_id", requesterUserId)
        .maybeSingle();

      if (error) {
        throw new AppError(500, "OUTFIT_QUERY_FAILED", "Failed to retrieve outfit.");
      }

      if (!data) return null;
      return mapOutfitRow(data as unknown as OutfitRow, shareBaseUrl);
    },

    async findSharedOutfitByToken(token: string): Promise<SharedOutfitDTO | null> {
      const { data, error } = await getAdminClient().rpc("get_outfit_by_share_token", {
        p_share_token: token,
      });

      if (error) {
        throw new AppError(500, "OUTFIT_QUERY_FAILED", "Failed to retrieve shared outfit.");
      }

      if (!data || typeof data !== "object") {
        return null;
      }

      return mapSharedOutfitJson(data as Record<string, unknown>);
    },

    async deleteOutfit(outfitId: string, userId: string): Promise<boolean> {
      const { data, error } = await getReadClient()
        .from("outfits")
        .delete()
        .eq("id", outfitId)
        .eq("user_id", userId)
        .select("id")
        .maybeSingle();

      if (error) {
        throw new AppError(500, "OUTFIT_DELETE_FAILED", "Failed to delete outfit.");
      }

      return data !== null;
    },
  };
}
