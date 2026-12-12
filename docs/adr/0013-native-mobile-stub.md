# ADR 0013 — Native mobile (stub)

## Status

Accepted (deferred)

## Context

The blueprint is web-first with mobile-responsive portals. Native iOS/Android apps are a later channel, not Phase 8 delivery.

## Decision

1. **Do not build native apps in RIB-8.** Tenant/landlord portals remain responsive web.
2. **Stub surface** — admin/docs note that a future React Native or Expo client would consume the same HTTP APIs and session model; no separate mobile backend.
3. **Auth** — native clients would use the same HMAC/Supabase session contract; no parallel auth invented here.

## Consequences

- No App Store builds, deep links, or push SDKs in this PR.
- Push notification channel remains a delivery stub from RIB-7.
