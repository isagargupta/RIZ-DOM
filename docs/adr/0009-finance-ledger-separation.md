# ADR 0009: Finance ledger separation and provider confirmation

## Status

Accepted

## Context

Phase 5 introduces rent invoices, payment intents, management fees, expenses, and landlord statements. The product must never conflate landlord funds with RIZDOM company revenue, and must never mark a payment successful from the browser alone.

## Decision

- Keep separate ledger account kinds: rent collection, company revenue, landlord payable, deposit liability, and expenses.
- Post immutable ledger entries; corrections are reversals that negate an existing entry, never in-place edits.
- Management fees credit company revenue and reduce landlord payable.
- Collected rent increases rent collection and landlord payable; statements compute net payable as rent − fees − expenses.
- Payment provider abstraction supports Przelewy24, PayU, and Stripe. Missing credentials force MOCK.
- Invoice status becomes PAID only after a server confirmation path (`mock_server`, `webhook`, or `provider_callback`). A frontend “paid” flag is rejected by validation.

## Consequences

Finance workflows can operate with honest mocks in development and real PSPs later without rewriting portal auth or tenancy membership. Landlords see statement net payable that is explicitly not company revenue.
