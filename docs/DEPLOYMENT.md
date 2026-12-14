# Node service deployment

Use a Node 24 service with persistent managed PostgreSQL, e.g. Render Web Service and Postgres in one region. Set the repository root as the working directory. Configure the public HTTPS origin without trailing slash in NEXT_PUBLIC_SITE_URL and BETTER_AUTH_URL before building. Inject DATABASE_URL and BETTER_AUTH_SECRET as server secrets. Generate a fresh secret with openssl rand -hex 32. Use the provider's verified TLS connection settings. Keep full dependencies for Prisma CLI during release.

| Stage | Command |
| --- | --- |
| Build | npm ci && npm run build |
| Pre-deploy (one process) | npm run db:migrate |
| Start | npm start |
| Health probe | GET /api/health |

Next reads PORT. Forward the public host and scheme from a trusted proxy. Strip untrusted forwarding headers. Limit request bodies and rate-limit account routes at ingress. Check that health returns accounts enabled and database up if accounts are required. Smoke-test two users, saved work and guest playback. Retain a known-good build and a database backup. Test restoration before applying destructive schema changes. The static legacy deployment cannot serve these APIs. No live deploy has been performed.
