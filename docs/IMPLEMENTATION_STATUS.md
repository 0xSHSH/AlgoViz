# Implementation status

Last updated 2026-10-29. "Tested" means a test that exercises the feature ran and passed (see `docs/TESTING.md`).

| Area | Status | Evidence / gap |
| --- | --- | --- |
| Initial audit | Tested | Baseline measured with `legacy/baseline-audit/run.js` |
| Tooling (strict TS, ESLint, Vitest, Playwright, CI file) | Tested | lint, typecheck, build run locally; CI file not run on GitHub |
| Event model, Recorder, Timeline (forward/backward/seek) | Tested | reversibility test for every algorithm |
| 10 sorting algorithms | Tested | correctness, stability, complexity, event shapes |
| Playback (play, pause, resume, step ±, restart, skip, speed, scrub) | Tested | unit, component, e2e |
| Cancellation of previous runs | Tested | unit, component, e2e |
| Array generators, shuffle, reset | Tested | unit, component |
| Custom input and validation | Tested | unit, component, e2e |
| Sorting visualizer page | Tested | component and e2e (Chromium) |
| Algorithm guide page | Tested | e2e link test, axe |
| Landing page, header, theme toggle, 404 | Tested | e2e, component |
| Accessibility (labels, keyboard, non-color cues, reduced motion) | Partially implemented | axe passes; no manual screen-reader review; reduced-motion not tested |
| Responsive layout | Partially implemented | Pixel 5 emulation only: no page overflow, controls usable |
| SEO (metadata, sitemap, robots, canonical) | Implemented | builds; not validated by a test; no social card image |
| Performance | Partially implemented | engine timing measured in Node; browser rendering not profiled |
| Comparison workspace (2–4 algorithms, same input, lockstep playback, counts, engine time vs animation time, theory vs observed) | Tested | 26 engine unit tests, 24 component tests, 5 e2e + mobile + axe (Chromium). Rebuilt after an environment reset (see note below) |
| Generic playback controller (reusable by later modules) | Tested | 11 unit tests |
| Searching: Linear and Binary (typed events, reversible timeline, sorted-input validation, target selection, step/play/pause/speed, pseudocode, complexity) | Tested | 27 engine tests (incl. log2 bound check), 25 component tests, 6 e2e + mobile + axe (Chromium). Rebuilt after the reset |
| Graphs, data structures, dynamic programming | Not started | |
| PostgreSQL, migrations, auth, saved data, dashboard | Not started | no database code exists |
| Docker / Docker Compose | Not started | not needed until a database exists |
| Settings, help and learning-resources pages | Not started | no nav links point at them |
| Deployment | Not started | documented only; nothing deployed |

## Next steps

1. Persistence: choose Prisma 7.10 and an auth library, add schema and migrations, test isolation between users.
2. Graph, data-structure and DP modules.
3. Manual accessibility review; profile rendering at 200 bars; add Firefox/WebKit projects.

## Note: work lost in an environment reset (2026-10-29)

The authoring sandbox was reset and its workspace was wiped. Only the first delivered zip survived. Work that had been built and tested before the reset but **no longer exists** unless rebuilt (each is rebuilt and re-marked here only when it passes its tests again):

| Lost work | Rebuilt? |
| --- | --- |
| Comparison workspace | Yes (this commit) |
| Searching module + generic playback controller | Yes (this commit) |
| PostgreSQL schema, migrations, Better Auth, REST API, integration tests, account UI | No |
| Graph module (7 algorithms, editor) | No |
| Data-structure engine (7 structures) | No |
| DATABASE.md, API.md, SECURITY.md, Docker Compose, CI with Postgres | No |

The headline numbers quoted in earlier reports for those modules describe the lost work, not what is in this repository.

## 2026-12-14 verification
The snapshot at bb634cf already contained the backend missing from the older report. Prisma generation was fixed for guest installs. The migration ran on disposable PostgreSQL and 351 tests passed, including comparison and search. Browser and account verification in progress.
All 11 comparison/search Chromium cases passed in an isolated run. Both PostgreSQL browser/API tests passed, including registration, logout/login, library restore, authorization and CSRF. Compose configuration validated only.
Graph lab implemented. Seven engine cases and one component test passed.
Seven structure sandboxes implemented. Six structure cases passed, including collisions and deletion.
Dynamic programming and catalog integration implemented. All 17 lab tests passed. WebKit and Chromium lab smoke checks passed. Firefox passed on a separate local run with content sandbox disabled for the process.
