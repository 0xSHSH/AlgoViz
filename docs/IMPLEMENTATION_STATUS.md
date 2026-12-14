# AlgoViz implementation status

Updated 2026-12-14. Started from the uploaded bb634cf snapshot after reading its original status. That snapshot already contained the backend commit and the rebuilt comparison and search features. The earlier status predates the backend. Original sorting engine files remain unchanged. The modernization branch retains both histories. The original main tree at 2b12424 is included under legacy.

## Implemented and exercised

| Area | Evidence |
| --- | --- |
| Ten sorting algorithms, generators, custom inputs, replay and guide | Existing engine and browser tests |
| Comparison | Two to four independent lanes on identical input, coordinated playback, counters and separate generation timings. Five dedicated Chromium cases and component/unit tests |
| Searching | Linear and binary search, validation and repair, target controls, reversible steps and complexity. Six dedicated Chromium cases plus component/unit tests |
| PostgreSQL, Prisma and Better Auth | Applied the existing migration to a fresh disposable PostgreSQL instance. Tested registration, login, logout, cookie sessions, authorization, invalid inputs, cross-origin rejection, user isolation and deletion |
| Personal library and dashboard | Saved arrays and setups, bookmarks, lesson completion and preferences. Tested two-user API behavior and sorting setup restore via UI. Individual UI permutations and every configuration variant have not been exhaustively tested |
| Graphs | BFS, DFS, Dijkstra, A*, topological sort, Kruskal and Prim with validated inputs, weighted diagrams and playback. Engine tests plus UI coverage |
| Data structures | Array, linked list, stack, queue, BST, min heap and chained hash table. Insert/remove or discipline-specific operations, undo and clear. Tested key behaviors for all seven |
| Dynamic programming | Fibonacci, minimum coins and LCS length with recurrence explanations, editable inputs and reversible cell playback. Unit tests for all three and a browser LCS flow |
| Guest mode | Started a production server without database credentials and checked health and keyboard navigation in the lab |
| Accessibility | Light/dark axe checks on seven routes. Reviewed focus, skip link, keyboard stepping, slider, diagram labels and small-screen tree layout. No screen reader or physical-device testing |
| Security | Strict type check and lint passed. Production dependency audit reported zero vulnerabilities. Reviewed request limits, session ownership and allowed origins. See SECURITY.md for limitations |

## Verification record

- Node 24.22.3. Vitest passed 370 tests in 16 files. Next production build passed.
- The initial combined browser run passed 47 checks. Firefox crashed during process startup, before the page loaded. The Firefox lab test passed separately with MOZ_DISABLE_CONTENT_SANDBOX=1 for the local test process. WebKit used locally supplied shared libraries. CI uses standard Playwright dependency installation without those local workarounds.
- The PostgreSQL migration and browser tests used an ephemeral local server. Docker Compose configuration passed validation with a temporary password. A complete Compose startup has not been verified.

- Final production rerun on code commit 2bb18c4 passed all 48 Playwright checks in 2.4 minutes with two workers and a live disposable database. Chromium covered 46 cases, Firefox and WebKit one lab smoke test each. The local Firefox process used the workaround described above. A separate npm ci in a clean source export generated Prisma without an environment file. npm warned about ESLint peer ranges. Lint ran successfully.
- Headless Chromium 156.0.8078.79 on the guest production server, 200 bars at 128×, 60 animation intervals: median 16.7 ms, p95 33.4 ms, maximum 166.6 ms. One local sample includes a long frame. It is not a cross-device performance guarantee.

## GitHub verification

GitHub accepted the modernization-2026 branch. On commit 54ceb8c the [branch workflow](https://github.com/0xSHSH/AlgoViz/actions/runs/49263843010) and [pull request workflow](https://github.com/0xSHSH/AlgoViz/actions/runs/49263946121) passed. The latter ran the PostgreSQL migration, lint, type check, build, 370 Vitest tests, 48 Playwright checks and the production dependency audit (zero reported vulnerabilities). The hosted browser job used standard Playwright settings.

## Before launch

The original Netlify preview failed. The build log requires account access. Production deployment is deferred. Check the hosting configuration, production secrets, backups, mail verification and assistive technology before launch. See DATABASE.md, API.md, TESTING.md and DEPLOYMENT.md.
