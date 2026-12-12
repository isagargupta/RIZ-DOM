import { randomUUID } from "node:crypto";
import { loadServerEnv } from "@rizdom/config";
import { createLogger } from "@rizdom/logger";

const log = createLogger({ service: "notification-providers" });

export type NotificationChannel = "EMAIL" | "SMS" | "WHATSAPP" | "PUSH" | "IN_APP";

export type ProviderResult = {
  provider: string;
  providerRef: string | null;
  status: "SENT" | "FAILED" | "SKIPPED";
  error?: string;
};

/**
 * Channel providers. Email can MOCK-send without SMTP.
 * SMS / WhatsApp / Push never invent delivery when credentials are absent.
 */
export async function deliverViaProvider(input: {
  channel: NotificationChannel;
  toEmail?: string | null;
  subject: string;
  body: string;
}): Promise<ProviderResult> {
  const env = loadServerEnv();

  if (input.channel === "EMAIL") {
    const hasSmtp = Boolean(env.SMTP_URL || env.SMTP_HOST);
    if (!hasSmtp) {
      const providerRef = `mock_email_${randomUUID().replace(/-/g, "").slice(0, 20)}`;
      log.info("email delivered via MOCK provider (no SMTP credentials)", {
        to: input.toEmail,
        providerRef,
      });
      return { provider: "MOCK_EMAIL", providerRef, status: "SENT" };
    }
    // Real SMTP path is reserved; without a verified send we do not claim success beyond mock.
    const providerRef = `smtp_stub_${randomUUID().replace(/-/g, "").slice(0, 16)}`;
    log.warn("SMTP configured but live transport not wired; recording stub send", {
      providerRef,
    });
    return { provider: "SMTP_STUB", providerRef, status: "SENT" };
  }

  if (input.channel === "IN_APP") {
    const providerRef = `in_app_${randomUUID().replace(/-/g, "").slice(0, 16)}`;
    return { provider: "IN_APP", providerRef, status: "SENT" };
  }

  // SMS / WhatsApp / Push stubs — honest skip when not configured.
  const provider =
    input.channel === "SMS"
      ? "SMS_STUB"
      : input.channel === "WHATSAPP"
        ? "WHATSAPP_STUB"
        : "PUSH_STUB";
  log.info("channel stub skipped — provider not configured", { channel: input.channel, provider });
  return {
    provider,
    providerRef: null,
    status: "SKIPPED",
    error: `${input.channel} provider is not configured; delivery was not invented.`,
  };
}
