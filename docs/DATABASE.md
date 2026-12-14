# PostgreSQL and accounts

Use Node 24 and npm. Run npm ci from the repository root. Guest mode works without an environment file. For accounts, create a fresh local database with Docker Compose v2.

```sh
cp .env.example .env
openssl rand -hex 24
openssl rand -hex 32
```

Put the first output in POSTGRES_PASSWORD and replace REPLACE_PASSWORD inside DATABASE_URL with the same value. Set BETTER_AUTH_SECRET to the second output. Keep .env private. The CLI reads .env, not .env.local.

```sh
docker compose up -d --wait db
npm run db:migrate
npm run db:status
npm run dev
```

Open http://localhost:3000/account and register. The exact origin matters for cookies and write checks. Stop with docker compose down. The volume persists. Changing its password requires changing the database role too. For a managed server supply its connection URI instead and omit Compose. Use npm run db:migrate:dev only for authoring migrations against development data. Review generated SQL and commit migrations. Back up before deploy and restore from the backup if a migration cannot be rolled forward.

Configuration references: [Prisma config](https://www.prisma.io/docs/orm/reference/prisma-config-reference) and [Better Auth Prisma adapter](https://www.better-auth.com/docs/adapters/prisma).
