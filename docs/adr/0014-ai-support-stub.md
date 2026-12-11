# ADR 0014 — AI support (stub)

## Status

Accepted (deferred)

## Context

Leadership may want AI-assisted support (ticket triage, FAQ). Phase 8 must not ship a production AI product or invent automated resolutions.

## Decision

1. **No production AI agents in RIB-8.** Maintenance triage and CRM remain human-driven.
2. **Stub** — document a future optional `ai-assist` module that would only suggest drafts; staff must confirm any action. Never auto-complete rent, payments, or ticket `COMPLETED`.
3. **Data** — any future AI path must respect RBAC/RLS and never expose landlord funds or PII across tenants.

## Consequences

- Admin may show a clearly marked “AI assist — not enabled” note.
- No model API keys, embeddings, or automated ticket changes in this slice.
