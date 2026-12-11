# Supabase

RIZDOM uses Supabase for authentication and file storage when a project is provisioned.

## Keys

| Variable | Where it may be used |
| --- | --- |
| `NEXT_PUBLIC_SUPABASE_URL` | Browser and server |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Browser and server |
| `SUPABASE_URL` | Server |
| `SUPABASE_ANON_KEY` | Server |
| `SUPABASE_SERVICE_ROLE_KEY` | Server only |

The service-role key bypasses row-level security. It must never use a `NEXT_PUBLIC_` prefix and must never be imported into a Client Component. `createSupabaseServiceClient` throws if it is called in a browser context.

## Local project

```bash
npx supabase start
```

Application sessions for the Phase 1 shells use a signed, HTTP-only cookie. Production sign-in is intended to verify a Supabase session on the server, then load roles from PostgreSQL. Until Supabase credentials are present, portals stay closed except for development sign-in, which is refused in production.

## Row-level security

Server-side RBAC is the authorization boundary for Phase 1. RLS policies should be added with the property-management module, scoped to ownership, management assignment, tenancy membership, and contractor job assignment. See `docs/architecture.md`.
