# RIZDOM

Poland-first property management operating system.

Phase 1 delivers the monorepo foundation: application shells, shared packages, Prisma schema, authentication and RBAC, Polish and English localization, design system, tests, and CI.

## Requirements

- Node.js 20.11 or newer
- pnpm 10
- Docker, for local PostgreSQL and Redis

## Local development

```bash
cp .env.example .env
docker compose up -d
pnpm install
pnpm db:generate
pnpm dev
```

| Application | URL |
| --- | --- |
| Public website | http://localhost:3000 |
| Landlord portal | http://localhost:3001 |
| Tenant portal | http://localhost:3002 |
| Admin dashboard | http://localhost:3003 |
| Contractor portal | http://localhost:3004 |
| Worker | `pnpm --filter @rizdom/worker dev` |

Polish is the default locale (`/pl`). English is available at `/en`.

Portal shells are protected. Outside production, set `AUTH_DEV_SESSIONS=true` and use the development sign-in on each login page. That session is labeled as development-only and is refused when `NODE_ENV=production`.

## Checks

```bash
pnpm lint
pnpm typecheck
pnpm test
pnpm build
pnpm exec playwright install chromium
pnpm test:e2e
```

## Documentation

- [Architecture](docs/architecture.md)
- [Local development](docs/local-development.md)
- [Environment variables](docs/environment.md)
- [Architecture decisions](docs/adr)

## Development seed

The Prisma seed writes records marked `[DEV SEED]`. It runs only when `RIZDOM_ALLOW_DEV_SEED=true` and `NODE_ENV` is not `production`.

```bash
RIZDOM_ALLOW_DEV_SEED=true pnpm db:seed
```
