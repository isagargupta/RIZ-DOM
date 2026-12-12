import { getSessionSecret, isDevSessionEnabled, loadServerEnv } from "@rizdom/config";
import {
  SESSION_COOKIE,
  canAccessSurface,
  createSessionToken,
  findDevIdentity,
  readSessionToken,
  sessionCookieOptions,
  type SessionPayload,
} from "@rizdom/auth";
import { createLogger } from "@rizdom/logger";
import type { AppSurface, Role } from "@rizdom/types";
import { devSessionRequestSchema } from "@rizdom/validation";
import { ForbiddenError, UnauthorizedError, ValidationError, toErrorResponse } from "./errors";

export {
  AppError,
  ForbiddenError,
  NotFoundError,
  UnauthorizedError,
  ValidationError,
  toErrorResponse,
} from "./errors";

const log = createLogger({ service: "api" });

export function healthPayload(service: string): {
  status: "ok";
  service: string;
  time: string;
} {
  return { status: "ok", service, time: new Date().toISOString() };
}

export async function readActorFromCookie(
  cookieValue: string | undefined,
): Promise<SessionPayload | null> {
  const secret = getSessionSecret(loadServerEnv());
  return readSessionToken(cookieValue, secret);
}

export async function requireSurfaceActor(
  cookieValue: string | undefined,
  surface: AppSurface,
): Promise<SessionPayload> {
  const actor = await readActorFromCookie(cookieValue);
  if (!actor) throw new UnauthorizedError();
  if (!canAccessSurface(actor, surface)) throw new ForbiddenError();
  return actor;
}

export async function issueDevSession(input: unknown, surface: AppSurface): Promise<{
  token: string;
  cookie: ReturnType<typeof sessionCookieOptions>;
  actor: SessionPayload;
}> {
  const env = loadServerEnv();
  if (!isDevSessionEnabled(env)) {
    throw new ForbiddenError("Development sign-in is disabled.");
  }
  const parsed = devSessionRequestSchema.safeParse(input);
  if (!parsed.success) {
    throw new ValidationError("A valid role is required.");
  }
  const identity = findDevIdentity(parsed.data.role);
  if (!identity) {
    throw new ValidationError("Unknown development identity.");
  }
  const actor = {
    userId: identity.userId,
    email: identity.email,
    displayName: identity.displayName,
    roles: [identity.role] as Role[],
    locale: parsed.data.locale ?? "pl",
  };
  if (!canAccessSurface(actor, surface)) {
    throw new ForbiddenError("This development identity cannot open this application.");
  }
  const token = await createSessionToken(actor, getSessionSecret(env), "development");
  const session = await readSessionToken(token, getSessionSecret(env));
  if (!session) {
    throw new UnauthorizedError();
  }
  log.info("development session issued", { role: identity.role, surface });
  return {
    token,
    cookie: sessionCookieOptions(env.NODE_ENV === "production"),
    actor: session,
  };
}

export { SESSION_COOKIE };

export * from "./properties/service";
export * from "./crm/service";
export * from "./portals/service";
export * from "./finance/service";
export * from "./finance/providers";
export * from "./maintenance/service";
export * from "./notifications/service";
export * from "./notifications/providers";
export * from "./notifications/templates";
export * from "./notifications/queue";
export * from "./reports/service";
export * from "./property-ops/service";

export function jsonError(error: unknown): Response {
  const mapped = toErrorResponse(error);
  if (!(error instanceof Error) || mapped.status >= 500) {
    log.error("request failed", {
      message: error instanceof Error ? error.message : "unknown",
    });
  }
  return Response.json(mapped.body, { status: mapped.status });
}
