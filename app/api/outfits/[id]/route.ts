import type { NextRequest } from "next/server";
import { AppError, jsonError, jsonOk } from "@/lib/api/responses";
import { requireAuthenticatedUser } from "@/lib/auth/session";
import {
  deleteOutfit,
  getOutfitById,
  updateOutfit,
} from "@/lib/outfits/service";
import { createSupabaseOutfitRepository } from "@/lib/outfits/supabase-repository";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export async function GET(
  request: NextRequest,
  ctx: RouteContext<"/api/outfits/[id]">
) {
  const { id } = await ctx.params;
  const origin = process.env.NEXT_PUBLIC_APP_URL || request.nextUrl.origin;

  try {
    const user = await requireAuthenticatedUser();
    const userClient = await createSupabaseServerClient();
    const repo = createSupabaseOutfitRepository({ userClient });
    const outfit = await getOutfitById(user.id, id, repo, origin);
    return jsonOk({ outfit });
  } catch (error) {
    return jsonError(error);
  }
}

export async function PATCH(
  request: NextRequest,
  ctx: RouteContext<"/api/outfits/[id]">
) {
  const { id } = await ctx.params;
  const origin = process.env.NEXT_PUBLIC_APP_URL || request.nextUrl.origin;

  try {
    const user = await requireAuthenticatedUser();

    let body: unknown;
    try {
      body = await request.json();
    } catch {
      throw new AppError(400, "INVALID_JSON", "Request body must be valid JSON.");
    }

    const userClient = await createSupabaseServerClient();
    const repo = createSupabaseOutfitRepository({ userClient });
    const outfit = await updateOutfit(user.id, id, body, repo, origin);
    return jsonOk({ outfit });
  } catch (error) {
    return jsonError(error);
  }
}

export async function DELETE(
  _request: NextRequest,
  ctx: RouteContext<"/api/outfits/[id]">
) {
  const { id } = await ctx.params;

  try {
    const user = await requireAuthenticatedUser();
    const userClient = await createSupabaseServerClient();
    const repo = createSupabaseOutfitRepository({ userClient });
    const result = await deleteOutfit(user.id, id, repo);
    return jsonOk(result);
  } catch (error) {
    return jsonError(error);
  }
}
