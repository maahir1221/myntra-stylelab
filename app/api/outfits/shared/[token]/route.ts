import type { NextRequest } from "next/server";
import { jsonError, jsonOk } from "@/lib/api/responses";
import { getSharedOutfit } from "@/lib/outfits/service";
import { createSupabaseOutfitRepository } from "@/lib/outfits/supabase-repository";

export async function GET(
  _request: NextRequest,
  ctx: RouteContext<"/api/outfits/shared/[token]">
) {
  const { token } = await ctx.params;

  try {
    const repo = createSupabaseOutfitRepository({});
    const outfit = await getSharedOutfit(token, repo);
    return jsonOk({ outfit });
  } catch (error) {
    return jsonError(error);
  }
}
