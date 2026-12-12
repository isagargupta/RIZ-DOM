/**
 * Supabase client factories.
 *
 * Browser and user-scoped server clients use the anon key only.
 * The service-role client is server-only and must never be imported
 * from a Client Component or exposed through NEXT_PUBLIC_ variables.
 */

import { createBrowserClient, createServerClient } from "@supabase/ssr";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { assertNoPublicSecrets, loadPublicEnv, loadServerEnv } from "@rizdom/config";

export function createSupabaseBrowserClient(): SupabaseClient {
  assertNoPublicSecrets();
  const publicEnv = loadPublicEnv();
  const url = publicEnv.NEXT_PUBLIC_SUPABASE_URL;
  const anonKey = publicEnv.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !anonKey) {
    throw new Error("Supabase public URL and anon key are not configured.");
  }
  return createBrowserClient(url, anonKey);
}

export function createSupabaseServerClient(cookies: {
  getAll: () => { name: string; value: string }[];
  setAll: (cookies: { name: string; value: string; options?: Record<string, unknown> }[]) => void;
}): SupabaseClient {
  const env = loadServerEnv();
  const url = env.SUPABASE_URL;
  const anonKey = env.SUPABASE_ANON_KEY;
  if (!url || !anonKey) {
    throw new Error("Supabase server URL and anon key are not configured.");
  }
  return createServerClient(url, anonKey, {
    cookies: {
      getAll: () => cookies.getAll(),
      setAll: (items) => cookies.setAll(items),
    },
  });
}

export function createSupabaseServiceClient(): SupabaseClient {
  if (typeof window !== "undefined") {
    throw new Error("The Supabase service-role client cannot run in the browser.");
  }
  const env = loadServerEnv();
  if (!env.SUPABASE_URL || !env.SUPABASE_SERVICE_ROLE_KEY) {
    throw new Error("Supabase service-role credentials are not configured.");
  }
  return createClient(env.SUPABASE_URL, env.SUPABASE_SERVICE_ROLE_KEY, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}
