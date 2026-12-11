# Architecture

RIZDOM is a modular monolith. One backend model, one PostgreSQL database, and separate application surfaces share packages. Services are not split into microservices.

## Applications

| App | Responsibility |
| --- | --- |
| `apps/web` | Public website shell |
| `apps/landlord` | Landlord portal shell |
| `apps/tenant` | Tenant portal shell |
| `apps/admin` | Staff operations dashboard shell |
| `apps/contractor` | Contractor portal shell, limited to assigned work |
| `apps/worker` | BullMQ background process |

Each Next.js app owns its routes and translates UI copy through `next-intl`. Business rules live in packages, outside React components.

## Packages

| Package | Responsibility |
| --- | --- |
| `@rizdom/ui` | Shared design system and application shell |
| `@rizdom/database` | Prisma schema and server database client |
| `@rizdom/auth` | Sessions, roles, permissions, property isolation, Supabase clients |
| `@rizdom/api` | Request validation, session issuance, error mapping |
| `@rizdom/validation` | Zod schemas at boundaries |
| `@rizdom/i18n` | Locales and Polish/English message catalogs |
| `@rizdom/config` | Environment validation |
| `@rizdom/logger` | Structured JSON logging with secret redaction |
| `@rizdom/types` | Shared roles, permissions, and money types |

## Data rules

- Primary keys are UUIDs.
- Money is an integer in minor units plus an explicit currency. PLN is the first currency.
- Timestamps use `timestamptz` and are stored in UTC.
- Soft delete (`deletedAt`) is used for identity and operational records that must remain recoverable.
- Ledger entries are append-only. A correction is a reversal.
- Property ownership (`PropertyOwnership`) is separate from management (`PropertyManagementAssignment`).
- Tenancy status is independent of property availability.
- Every property stores city, country, and timezone.

## Authorization

Roles match the product blueprint: Super Admin, Admin, Operations Manager, Property Manager, Finance Manager, Customer Support, Sales Agent, Landlord, Tenant, and Contractor.

Permissions are granted from roles. Surface access is checked in middleware and again in server layouts. Property access is limited by ownership, management assignment, tenancy membership, or contractor assignment. Administrators with platform roles can open support views.

Landlord funds, deposits, rent collection, expenses, and company revenue are separate ledger account kinds.

## Authentication

Portal sessions are signed HMAC tokens in an HTTP-only cookie. The cookie is not readable by browser scripts.

Development sign-in issues a session for a fixed development identity. It is disabled in production.

Production sign-in is designed around Supabase Auth. The browser may receive the project URL and anon key only. The service-role key is loaded only by `createSupabaseServiceClient`, which refuses to run in the browser.

Until Supabase credentials and database role lookup are connected, production portals do not issue sessions.

## Background work

The worker registers queues for notifications, statements, maintenance escalation, and rent reminders. Handlers acknowledge jobs without pretending a business workflow has completed. Jobs belong in the worker, not in frontend timers.

## Property management (Phase 2)

Admin staff can register properties, onboard landlords, create ownership records, assign managers, update availability, and register document metadata (storage key only). Landlords see owned properties in the portfolio view. APIs live in `@rizdom/api` and persist through Prisma. `withRlsContext` sets `app.current_user_id` for Postgres RLS policies aligned with ownership and management isolation.

## Public website and CRM (Phase 3)

Staff publish listings with slug URLs. The public catalogue only shows listings with `publishedAt` set on properties in `AVAILABLE` or `MARKETING`. Publishing a listing is not a confirmed rental or tenancy. Public enquiries create CRM leads; optional viewing requests create `ViewingAppointment` rows. Staff track lead status and schedule viewings in the admin CRM console.

## Tenant and landlord portals (Phase 4)

Tenants see linked tenancies (status, rent/deposit amounts as display only), property documents metadata, announcements, and messages to RIZDOM. Landlords keep the Phase 2 portfolio and add documents, announcements, and messages. Staff publish announcements and reply in the admin comms console. Full maintenance ticketing remains a later phase.

## Rent and finance (Phase 5)

Staff issue rent invoices against active tenancies. Tenants create payment intents through a provider abstraction (Przelewy24 / PayU / Stripe when credentials exist; otherwise MOCK). Paid status is set only after a server confirmation path posts immutable ledger entries — never from a browser-only flag. Management fees credit company revenue; expenses and fees reduce landlord payable. Landlord statements compute net payable as collected rent minus fees and expenses. ADR 0009 records the separation rules.

## What remains later

The complete maintenance product (Phase 6). Document rows store metadata and a storage key only; portals do not present invented file downloads as production uploads.
