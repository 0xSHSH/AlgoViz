# AlgoViz

Interactive algorithm and data structure lessons. Step through ten algorithms one operation at a time, go backward, and read real operation counts. No account needed.

Originally a vanilla HTML/CSS/JS project (still in `legacy/` and in git history), rebuilt with Next.js and TypeScript. See `docs/INITIAL_AUDIT.md` for what was found in the original and `docs/IMPLEMENTATION_STATUS.md` for exactly what is and is not finished.

## Features (implemented and tested)

- Ten algorithms: Bubble, Selection, Insertion, Merge, Quick, Heap, Shell, Counting, Radix, Bucket.
- Play, pause, resume, step forward, step backward, restart, skip to end, scrub to any step, ten speeds.
- Random, nearly sorted, reversed and many-duplicates arrays; shuffle; reset; custom input with validation (whole numbers −999 to 999, 2 to 200 values).
- Live counters for comparisons, swaps, writes and reads. Algorithms that do not compare (Counting, Radix, Bucket) honestly show zero comparisons.
- Per-algorithm best/average/worst/space complexity, stability, pseudocode and input requirements.
- Algorithm guide page, deep links (`/sort?algo=heap`), light/dark theme, keyboard controls, reduced-motion support.

- Compare two to four sorts on identical inputs at /compare. Try linear and binary search at /search.
- Explore seven weighted graph and traversal algorithms, seven data structures and three dynamic programming tables at /learn.
- Optional accounts at /account store saved arrays, setups, bookmarks, completions and preferences in PostgreSQL.

## Quick start

Requires Node.js 22.12 or newer.

```bash
npm ci
npm run dev          # http://localhost:3000
```

## Commands

| Command | What it does |
| --- | --- |
| `npm run dev` | Development server |
| `npm run build` / `npm start` | Production build and server |
| `npm run lint` | ESLint |
| `npm run typecheck` | TypeScript (strict) |
| `npm test` | Unit and component tests (Vitest) |
| `npm run test:e2e` | Browser tests (Playwright); build first, see `docs/TESTING.md` |
| `npm run check` | lint + typecheck + unit tests + build |

## Configuration

Use Node 24. For accounts follow [database setup](docs/DATABASE.md). See [API](docs/API.md), [testing](docs/TESTING.md), [deployment](docs/DEPLOYMENT.md) and [verification status](docs/IMPLEMENTATION_STATUS.md).

## Project layout

```
src/lib/engine/    algorithms, event model, timeline (replay/invert), playback player
src/lib/lab/       graph, structure and dynamic programming models
src/lib/search/    typed search engine
src/server/        authentication, database and services
prisma/            schema and SQL migrations
src/lib/arrays/    generators, validated custom-input parser, limits
src/components/    visualizer UI, header, theme toggle
src/app/           Next.js routes
e2e/               Playwright tests
docs/              audit, stack, architecture, algorithms, testing, deployment, status
legacy/            original static site and the baseline audit harness
```

## Known limitations

- `/sort` reads a query parameter, so it needs a Node host (or a Next-capable platform); it is not a static export. See `docs/DEPLOYMENT.md`.
- Insertion, Shell and Merge sort show intermediate states where a value is temporarily duplicated; that is how those algorithms work, not a bug.
- Bucket sort does not animate the inner sorting of each bucket.
