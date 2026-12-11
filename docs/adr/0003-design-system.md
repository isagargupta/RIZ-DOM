# ADR 0003: Design system

## Status

Accepted

## Context

The product should feel like a premium European operations product: deep navy, light surfaces, and a restrained green accent. Public pages can use a more expressive display face. Dense operational screens need a readable sans face.

## Decision

Use a shared CSS design system with shadcn-style primitives patterns, Lucide icons, Source Sans 3 for interface text, and Fraunces for display headings. Components live in `@rizdom/ui`. Application shells pass translated labels into presentational components.

## Consequences

Visual language stays consistent across applications. Later modules can add shadcn components without changing the token set.
