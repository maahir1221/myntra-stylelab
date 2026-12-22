import type { User } from "@supabase/supabase-js";
import { AppError } from "@/lib/api/responses";
import { createSupabaseServerClient } from "@/lib/supabase/server";

/**
 * Verifies the caller's Supabase Auth identity via `getUser()` (server-verified JWT).
 * Throws 401 UNAUTHENTICATED if missing or invalid.
 */
export async function requireAuthenticatedUser(): Promise<User> {
  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase.auth.getUser();

  if (error || !data.user) {
    throw new AppError(
      401,
      "UNAUTHENTICATED",
      "Authentication is required to access this resource."
    );
  }

  return data.user;
}

/**
 * Verifies the caller is authenticated AND carries server-controlled `app_metadata.role = "admin"`.
 * Never inspects `user_metadata` (which is user-editable in Supabase Auth).
 */
export async function requireAdminUser(): Promise<User> {
  const user = await requireAuthenticatedUser();
  const role = (user.app_metadata as Record<string, unknown> | undefined)?.role;

  if (role !== "admin") {
    throw new AppError(
      403,
      "FORBIDDEN",
      "Admin privileges are required to access store insights."
    );
  }

  return user;
}
