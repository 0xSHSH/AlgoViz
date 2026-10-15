# Implementation status

Last updated 2026-10-14. "Tested" means a test that exercises the feature ran and passed (see `docs/TESTING.md`).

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
| Comparison workspace | Not started | |
| Searching, graphs, data structures, dynamic programming | Not started | |
| PostgreSQL, migrations, auth, saved data, dashboard | Not started | no database code exists |
| Docker / Docker Compose | Not started | not needed until a database exists |
| Settings, help and learning-resources pages | Not started | no nav links point at them |
| Deployment | Not started | documented only; nothing deployed |

## Next steps

1. Comparison workspace on the existing engine (same array, separate `Player` per algorithm, coordinated step rate; time the engine separately from animation).
2. Searching module (linear, binary with sorted-input check).
3. Persistence: choose Prisma 7.10 and an auth library, add schema and migrations, test isolation between users.
4. Graph, data-structure and DP modules.
5. Manual accessibility review; profile rendering at 200 bars; add Firefox/WebKit projects.
