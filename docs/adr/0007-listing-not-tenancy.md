# ADR 0007: Listing publish is not a confirmed rental

## Status

Accepted

## Context

Phase 3 adds public listings, enquiries, and viewing appointments. Property availability, marketing listings, and tenancy activation are separate product concepts. Confusing them would mark a flat as rented when it is only advertised.

## Decision

- Staff control property `availability` independently of listing `publishedAt`.
- Public catalogue includes only published listings whose property availability is `AVAILABLE` or `MARKETING`.
- Enquiries create `Lead` rows; viewing requests create `ViewingAppointment` rows. Neither creates a `Tenancy`.
- Converting a lead to a tenancy remains a later workflow with explicit tenancy records.

## Consequences

Marketing can show inventory without implying lease activation. Admin CRM can unpublish without changing ownership or management assignment. Future finance and portal phases attach to tenancies, not listings.
