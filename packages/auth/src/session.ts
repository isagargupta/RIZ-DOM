import type { Role, SessionActor } from "@rizdom/types";
import { isRole } from "@rizdom/types";

export const SESSION_COOKIE = "rizdom_session";

export type SessionPayload = SessionActor & {
  iat: number;
  exp: number;
  mode: "development" | "supabase";
};

function toBase64Url(bytes: ArrayBuffer | Uint8Array): string {
  const view = bytes instanceof Uint8Array ? bytes : new Uint8Array(bytes);
  let binary = "";
  for (const byte of view) {
    binary += String.fromCharCode(byte);
  }
  return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/g, "");
}

function fromBase64Url(value: string): Uint8Array {
  const padded = value.replace(/-/g, "+").replace(/_/g, "/");
  const pad = padded.length % 4 === 0 ? "" : "=".repeat(4 - (padded.length % 4));
  const binary = atob(padded + pad);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

async function hmacKey(secret: string): Promise<CryptoKey> {
  return crypto.subtle.importKey(
    "raw",
    new TextEncoder().encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign", "verify"],
  );
}

async function sign(value: string, secret: string): Promise<string> {
  const key = await hmacKey(secret);
  const signature = await crypto.subtle.sign("HMAC", key, new TextEncoder().encode(value));
  return toBase64Url(signature);
}

async function verify(value: string, signature: string, secret: string): Promise<boolean> {
  const key = await hmacKey(secret);
  const signatureBytes = fromBase64Url(signature);
  const copy = new Uint8Array(signatureBytes.byteLength);
  copy.set(signatureBytes);
  return crypto.subtle.verify("HMAC", key, copy, new TextEncoder().encode(value));
}

export async function createSessionToken(
  actor: SessionActor,
  secret: string,
  mode: SessionPayload["mode"],
  ttlSeconds = 60 * 60 * 8,
): Promise<string> {
  const now = Math.floor(Date.now() / 1000);
  const payload: SessionPayload = {
    ...actor,
    iat: now,
    exp: now + ttlSeconds,
    mode,
  };
  const body = toBase64Url(new TextEncoder().encode(JSON.stringify(payload)));
  const signature = await sign(body, secret);
  return `${body}.${signature}`;
}

export async function readSessionToken(
  token: string | undefined,
  secret: string,
): Promise<SessionPayload | null> {
  if (!token) return null;
  const [body, signature] = token.split(".");
  if (!body || !signature) return null;
  const valid = await verify(body, signature, secret);
  if (!valid) return null;
  try {
    const json = new TextDecoder().decode(fromBase64Url(body));
    const parsed = JSON.parse(json) as SessionPayload;
    if (!parsed.userId || !parsed.email || !Array.isArray(parsed.roles)) return null;
    if (!parsed.roles.every((role) => typeof role === "string" && isRole(role))) return null;
    if (parsed.exp <= Math.floor(Date.now() / 1000)) return null;
    return parsed;
  } catch {
    return null;
  }
}

export function sessionCookieOptions(secure: boolean): {
  httpOnly: true;
  sameSite: "lax";
  path: string;
  secure: boolean;
  maxAge: number;
} {
  return {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    secure,
    maxAge: 60 * 60 * 8,
  };
}

export type DevIdentity = {
  role: Role;
  userId: string;
  email: string;
  displayName: string;
};

export const DEV_IDENTITIES: readonly DevIdentity[] = [
  {
    role: "SUPER_ADMIN",
    userId: "00000000-0000-4000-8000-000000000001",
    email: "dev.superadmin@rizdom.local",
    displayName: "Dev Super Admin",
  },
  {
    role: "ADMIN",
    userId: "00000000-0000-4000-8000-000000000002",
    email: "dev.admin@rizdom.local",
    displayName: "Dev Admin",
  },
  {
    role: "OPERATIONS_MANAGER",
    userId: "00000000-0000-4000-8000-000000000003",
    email: "dev.operations@rizdom.local",
    displayName: "Dev Operations",
  },
  {
    role: "PROPERTY_MANAGER",
    userId: "00000000-0000-4000-8000-000000000004",
    email: "dev.pm@rizdom.local",
    displayName: "Dev Property Manager",
  },
  {
    role: "FINANCE_MANAGER",
    userId: "00000000-0000-4000-8000-000000000005",
    email: "dev.finance@rizdom.local",
    displayName: "Dev Finance",
  },
  {
    role: "CUSTOMER_SUPPORT",
    userId: "00000000-0000-4000-8000-000000000006",
    email: "dev.support@rizdom.local",
    displayName: "Dev Support",
  },
  {
    role: "SALES_AGENT",
    userId: "00000000-0000-4000-8000-000000000007",
    email: "dev.sales@rizdom.local",
    displayName: "Dev Sales",
  },
  {
    role: "LANDLORD",
    userId: "00000000-0000-4000-8000-000000000008",
    email: "dev.landlord@rizdom.local",
    displayName: "Dev Landlord",
  },
  {
    role: "TENANT",
    userId: "00000000-0000-4000-8000-000000000009",
    email: "dev.tenant@rizdom.local",
    displayName: "Dev Tenant",
  },
  {
    role: "CONTRACTOR",
    userId: "00000000-0000-4000-8000-000000000010",
    email: "dev.contractor@rizdom.local",
    displayName: "Dev Contractor",
  },
];

export function findDevIdentity(role: Role): DevIdentity | undefined {
  return DEV_IDENTITIES.find((identity) => identity.role === role);
}
