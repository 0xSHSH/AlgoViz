# Testing

| Layer | Tool | Command | What it covers |
| --- | --- | --- | --- |
| Unit | Vitest | `npm test` | engine, timeline, player, array generators and parser |
| Component | Vitest + Testing Library (jsdom) | `npm test` | visualizer behavior, theme toggle, nav |
| End to end | Playwright (Chromium) | `npm run build && npm run test:e2e` | real-browser flows, mobile overflow, axe |

Latest local run (2026-10-14): 237 unit/component tests passed, 24 end-to-end tests passed, lint and type check clean, production build succeeded.

## Running end-to-end tests

Playwright starts `next start` on port 3100, so build first. If its own browser download is blocked, point it at an installed Chromium:

```bash
export PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH=/path/to/chrome
```

Otherwise run `npx playwright install chromium`.

## Notes and gotchas

- **Vitest fake timers and Testing Library.** Testing Library advances fake timers through a `jest` global. Under Vitest that global does not exist and every `user-event` call hangs until timeout. The visualizer test installs a small `globalThis.jest` shim. Symptom if missing: every test using `user.click` or `user.type` times out at 5 s.
- **Next.js route announcer.** Next adds its own empty `role="alert"` element, so e2e tests must filter alert locators by text.
- **Mutation checks.** Test strength was checked by temporarily breaking algorithms (merge tie rule, heap loop bound, bubble early exit); each break failed the intended tests.
- **Accessibility.** axe checks (WCAG 2 A/AA tags) pass on `/`, `/sort`, `/algorithms` in light and dark. That is not a compliance claim; manual keyboard and screen-reader review has not been done.
