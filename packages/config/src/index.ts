import { z } from "zod";

const optionalString = z
  .string()
  .optional()
  .transform((value) => (value && value.length > 0 ? value : undefined));

export const serverEnvSchema = z.object({
  NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
  LOG_LEVEL: z.enum(["debug", "info", "warn", "error"]).default("info"),
  DATABASE_URL: optionalString,
  DIRECT_URL: optionalString,
  AUTH_SESSION_SECRET: optionalString,
  AUTH_DEV_SESSIONS: z
    .string()
    .optional()
    .transform((value) => value === "true"),
  SUPABASE_URL: optionalString,
  SUPABASE_ANON_KEY: optionalString,
  SUPABASE_SERVICE_ROLE_KEY: optionalString,
  REDIS_URL: optionalString,
  SENTRY_DSN: optionalString,
  RIZDOM_ALLOW_DEV_SEED: z
    .string()
    .optional()
    .transform((value) => value === "true"),
  /** Preferred PSP. Falls back to MOCK when credentials for the chosen provider are missing. */
  PAYMENT_PROVIDER: z.enum(["mock", "przelewy24", "payu", "stripe"]).optional().default("mock"),
  P24_MERCHANT_ID: optionalString,
  P24_POS_ID: optionalString,
  P24_CRC: optionalString,
  PAYU_POS_ID: optionalString,
  PAYU_CLIENT_SECRET: optionalString,
  STRIPE_SECRET_KEY: optionalString,
  /** Optional SMTP. Without credentials email notifications use MOCK_EMAIL (honest mock send). */
  SMTP_URL: optionalString,
  SMTP_HOST: optionalString,
});

export const publicEnvSchema = z.object({
  NEXT_PUBLIC_SUPABASE_URL: optionalString,
  NEXT_PUBLIC_SUPABASE_ANON_KEY: optionalString,
});

export type ServerEnv = z.infer<typeof serverEnvSchema>;
export type PublicEnv = z.infer<typeof publicEnvSchema>;

const FORBIDDEN_PUBLIC_KEYS = [
  "NEXT_PUBLIC_SUPABASE_SERVICE_ROLE_KEY",
  "NEXT_PUBLIC_SERVICE_ROLE_KEY",
  "NEXT_PUBLIC_AUTH_SESSION_SECRET",
];

export function assertNoPublicSecrets(env: Record<string, string | undefined> = process.env): void {
  for (const key of FORBIDDEN_PUBLIC_KEYS) {
    if (env[key]) {
      throw new Error(`${key} must never be exposed to the browser.`);
    }
  }
  for (const [key, value] of Object.entries(env)) {
    if (!key.startsWith("NEXT_PUBLIC_") || !value) continue;
    if (/service[_-]?role/i.test(key) || /service[_-]?role/i.test(value)) {
      throw new Error(`${key} looks like a service-role secret and cannot be public.`);
    }
  }
}

export function loadServerEnv(
  env: Record<string, string | undefined> = process.env,
): ServerEnv {
  assertNoPublicSecrets(env);
  const parsed = serverEnvSchema.parse(env);
  if (parsed.NODE_ENV === "production") {
    if (!parsed.AUTH_SESSION_SECRET || parsed.AUTH_SESSION_SECRET.length < 32) {
      throw new Error("AUTH_SESSION_SECRET must be at least 32 characters in production.");
    }
  }
  return parsed;
}

export function loadPublicEnv(
  env: Record<string, string | undefined> = process.env,
): PublicEnv {
  assertNoPublicSecrets(env);
  return publicEnvSchema.parse(env);
}

const DEV_FALLBACK_SECRET = "rizdom-development-only-session-secret";

export function getSessionSecret(env: ServerEnv = loadServerEnv()): string {
  if (env.AUTH_SESSION_SECRET && env.AUTH_SESSION_SECRET.length >= 32) {
    return env.AUTH_SESSION_SECRET;
  }
  if (env.NODE_ENV === "production") {
    throw new Error("AUTH_SESSION_SECRET is required in production.");
  }
  return DEV_FALLBACK_SECRET;
}

export function isDevSessionEnabled(env: ServerEnv = loadServerEnv()): boolean {
  return env.NODE_ENV !== "production" && env.AUTH_DEV_SESSIONS;
}

export function isDatabaseConfigured(env: ServerEnv = loadServerEnv()): boolean {
  return Boolean(env.DATABASE_URL);
}

export function isSupabaseConfigured(env: ServerEnv = loadServerEnv()): boolean {
  return Boolean(env.SUPABASE_URL && env.SUPABASE_ANON_KEY);
}

export type ResolvedPaymentProvider = "MOCK" | "PRZELEWY24" | "PAYU" | "STRIPE";

/** Resolve the active payment provider. Missing credentials always force MOCK — never fake success. */
export function resolvePaymentProvider(env: ServerEnv = loadServerEnv()): ResolvedPaymentProvider {
  const preferred = env.PAYMENT_PROVIDER ?? "mock";
  if (preferred === "przelewy24" && env.P24_MERCHANT_ID && env.P24_POS_ID && env.P24_CRC) {
    return "PRZELEWY24";
  }
  if (preferred === "payu" && env.PAYU_POS_ID && env.PAYU_CLIENT_SECRET) {
    return "PAYU";
  }
  if (preferred === "stripe" && env.STRIPE_SECRET_KEY) {
    return "STRIPE";
  }
  return "MOCK";
}
