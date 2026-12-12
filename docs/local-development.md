# Local development

## Setup

1. Copy `.env.example` to `.env`.
2. Start PostgreSQL and Redis:

```bash
docker compose up -d
```

3. Install dependencies and generate the Prisma client:

```bash
pnpm install
pnpm db:generate
```

4. Apply the schema when you are ready to persist data:

```bash
pnpm db:migrate
```

The application shells run without a database. Database access fails closed when `DATABASE_URL` is missing.

5. Start the applications:

```bash
pnpm dev
```

## Development sign-in

`AUTH_DEV_SESSIONS=true` enables a development sign-in on portal login pages. Each button creates a signed session for a development identity such as `dev.landlord@rizdom.local`.

A tenant identity cannot open the landlord application. The API returns 403 for a role that does not belong on that surface.

Development sign-in is refused in production.

## Seed data

```bash
RIZDOM_ALLOW_DEV_SEED=true pnpm db:seed
```

Seeded rows are labeled `[DEV SEED]`. They are fixtures for local development.

## Useful commands

| Command | Purpose |
| --- | --- |
| `pnpm lint` | ESLint across the workspace |
| `pnpm typecheck` | TypeScript checks |
| `pnpm test` | Vitest unit tests |
| `pnpm build` | Production builds |
| `pnpm test:e2e` | Playwright smoke tests |

## Ports

Public web uses 3000. Landlord uses 3001, tenant 3002, admin 3003, and contractor 3004.
