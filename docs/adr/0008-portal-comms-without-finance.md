# ADR 0008: Portal communication without finance or maintenance completion

## Status

Accepted

## Context

Phase 4 deepens tenant and landlord portals. Blueprint workflows include rent collection and maintenance, but those modules are later phases. Portals still need useful, honest data: tenancy membership, documents, announcements, and messages to staff.

## Decision

- Persist tenancy views, document metadata, announcements, and portal message threads.
- Show contractual rent/deposit amounts as informational fields only.
- Keep rent payment and maintenance ticket UIs as shells that explicitly defer to later phases.
- Do not invent paid, repaired, or statement-generated states.

## Consequences

Portals become operational for communication and tenancy context without coupling to payment providers or the maintenance product. Phase 5 and Phase 6 can attach ledger and ticket workflows without rewriting portal auth or tenancy membership.
