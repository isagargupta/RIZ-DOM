# ADR 0015 — Property operations depth (media, inspections, utilities, deposits)

## Status

Accepted (RIB-11)

## Context

After merging phases 1–10, the product still felt thin: public listings lacked substance, and the schema missed day-to-day PM records beyond rent and maintenance tickets.

## Decision

Add additive Prisma models:

- `PropertyMedia` — metadata + storage keys only (no fake CDN delivery)
- `PropertyAmenity` + unit/listing detail fields
- `Inspection` / `InspectionItem`
- `UtilityMeter` / `MeterReading`
- `DepositLedgerEvent` — deposit movements separate from rent and company revenue

Public surfaces show amenities and media placeholders honestly. Portal ops screens read the same records.

## Consequences

- Requires a later production media bucket before photos render as real images
- Meter readings use integer milli-units for precision without floating point
- Deposit events do not invent payouts; they record held/released/deducted amounts only
