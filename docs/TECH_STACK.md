# Technology stack

Versions are pinned exactly in `package.json`. Chosen 2026-10-14 from the npm registry, checking peer dependencies instead of installing "latest".

| Tool | Version | Notes |
| --- | --- | --- |
| Node.js | ≥ 22.12 | Vitest 5 requires ^22.12; verified on 22.22.2 |
| Next.js (App Router, Turbopack) | 16.4.0 | peer: React ^19 |
| React / React DOM | 19.3.0 | |
| TypeScript | 5.9.3 | strict, `noUncheckedIndexedAccess` |
| Tailwind CSS | 4.3.3 | via `@tailwindcss/postcss` |
| Zod | 4.6.7 | custom-input validation |
| lucide-react | 1.57.0 | icons |
| ESLint | 10.12.0 | with `eslint-config-next` 16.4.0; verified it catches violations |
| Vitest | 5.0.4 | jsdom 30.1.2, Testing Library |
| Playwright | 1.64.0 | + `@axe-core/playwright` 4.13.0 |

## Decisions and trade-offs

- **TypeScript 5.9, not 7.0.** `typescript-eslint` declares support only for `<6.1`, so TS 7 would break linting.
- **ESLint 10.** ESLint 9.39 is flagged "no longer supported" by npm. `eslint-config-next` accepts ≥9 and linting works on 10 (checked with a deliberately bad file).
- **No shadcn/ui, charts library or Motion.** Not needed yet; the UI is plain Tailwind. Add them when a feature needs them.
- **Not installed yet:** Prisma, PostgreSQL, Auth.js. Candidates when the persistence phase starts: Prisma 7.10.0 (stable; 8.0 is only a release candidate) and Auth.js. Auth.js v5 is still tagged beta on npm, so that choice needs a deliberate decision then.
- **Known audit note.** `npm audit` reports one advisory (`braces`) reachable only through the lint toolchain (`eslint-config-next` → `fast-glob`). It is dev-only and never shipped; `npm audit --omit=dev` is clean. The suggested fix downgrades to Next 14 tooling and was rejected.
