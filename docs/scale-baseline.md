# Scale baseline (RIB-8)

Honest notes — not fabricated SLOs.

## Hot paths

| Path | Notes |
| --- | --- |
| `GET /api/reports/executive` | Aggregates properties, tenancies, invoices, tickets. Staff `reports.read` only. |
| Rent reminder scan | Uses `RentInvoice` status + dueAt; composite index `(status, dueAt)`. |
| City portfolio filter | `Property(country, city, managementStatus)` for multi-city lists. |
| Maintenance resolution KPI | Completed tickets with `tenantConfirmedAt` / `updatedAt`; index `(status, updatedAt)`. |

## Caching

Not enabled. Prefer correct money/occupancy over stale caches. Revisit with Redis after measured need (see ADR 0012).

## Mobile / AI

Deferred stubs — ADR 0013 / 0014. Responsive web only.
