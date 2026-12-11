# ADR 0010 — Maintenance isolation and tenant confirmation

## Status

Accepted

## Context

RIB-6 introduces maintenance tickets, contractor jobs, quotations, and emergency escalation. Contractors must never see unassigned work. Completing a repair without tenant confirmation would invent a false “done” state. Emergency escalation must enqueue honestly without pretending SMS/email providers are live.

## Decision

1. **Contractor isolation** — Contractors may list and update only jobs where `contractorProfile.userId === actor.userId`. Staff use `maintenance.read` / `maintenance.write` / `maintenance.assign`. Landlords read tickets on owned properties; tenants read/write tickets on their tenancies.
2. **Timeline statuses** — Ticket status is the source of truth: `OPEN` → `TRIAGED` → `ASSIGNED` → `IN_PROGRESS` → `AWAITING_TENANT_CONFIRMATION` → `COMPLETED` (or `CANCELLED`). Every transition appends a `MaintenanceTimelineEvent`.
3. **Tenant confirmation required** — `COMPLETED` is set only after an authorized tenant confirms (or staff cancel). Contractors mark repair done → `AWAITING_TENANT_CONFIRMATION`; they cannot force `COMPLETED`.
4. **Quotations** — Optional on jobs (`NONE` / `REQUESTED` / `SUBMITTED` / `ACCEPTED` / `REJECTED`). Amounts are integer minor units + currency. Staff accept/reject; contractors submit.
5. **Emergency escalation** — `EMERGENCY` priority (or explicit escalate) creates a `MaintenanceEscalation` row and attempts to enqueue `maintenance-escalation`. Missing Redis is recorded; the worker acknowledges receipt without inventing resolution.

## Consequences

- Portal UIs stay thin; domain rules live in `@rizdom/api` maintenance services.
- Seed fixtures include a contractor profile and sample tickets/jobs for Try Live.
- Full notification productization remains RIB-7+.
