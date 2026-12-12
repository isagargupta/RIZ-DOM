# ADR 0004: Money, identity, and ownership

## Status

Accepted

## Context

Property management records money, legal ownership, and operational responsibility. Mixing those concepts creates reporting and authorization errors.

## Decision

- Use UUID primary keys.
- Store money as integer minor units with an explicit currency.
- Store timestamps in UTC.
- Soft-delete recoverable records.
- Keep ledger entries immutable and correct them with reversals.
- Model ownership separately from management.
- Keep tenancy lifecycle independent of property availability.
- Require city, country, and timezone on every property.

## Consequences

Later finance and property modules inherit these constraints instead of retrofitting them.
