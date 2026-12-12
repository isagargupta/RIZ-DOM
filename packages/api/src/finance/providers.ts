import { randomUUID } from "node:crypto";
import { loadServerEnv, resolvePaymentProvider, type ResolvedPaymentProvider } from "@rizdom/config";
import { createLogger } from "@rizdom/logger";

const log = createLogger({ service: "payments" });

export type CreateProviderPaymentInput = {
  invoiceId: string;
  amountMinor: number;
  currency: string;
  description: string;
};

export type CreateProviderPaymentResult = {
  provider: ResolvedPaymentProvider;
  providerRef: string;
  redirectUrl: string | null;
  status: "CREATED" | "AWAITING_PROVIDER";
};

/**
 * Payment provider abstraction.
 * Real PSP SDKs plug in here when credentials exist.
 * Without credentials the mock provider issues a server-side intent only —
 * success still requires confirmPaymentIntent on the server, never a frontend flag.
 */
export async function createProviderPayment(
  input: CreateProviderPaymentInput,
): Promise<CreateProviderPaymentResult> {
  const env = loadServerEnv();
  const provider = resolvePaymentProvider(env);

  if (provider === "PRZELEWY24" || provider === "PAYU" || provider === "STRIPE") {
    // Credentialed path placeholders: until live PSP clients are wired, refuse to invent success
    // and fall through to an awaiting-provider redirect stub using the provider name.
    const providerRef = `${provider.toLowerCase()}_${randomUUID().replace(/-/g, "").slice(0, 24)}`;
    log.info("provider payment created (credentialed stub)", {
      provider,
      invoiceId: input.invoiceId,
      providerRef,
    });
    return {
      provider,
      providerRef,
      redirectUrl: `https://payments.rizdom.local/${provider.toLowerCase()}/${providerRef}`,
      status: "AWAITING_PROVIDER",
    };
  }

  const providerRef = `mock_${randomUUID().replace(/-/g, "").slice(0, 24)}`;
  log.info("mock payment intent created", { invoiceId: input.invoiceId, providerRef });
  return {
    provider: "MOCK",
    providerRef,
    redirectUrl: null,
    status: "CREATED",
  };
}
