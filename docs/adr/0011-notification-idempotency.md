# ADR 0011 — Notification idempotency and honest delivery

## Status

Accepted

## Context

RIB-7 introduces event-driven notifications (rent due/overdue, lease expiry, emergency maintenance, month-end statements). Retries and concurrent scanners must not spam users. Frontend timers must not own delivery. SMS/WhatsApp/push credentials may be absent.

## Decision

1. **Outbox with unique `idempotencyKey`** — every logical notification has a stable key (e.g. `rent_due:{invoiceId}:{yyyy-mm-dd}`). Re-enqueue of the same key returns the existing row; it does not create a second send.
2. **BullMQ owns delivery** — API/domain code creates PENDING rows and optionally enqueues; the worker claims, respects preferences, calls providers, and records `NotificationDeliveryAttempt` rows. Missing Redis leaves rows PENDING (honest — not marked SENT).
3. **Email first** — `EMAIL` uses a MOCK provider without SMTP credentials (records mock send with provider ref). SMS / WhatsApp / Push are stub providers that return `not_configured` and mark the notification `SKIPPED` or `FAILED` without inventing delivery.
4. **Opt-out preferences** — missing preference row means enabled; explicit `enabled: false` skips send with status `SKIPPED`.
5. **PL default / EN secondary** — templates render from user locale; Polish is default.

## Consequences

- Domain hooks (maintenance escalation, statement issue, rent/lease scanners) only enqueue; they never call providers from React.
- Tests cover dedupe on `idempotencyKey` and preference skip paths.
- Live provider credentials remain future work; stubs stay explicit.
