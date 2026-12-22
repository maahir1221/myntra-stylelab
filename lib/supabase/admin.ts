import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { AppError } from "@/lib/api/responses";

/**
 * Server-only privileged Supabase client using SUPABASE_SECRET_KEY.
 * Use exclusively inside Route Handlers for atomic RPCs, share-token lookups,
 * and admin-gated analytics after verifying caller authorization.
 */
export function createSupabaseAdminClient(): SupabaseClient {
  if (typeof window !== "undefined") {
    throw new Error("createSupabaseAdminClient must never be called in the browser.");
  }

  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const secretKey = process.env.SUPABASE_SECRET_KEY;

  if (!url || !secretKey) {
    throw new AppError(
      503,
      "DATABASE_NOT_CONFIGURED",
      "Server Supabase credentials are not configured. Set NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SECRET_KEY."
    );
  }

  return createClient(url, secretKey, {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
      detectSessionInUrl: false,
    },
  });
}
