# Verification

Use Node 24 and npm ci. Run npm run lint, npm run typecheck, npm test and npm run build. The unit suite includes reversible sort/search timelines, custom input, comparison synchronization, structures, shortest paths, spanning trees, dynamic programming and interaction tests.

Install browsers with `npx playwright install --with-deps chromium firefox webkit`. Run `npm run test:e2e` against a fresh production build. Chromium runs the full desktop and emulated mobile checks. Firefox and WebKit run the learning lab smoke test. An installed Chromium is supported through PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH. Account cases skip unless explicitly enabled.

For the complete suite, use a **disposable** database as in DATABASE.md. Set BETTER_AUTH_URL=http://localhost:3100 in .env to match Playwright. Migrate before testing. Stop any old process listening there. Run:

```sh
npm run build
TEST_ACCOUNTS=1 npx playwright test --workers=2
npm audit --omit=dev
```

Account tests register randomized users and exercise deletion. The UI test leaves one disposable user. Repeated runs within a minute may trigger authentication throttling. Traces can contain test session cookies, so restrict artifact access. Restore the local 3000 origin after tests.

To sample browser rendering, run npm start and then node scripts/profile.mjs. The script records 60 animation-frame intervals for a 200-value Bubble Sort at 128× in headless Chromium. Timing includes scheduling and any contention. It does not measure pure algorithm time. Use PROFILE_URL for an alternate local server.

Manual checklist: follow the skip link, tab through the navigation, run Next with Enter, use arrow keys on Step, rewind, trigger invalid edges, inspect focus outlines and read textual output without relying on color. Test the account and library controls with a screen reader before making accessibility claims.
