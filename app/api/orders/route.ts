import type { NextRequest } from "next/server";
import { AppError, jsonError, jsonOk } from "@/lib/api/responses";
import { requireAuthenticatedUser } from "@/lib/auth/session";
import {
  listUserOrders,
  parseOrderListParams,
  placeMockOrder,
} from "@/lib/orders/service";
import { createSupabaseOrderRepository } from "@/lib/orders/supabase-repository";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export async function GET(request: NextRequest) {
  const rawParams = parseOrderListParams(request.nextUrl.searchParams);

  try {
    const user = await requireAuthenticatedUser();
    const userClient = await createSupabaseServerClient();
    const repo = createSupabaseOrderRepository({ userClient });
    const result = await listUserOrders(user.id, rawParams, repo);
    return jsonOk(result);
  } catch (error) {
    return jsonError(error);
  }
}

export async function POST(request: NextRequest) {
  const headerIdempotencyKey = request.headers.get("idempotency-key");

  try {
    const user = await requireAuthenticatedUser();

    let body: unknown;
    try {
      body = await request.json();
    } catch {
      throw new AppError(400, "INVALID_JSON", "Request body must be valid JSON.");
    }

    const userClient = await createSupabaseServerClient();
    const repo = createSupabaseOrderRepository({ userClient });
    const { order, replayed } = await placeMockOrder(
      user.id,
      body,
      repo,
      headerIdempotencyKey
    );

    return jsonOk({ order, replayed }, replayed ? 200 : 201);
  } catch (error) {
    return jsonError(error);
  }
}
