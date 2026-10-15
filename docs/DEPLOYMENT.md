# Deployment

## What the app needs today

A Node.js host able to run Next.js (`npm run build && npm start`), or a platform with Next.js support. There is no database and no secrets. The only variable is `NEXT_PUBLIC_SITE_URL` (set it to the public URL before building).

The old site was static on Netlify. The new app is not a pure static export because `/sort` reads `?algo=` on the server. Netlify can run it with its Next.js runtime; Vercel and any Node host work as well. Static export was not attempted or verified.

## Steps

1. Set `NEXT_PUBLIC_SITE_URL`.
2. `npm ci && npm run build && npm start` (port 3000, or `PORT`/`-p`).

CI (`.github/workflows/ci.yml`) runs lint, type check, unit tests, build, a production-dependency audit and the Playwright suite. The workflow has not been run on GitHub from this environment, only its individual commands locally.

## When a database is added (not built)

You will need PostgreSQL (managed or self-hosted), a connection string kept server-side only, versioned migrations run at deploy time, and a host that allows persistent database connections. Document the exact steps here when the feature exists.

Nothing in this document has been verified on a deployed environment.
