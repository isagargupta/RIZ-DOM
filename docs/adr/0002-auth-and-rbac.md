# ADR 0002: Authentication and RBAC

## Status

Accepted

## Context

Every portal needs server-side authorization. Supabase is the intended identity provider, and local development must still exercise shells before a project is provisioned.

## Decision

- Represent the blueprint roles and a permission map in `@rizdom/auth`.
- Issue an HTTP-only signed session cookie after authentication.
- Allow development identities only outside production.
- Keep Supabase service-role access on the server.
- Enforce surface access in middleware and server layouts.
- Isolate property and job access by ownership, management, tenancy, or assignment.

## Consequences

Authorization can be tested without a database. Production sign-in still needs Supabase session verification and role lookup before portals open to real users.
