import type { NextRequest } from "next/server";
import { AppError, jsonError, jsonOk } from "@/lib/api/responses";
import { requireAuthenticatedUser } from "@/lib/auth/session";
import { removeCartItem, updateCartItem } from "@/lib/cart/service";
import { createSupabaseCartRepository } from "@/lib/cart/supabase-repository";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export async function PATCH(
  request: NextRequest,
  ctx: RouteContext<"/api/cart/[id]">
) {
  const { id } = await ctx.params;

  try {
    const user = await requireAuthenticatedUser();

    let body: unknown;
    try {
      body = await request.json();
    } catch {
      throw new AppError(400, "INVALID_JSON", "Request body must be valid JSON.");
    }

    const userClient = await createSupabaseServerClient();
    const repo = createSupabaseCartRepository(userClient);
    const result = await updateCartItem(user.id, id, body, repo);
    return jsonOk(result);
  } catch (error) {
    return jsonError(error);
  }
}

export async function DELETE(
  _request: NextRequest,
  ctx: RouteContext<"/api/cart/[id]">
) {
  const { id } = await ctx.params;

  try {
    const user = await requireAuthenticatedUser();
    const userClient = await createSupabaseServerClient();
    const repo = createSupabaseCartRepository(userClient);
    const result = await removeCartItem(user.id, id, repo);
    return jsonOk(result);
  } catch (error) {
    return jsonError(error);
  }
}
