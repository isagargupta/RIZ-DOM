import createMiddleware from "next-intl/middleware";
import { NextResponse, type NextRequest } from "next/server";
import { getSessionSecret } from "@rizdom/config";
import { SESSION_COOKIE, canAccessSurface, readSessionToken } from "@rizdom/auth";
import type { AppSurface } from "@rizdom/types";

const SURFACE: AppSurface = "contractor";

const intl = createMiddleware({
  locales: ["pl", "en"],
  defaultLocale: "pl",
  localePrefix: "always",
  localeDetection: false,
});

export default async function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;

  if (pathname.startsWith("/api/")) {
    return NextResponse.next();
  }

  const intlResponse = intl(request);
  if (intlResponse.headers.get("location")) {
    return intlResponse;
  }

  const stripped = pathname.replace(/^\/(pl|en)(?=\/|$)/, "") || "/";
  if (stripped === "/login" || stripped.startsWith("/login")) {
    return intlResponse;
  }

  const locale = pathname.startsWith("/en") ? "en" : "pl";
  const token = request.cookies.get(SESSION_COOKIE)?.value;
  const session = await readSessionToken(token, getSessionSecret());

  if (!session) {
    return NextResponse.redirect(new URL(`/${locale}/login`, request.url));
  }

  if (!canAccessSurface(session, SURFACE)) {
    return NextResponse.redirect(new URL(`/${locale}/login?denied=1`, request.url));
  }

  return intlResponse;
}

export const config = {
  matcher: ["/((?!_next|.*\\..*).*)"],
};
