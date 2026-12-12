# ADR 0001: Modular monolith

## Status

Accepted

## Context

RIZDOM needs one source of truth for properties, tenancies, money, and operations, with separate experiences for the public site, landlords, tenants, staff, and contractors.

## Decision

Build a Turborepo and pnpm monorepo with Next.js applications and shared packages. Keep business logic in packages. Do not introduce microservices in the foundation.

## Consequences

Applications can deploy separately later, while authorization, schema, and domain rules stay consistent. Extraction remains possible if a module later needs an independent runtime.
