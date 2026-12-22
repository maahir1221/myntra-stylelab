import type { NextRequest } from "next/server";
import { AppError, jsonError, jsonOk } from "@/lib/api/responses";
import { requireAuthenticatedUser } from "@/lib/auth/session";
import { addItemToCart, getCart } from "@/lib/cart/service";
import { createSupabaseCartRepository } from "@/lib/cart/supabase-repository";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export async function GET() {
  try {
    const user = await requireAuthenticatedUser();
    const userClient = await createSupabaseServerClient();
    const repo = createSupabaseCartRepository(userClient);
    const cart = await getCart(user.id, repo);
    return jsonOk(cart);
  } catch (error) {
    return jsonError(error);
  }
}

export async function POST(request: NextRequest) {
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
    const result = await addItemToCart(user.id, body, repo);
    return jsonOk(result, 201);
  } catch (error) {
    return jsonError(error);
  }
}
