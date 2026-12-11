# ADR 0005: Localization

## Status

Accepted

## Context

RIZDOM is Poland-first. The interface must support Polish by default and English as a second language, without hardcoded UI strings in application shells.

## Decision

Use `next-intl` with locale prefixes. Message catalogs live in `@rizdom/i18n`. Default locale is `pl`. Supported locales are `pl` and `en`.

## Consequences

New screens add keys to both catalogs. A unit test checks that the catalogs stay aligned.
