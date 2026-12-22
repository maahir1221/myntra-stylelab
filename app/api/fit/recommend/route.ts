import type { NextRequest } from "next/server";
import { AppError, jsonError, jsonOk } from "@/lib/api/responses";
import { createSupabaseCatalogRepository } from "@/lib/catalog/supabase-repository";
import { recommendSizeForProduct } from "@/lib/fit/service";

export async function POST(request: NextRequest) {
  try {
    let body: unknown;
    try {
      body = await request.json();
    } catch {
      throw new AppError(400, "INVALID_JSON", "Request body must be valid JSON.");
    }

    const repo = createSupabaseCatalogRepository();
    const recommendation = await recommendSizeForProduct(body, repo);
    return jsonOk(recommendation);
  } catch (error) {
    return jsonError(error);
  }
}
