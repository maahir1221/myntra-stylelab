import type { NextRequest } from "next/server";
import { AppError, jsonError, jsonOk } from "@/lib/api/responses";
import { requireAuthenticatedUser } from "@/lib/auth/session";
import {
  listUserFeedback,
  parseFeedbackListParams,
  submitFitFeedback,
} from "@/lib/feedback/service";
import { createSupabaseFeedbackRepository } from "@/lib/feedback/supabase-repository";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export async function GET(request: NextRequest) {
  const rawParams = parseFeedbackListParams(request.nextUrl.searchParams);

  try {
    const user = await requireAuthenticatedUser();
    const userClient = await createSupabaseServerClient();
    const repo = createSupabaseFeedbackRepository(userClient);
    const result = await listUserFeedback(user.id, rawParams, repo);
    return jsonOk(result);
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
    const repo = createSupabaseFeedbackRepository(userClient);
    const feedback = await submitFitFeedback(user.id, body, repo);
    return jsonOk({ feedback }, 201);
  } catch (error) {
    return jsonError(error);
  }
}
