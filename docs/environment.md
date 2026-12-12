# Environment variables

Copy `.env.example` for local development. Do not commit real secrets.

| Variable | Scope | Purpose |
| --- | --- | --- |
| `NODE_ENV` | Server | `development`, `test`, or `production` |
| `LOG_LEVEL` | Server | `debug`, `info`, `warn`, or `error` |
| `DATABASE_URL` | Server | PostgreSQL connection string |
| `DIRECT_URL` | Server | Optional direct connection for managed Postgres |
| `AUTH_SESSION_SECRET` | Server | HMAC secret, at least 32 characters. Required in production |
| `AUTH_DEV_SESSIONS` | Server | Enables development sign-in outside production |
| `SUPABASE_URL` | Server | Supabase project URL |
| `SUPABASE_ANON_KEY` | Server | Supabase anon key for user-scoped server clients |
| `SUPABASE_SERVICE_ROLE_KEY` | Server only | Privileged key. Never send it to a browser |
| `NEXT_PUBLIC_SUPABASE_URL` | Browser | Public Supabase URL |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Browser | Public anon key |
| `REDIS_URL` | Server | Redis connection for the worker |
| `SENTRY_DSN` | Server | Optional error reporting destination |
| `RIZDOM_ALLOW_DEV_SEED` | Server | Must be `true` before the development seed runs |

## Public variables

Only values that are safe for every visitor may use the `NEXT_PUBLIC_` prefix.

These names are rejected if present:

- `NEXT_PUBLIC_SUPABASE_SERVICE_ROLE_KEY`
- `NEXT_PUBLIC_SERVICE_ROLE_KEY`
- `NEXT_PUBLIC_AUTH_SESSION_SECRET`

A public variable whose name or value looks like a service-role secret is also rejected.

## Production

Production refuses to start session handling without `AUTH_SESSION_SECRET` of at least 32 characters. Development sign-in stays disabled even if `AUTH_DEV_SESSIONS=true`.
