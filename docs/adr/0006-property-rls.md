# ADR 0006: Property row-level security

## Status

Accepted

## Context

Phase 2 adds property registration, ownership, management assignment, and documents. Server-side RBAC already isolates access in application code. Postgres RLS is needed as a second boundary when the database role cannot bypass policies.

## Decision

- Enable RLS on `Property`, `PropertyOwnership`, `PropertyManagementAssignment`, `Document`, and `LandlordProfile`.
- Key policies to `current_setting('app.current_user_id', true)` via `withRlsContext`.
- Keep ownership checks separate from management assignment checks.
- Leave table-owner bypass in place for migrations and seed. Production should use a non-owner application role so policies apply.
- Keep application RBAC as the primary authorization check before persistence.

## Consequences

Restricted database roles cannot read another landlord’s portfolio even if application code regresses. Local development with a table-owner connection still relies on application RBAC. A dedicated `rizdom_app` role can be introduced without changing the policy model.
