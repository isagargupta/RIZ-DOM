# ADR 0012 — Scale performance baseline

## Status

Accepted

## Context

RIB-8 adds executive reporting and multi-city filters on top of an already-indexed schema. We need honest baseline notes without inventing a caching platform.

## Decision

1. **Indexes first** — add composite indexes for rent-due scans (`RentInvoice(status, dueAt)`), maintenance resolution (`MaintenanceTicket(status, updatedAt)`, `(createdAt)`), and city portfolio filters (`Property(country, city, managementStatus)`). Existing single-column indexes remain.
2. **No speculative cache layer** — reporting queries are aggregated in Postgres per request. In-process memoization is not used for money or occupancy figures. A future Redis read-through cache may be considered after measured latency pain; it is out of this slice.
3. **Baseline** — document expected hot paths (admin KPI, rent reminder scan, city-filtered property list) in `docs/scale-baseline.md`. Measure with real traffic later; do not fabricate p95 numbers.

## Consequences

- Migrations are additive indexes only.
- KPI endpoints stay thin and read-only.
- Caching remains a stub note until production metrics justify it.
