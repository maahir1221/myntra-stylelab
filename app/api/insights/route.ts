import type { NextRequest } from "next/server";
import { jsonError, jsonOk } from "@/lib/api/responses";
import { requireAdminUser } from "@/lib/auth/session";
import {
  getStoreInsights,
  parseInsightsSearchParams,
} from "@/lib/insights/service";
import { createSupabaseInsightsRepository } from "@/lib/insights/supabase-repository";

export async function GET(request: NextRequest) {
  const rawParams = parseInsightsSearchParams(request.nextUrl.searchParams);

  try {
    await requireAdminUser();
    const repo = createSupabaseInsightsRepository();
    const insights = await getStoreInsights(rawParams, repo);
    return jsonOk(insights);
  } catch (error) {
    return jsonError(error);
  }
}
