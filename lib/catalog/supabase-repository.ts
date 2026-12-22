import type { SupabaseClient } from "@supabase/supabase-js";
import { AppError } from "@/lib/api/responses";
import {
  mapProductRow,
  type ProductRow,
  type ProductSizeRow,
} from "@/lib/catalog/mappers";
import type {
  CatalogRepository,
  NormalizedProductQuery,
} from "@/lib/catalog/service";
import { createSupabaseCatalogClient } from "@/lib/supabase/catalog-client";
import type { ProductDTO } from "@/types/domain";

const PRODUCT_COLUMNS = [
  "id",
  "slug",
  "sku_code",
  "title",
  "brand",
  "description",
  "category",
  "occasion",
  "gender",
  "fit_type",
  "color_primary",
  "color_hex",
  "fabric",
  "price_paise",
  "mrp_paise",
  "currency",
  "image_url",
  "gallery_urls",
  "style_tags",
].join(", ");

const PRODUCT_SIZE_COLUMNS = [
  "id",
  "product_id",
  "size_label",
  "size_type",
  "stock_qty",
  "price_delta_paise",
  "chest_cm",
  "waist_cm",
  "hip_cm",
  "recommended_min_height_cm",
  "recommended_max_height_cm",
  "recommended_min_weight_kg",
  "recommended_max_weight_kg",
  "is_available",
  "sort_order",
].join(", ");

export function createSupabaseCatalogRepository(
  client: SupabaseClient = createSupabaseCatalogClient()
): CatalogRepository {
  async function loadSizesByProductIds(
    productIds: string[]
  ): Promise<Map<string, ProductSizeRow[]>> {
    const grouped = new Map<string, ProductSizeRow[]>();
    if (productIds.length === 0) return grouped;

    const { data, error } = await client
      .from("product_sizes")
      .select(PRODUCT_SIZE_COLUMNS)
      .in("product_id", productIds)
      .order("sort_order", { ascending: true })
      .order("size_label", { ascending: true });

    if (error) {
      throw new AppError(
        500,
        "CATALOG_QUERY_FAILED",
        "Failed to load product size availability."
      );
    }

    const rows = (data ?? []) as unknown as ProductSizeRow[];
    for (const row of rows) {
      const bucket = grouped.get(row.product_id);
      if (bucket) {
        bucket.push(row);
      } else {
        grouped.set(row.product_id, [row]);
      }
    }
    return grouped;
  }

  return {
    async listPublishedProducts(
      params: NormalizedProductQuery
    ): Promise<{ items: ProductDTO[]; total: number }> {
      const selectClause = params.size
        ? `${PRODUCT_COLUMNS}, product_sizes!inner(id)`
        : PRODUCT_COLUMNS;

      let query = client
        .from("products")
        .select(selectClause, { count: "exact" })
        .eq("status", "published");

      if (params.category) {
        query = query.eq("category", params.category);
      }
      if (params.occasion) {
        query = query.eq("occasion", params.occasion);
      }
      if (params.gender) {
        query = query.eq("gender", params.gender);
      }
      if (params.minPricePaise !== undefined) {
        query = query.gte("price_paise", params.minPricePaise);
      }
      if (params.maxPricePaise !== undefined) {
        query = query.lte("price_paise", params.maxPricePaise);
      }
      if (params.size) {
        query = query
          .eq("product_sizes.size_label", params.size)
          .gt("product_sizes.stock_qty", 0);
      }
      if (params.q) {
        query = query.textSearch("search_vector", params.q, {
          type: "websearch",
          config: "english",
        });
      }

      // Deterministic tie-breaker on id keeps pagination stable across equal values.
      if (params.sort === "price_asc") {
        query = query
          .order("price_paise", { ascending: true })
          .order("id", { ascending: true });
      } else if (params.sort === "price_desc") {
        query = query
          .order("price_paise", { ascending: false })
          .order("id", { ascending: true });
      } else {
        query = query
          .order("created_at", { ascending: false })
          .order("id", { ascending: false });
      }

      const offset = (params.page - 1) * params.limit;
      const { data, error, count } = await query.range(
        offset,
        offset + params.limit - 1
      );

      if (error) {
        throw new AppError(
          500,
          "CATALOG_QUERY_FAILED",
          "Failed to query product catalogue."
        );
      }

      const rows = (data ?? []) as unknown as ProductRow[];
      const sizesByProductId = await loadSizesByProductIds(rows.map((r) => r.id));

      return {
        items: rows.map((row) => mapProductRow(row, sizesByProductId.get(row.id) ?? [])),
        total: count ?? rows.length,
      };
    },

    async findPublishedProductById(id: string): Promise<ProductDTO | null> {
      const { data, error } = await client
        .from("products")
        .select(`${PRODUCT_COLUMNS}, product_sizes(${PRODUCT_SIZE_COLUMNS})`)
        .eq("status", "published")
        .eq("id", id)
        .maybeSingle();

      if (error) {
        throw new AppError(
          500,
          "CATALOG_QUERY_FAILED",
          "Failed to load product details."
        );
      }

      if (!data) return null;
      return mapProductRow(data as unknown as ProductRow);
    },

    async findPublishedProductBySlug(slug: string): Promise<ProductDTO | null> {
      const { data, error } = await client
        .from("products")
        .select(`${PRODUCT_COLUMNS}, product_sizes(${PRODUCT_SIZE_COLUMNS})`)
        .eq("status", "published")
        .eq("slug", slug)
        .maybeSingle();

      if (error) {
        throw new AppError(
          500,
          "CATALOG_QUERY_FAILED",
          "Failed to load product details."
        );
      }

      if (!data) return null;
      return mapProductRow(data as unknown as ProductRow);
    },
  };
}
