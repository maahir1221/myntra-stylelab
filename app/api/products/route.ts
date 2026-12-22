import type { NextRequest } from "next/server";
import { jsonError, jsonOk } from "@/lib/api/responses";
import { listProducts, parseProductSearchParams } from "@/lib/catalog/service";
import { createSupabaseCatalogRepository } from "@/lib/catalog/supabase-repository";

export async function GET(request: NextRequest) {
  // Read request.nextUrl.searchParams outside try/catch so Next.js 16 Cache Components
  // can cleanly bail out of prerendering without triggering the error envelope.
  const rawParams = parseProductSearchParams(request.nextUrl.searchParams);

  try {
    const repo = createSupabaseCatalogRepository();
    const result = await listProducts(rawParams, repo);
    return jsonOk(result);
  } catch (error) {
    return jsonError(error);
  }
}
