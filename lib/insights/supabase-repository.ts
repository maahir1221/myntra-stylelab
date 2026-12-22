import type { SupabaseClient } from "@supabase/supabase-js";
import { AppError } from "@/lib/api/responses";
import type {
  InsightsDataset,
  InsightsFeedbackRecord,
  InsightsOrderRecord,
  InsightsOutfitRecord,
  InsightsProductRecord,
} from "@/lib/insights/mappers";
import type { InsightsRepository } from "@/lib/insights/service";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import type {
  FitRating,
  Occasion,
  OrderStatus,
  OutfitVisibility,
  ProductCategory,
  ReturnReason,
} from "@/types/domain";

/**
 * Server-only privileged repository for admin-gated GET /api/insights.
 * Explicitly selects ONLY non-PII columns:
 * never selects user_id, email, shipping_name, shipping_address, comment, or fit_profiles.
 */
export function createSupabaseInsightsRepository(
  adminClient?: SupabaseClient
): InsightsRepository {
  const getClient = () => adminClient ?? createSupabaseAdminClient();

  return {
    async loadDataset(range: {
      fromIso: string;
      toIso: string;
    }): Promise<InsightsDataset> {
      const client = getClient();

      const [productsRes, outfitsRes, cartRes, ordersRes, feedbackRes] =
        await Promise.all([
          client
            .from("products")
            .select("id, title, brand, category, occasion, image_url")
            .eq("status", "published"),
          client
            .from("outfits")
            .select(
              `id, title, occasion, visibility, total_price_paise, created_at,
               outfit_items (
                 product:products (id, title, category, image_url)
               )`
            )
            .gte("created_at", range.fromIso)
            .lte("created_at", range.toIso),
          client
            .from("cart_items")
            .select("source_outfit_id")
            .not("source_outfit_id", "is", null),
          client
            .from("orders")
            .select(
              `id, status, total_paise, placed_at,
               order_items (product_id, quantity, line_total_paise)`
            )
            .gte("placed_at", range.fromIso)
            .lte("placed_at", range.toIso),
          client
            .from("fit_feedback")
            .select(
              "product_id, fit_rating, is_return_requested, return_reason, created_at"
            )
            .gte("created_at", range.fromIso)
            .lte("created_at", range.toIso),
        ]);

      if (
        productsRes.error ||
        outfitsRes.error ||
        cartRes.error ||
        ordersRes.error ||
        feedbackRes.error
      ) {
        throw new AppError(
          500,
          "INSIGHTS_QUERY_FAILED",
          "Failed to load store insights analytics."
        );
      }

      const cartAdditionsByOutfit = new Map<string, number>();
      for (const row of (cartRes.data ?? []) as Array<{
        source_outfit_id: string | null;
      }>) {
        if (!row.source_outfit_id) continue;
        cartAdditionsByOutfit.set(
          row.source_outfit_id,
          (cartAdditionsByOutfit.get(row.source_outfit_id) ?? 0) + 1
        );
      }

      const products: InsightsProductRecord[] = (
        (productsRes.data ?? []) as Array<{
          id: string;
          title: string;
          brand: string;
          category: ProductCategory;
          occasion: Occasion;
          image_url: string;
        }>
      ).map((p) => ({
        id: p.id,
        title: p.title,
        brand: p.brand,
        category: p.category,
        occasion: p.occasion,
        imageUrl: p.image_url,
      }));

      const outfits: InsightsOutfitRecord[] = (
        (outfitsRes.data ?? []) as unknown as Array<{
          id: string;
          title: string;
          occasion: Occasion | null;
          visibility: OutfitVisibility;
          total_price_paise: number;
          created_at: string;
          outfit_items?: Array<{
            product:
              | {
                  id: string;
                  title: string;
                  category: ProductCategory;
                  image_url: string;
                }
              | Array<{
                  id: string;
                  title: string;
                  category: ProductCategory;
                  image_url: string;
                }>
              | null;
          }>;
        }>
      ).map((o) => ({
        id: o.id,
        title: o.title,
        occasion: o.occasion,
        visibility: o.visibility,
        totalPricePaise: Number(o.total_price_paise),
        createdAt: o.created_at,
        cartAdditions: cartAdditionsByOutfit.get(o.id) ?? 0,
        products: (o.outfit_items ?? [])
          .map((item) => {
            const prod = Array.isArray(item.product)
              ? item.product[0]
              : item.product;
            if (!prod) return null;
            return {
              productId: prod.id,
              title: prod.title,
              category: prod.category,
              imageUrl: prod.image_url,
            };
          })
          .filter(
            (
              p
            ): p is {
              productId: string;
              title: string;
              category: ProductCategory;
              imageUrl: string;
            } => p !== null
          ),
      }));

      const orders: InsightsOrderRecord[] = (
        (ordersRes.data ?? []) as unknown as Array<{
          id: string;
          status: OrderStatus;
          total_paise: number;
          placed_at: string;
          order_items?: Array<{
            product_id: string;
            quantity: number;
            line_total_paise: number;
          }>;
        }>
      ).map((o) => ({
        id: o.id,
        status: o.status,
        totalPaise: Number(o.total_paise),
        placedAt: o.placed_at,
        items: (o.order_items ?? []).map((item) => ({
          productId: item.product_id,
          quantity: Number(item.quantity),
          lineTotalPaise: Number(item.line_total_paise),
        })),
      }));

      const feedback: InsightsFeedbackRecord[] = (
        (feedbackRes.data ?? []) as Array<{
          product_id: string;
          fit_rating: FitRating;
          is_return_requested: boolean;
          return_reason: ReturnReason;
          created_at: string;
        }>
      ).map((f) => ({
        productId: f.product_id,
        fitRating: f.fit_rating,
        isReturnRequested: Boolean(f.is_return_requested),
        returnReason: f.return_reason,
        createdAt: f.created_at,
      }));

      return { products, outfits, orders, feedback };
    },
  };
}
