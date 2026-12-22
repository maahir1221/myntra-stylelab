import type { NextRequest } from "next/server";
import { jsonError, jsonOk } from "@/lib/api/responses";
import { requireAuthenticatedUser } from "@/lib/auth/session";
import { getOrderById } from "@/lib/orders/service";
import { createSupabaseOrderRepository } from "@/lib/orders/supabase-repository";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export async function GET(
  _request: NextRequest,
  ctx: RouteContext<"/api/orders/[id]">
) {
  const { id } = await ctx.params;

  try {
    const user = await requireAuthenticatedUser();
    const userClient = await createSupabaseServerClient();
    const repo = createSupabaseOrderRepository({ userClient });
    const order = await getOrderById(user.id, id, repo);
    return jsonOk({ order });
  } catch (error) {
    return jsonError(error);
  }
}
