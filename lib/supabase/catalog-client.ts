import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { AppError } from "@/lib/api/responses";

/**
 * Stateless public Supabase client for read-only published catalogue queries.
 * Uses only NEXT_PUBLIC_* publishable credentials — never the secret/service key.
 * Does not read cookies, keeping public GET routes free of session overhead.
 */
export function createSupabaseCatalogClient(): SupabaseClient {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const publishableKey = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;

  if (!url || !publishableKey) {
    throw new AppError(
      503,
      "DATABASE_NOT_CONFIGURED",
      "Supabase environment variables are not configured. Set NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY."
    );
  }

  return createClient(url, publishableKey, {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
      detectSessionInUrl: false,
    },
  });
}
