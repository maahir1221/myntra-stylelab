import type { NextRequest } from "next/server";
import { jsonError, jsonOk } from "@/lib/api/responses";
import { getProductByIdOrSlug } from "@/lib/catalog/service";
import { createSupabaseCatalogRepository } from "@/lib/catalog/supabase-repository";

export async function GET(
  _request: NextRequest,
  ctx: RouteContext<"/api/products/[id]">
) {
  try {
    const { id } = await ctx.params;
    const repo = createSupabaseCatalogRepository();
    const product = await getProductByIdOrSlug(id, repo);
    return jsonOk({ product });
  } catch (error) {
    return jsonError(error);
  }
}
