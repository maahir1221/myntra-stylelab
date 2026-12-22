import type { NextRequest } from "next/server";
import { AppError, jsonError, jsonOk } from "@/lib/api/responses";
import { requireAuthenticatedUser } from "@/lib/auth/session";
import {
  createOutfit,
  listUserOutfits,
  parseOutfitListParams,
} from "@/lib/outfits/service";
import { createSupabaseOutfitRepository } from "@/lib/outfits/supabase-repository";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export async function GET(request: NextRequest) {
  const rawParams = parseOutfitListParams(request.nextUrl.searchParams);
  const origin = process.env.NEXT_PUBLIC_APP_URL || request.nextUrl.origin;

  try {
    const user = await requireAuthenticatedUser();
    const userClient = await createSupabaseServerClient();
    const repo = createSupabaseOutfitRepository({ userClient });
    const result = await listUserOutfits(user.id, rawParams, repo, origin);
    return jsonOk(result);
  } catch (error) {
    return jsonError(error);
  }
}

export async function POST(request: NextRequest) {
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
    const outfit = await createOutfit(user.id, body, repo, origin);
    return jsonOk({ outfit }, 201);
  } catch (error) {
    return jsonError(error);
  }
}
