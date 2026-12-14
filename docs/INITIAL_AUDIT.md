# AlgoViz — Initial Audit

Audit date: 2026-10-14. Scope: every file in the uploaded `AlgoViz-main.zip`.

## How to read this document

Each finding carries one of two labels:

- **[Measured]**: observed by running the original code in a simulated browser (jsdom). The harness is saved at `legacy/baseline-audit/run.js`; its last output is `legacy/baseline-audit/last-output.txt`.
- **[Source]**: read directly from the source code but not exercised by a test. Treat these as strong leads, not proven behavior.

Nothing here was checked in a real browser. Visual and layout statements are based on the CSS only.

## 1. Files inspected

| File | Size | Role |
| --- | --- | --- |
| `index.html` | 4.2 KB | Page shell, navbar, controls, footer |
| `style.css` | 4.8 KB | All styling |
| `scripts/app.js` | 4.5 KB | UI wiring, rendering, array generation |
| `scripts/helper.js` | 1.3 KB | DOM-based mark/compare/swap helpers |
| `scripts/sort-algorithms.js` | 6.7 KB | Five sorts, written directly against DOM nodes |
| `README.md` | 0.4 KB | Two-sentence description |
| `favicon.ico`, `images/*.png` (4) | | Assets and screenshots |

There is no `package.json`, no build step, no tests, no CI, no lockfile, and no git history in the ZIP.

## 2. Existing architecture [Source]

- Three global scripts loaded in order (`app.js`, `helper.js`, `sort-algorithms.js`). `app.js` references `sortAlgorithms` only at click time, so the load order works.
- The array **is** the DOM. Each bar is a `div.cell` whose `value` attribute holds the number. Algorithms read and write that attribute directly (`getAttribute`/`setAttribute`) and set `style.height`.
- Animation is "run the algorithm and `await setTimeout` between operations". There is no event log, no step list, and nothing to pause, rewind, or replay.
- Controls are four `<select>` elements, a "Generate array" link, and a "Sort" link. All four selects share `id="menu"`.
- Manual input is a text box plus an "Input: Yes/No" select. The text box is only read when the array is next regenerated.

## 3. What works

- **[Measured]** All five sorts (Bubble, Selection, Insertion, Merge, Quick) produce correctly sorted output on every case tried: empty, single element, sorted, reverse, duplicates, negatives, a random 20 and a random 60, plus 100 random arrays (length 1–25) per algorithm. 0 failures in 500 random trials.
  - Caveat: this tests value ordering only. It does not test that the animation shown to the user is a faithful picture of the algorithm.
- **[Measured]** Manual values such as `10,9,100,2,33` are sorted numerically (strings are converted with `Number()` at compare time).
- **[Source]** Basic responsive navbar toggle exists.

## 4. What is broken

| # | Finding | Evidence |
| --- | --- | --- |
| B1 | **No bars are shown on first load.** The size select defaults to "Array size" (value 0), so the generated array has 0 elements. | [Measured] 0 cells after load |
| B2 | **Bubble Sort throws a `TypeError` on an empty array** (`this.list[0].setAttribute` on `undefined`). Combined with B1, choosing Bubble Sort and pressing Sort on a fresh page raises an error. | [Measured] error captured |
| B3 | **Manual input has no validation.** Values are kept as raw strings. | [Measured] see table below |
| B4 | **Duplicate `id="menu"`** on four elements. Invalid HTML; `getElementById` returns only the first. | [Measured] count = 4 |
| B5 | **Sort can be started repeatedly with no guard.** Nothing tracks a "running" state. | [Source] |
| B6 | **Regenerating or changing algorithm mid-run does not cancel the run.** Algorithms hold a static `NodeList` captured at construction, so a run keeps awaiting and writing to detached nodes. | [Source]. DOM replacement mid-run was observed, but writes to detached nodes were not. |
| B7 | **Bar height scale is inconsistent.** `helper.swap` uses `3.8 * value`; `Merge` uses `3.5 * value`, so bars change height scale after a merge write. | [Source] |
| B8 | **Merge Sort is unstable.** On ties (`fvalue >= svalue`) the element from the right half is taken first. This cannot be seen with bare numbers, but matters for any stability claim. | [Source] |
| B9 | **Displayed metrics are misleading.** "Total Time Taken" is wall-clock time including every artificial `setTimeout` delay, so it measures the animation, not the algorithm. | [Source] |
| B10 | **Complexity text is incomplete or inaccurate.** One hardcoded string per algorithm: `O(n^2)` for Bubble/Selection/Insertion (Insertion's best case is O(n)), `O(nlog(n))` for Quick (worst case with last-element pivot on sorted input is O(n²)). No best/average/worst, no space, no stability. | [Source] |
| B11 | **Speed control semantics are weak.** Delay = `parseInt(400/speed)` ms but cells also have a 0.4 s CSS transition, so at 2×–4× the transition outlasts the step delay. | [Source] |
| B12 | **Values over ~110 overflow the 420 px container** (height = 3.8 × value). | [Measured] value 400 → 1520px |
| B13 | **Quick Sort pivot highlight is cleared with `unmark(end)` only after the final swap**, so highlight state does not always match the algorithm's phase. | [Source] |

### Manual-input probe results [Measured]

| Input | Result |
| --- | --- |
| `5,3,8` | 3 bars, OK |
| *(empty)* | 1 bar with empty value, height 0 |
| `3,abc,7` | `abc` becomes a bar with no valid height |
| ` 4 , 9 ,2` | Whitespace kept inside stored values |
| `-5,10,3` | `-5` produces an invalid CSS height (ignored); bar has no height |
| `2.5,1.5` | Accepted as decimals |
| `400,20` | 1520 px bar, overflows |
| `1,,2` | Empty middle entry becomes a zero-height bar |
| `0,5` | Zero-height bar, no visual representation |

Also [Source]: the array-size select is ignored while manual input is active, and the "Input" select has two options both with value `N`.

## 5. Missing functionality

Compared with the product brief: no pause/resume, no step forward/back, no restart/reset, no nearly-sorted/reverse/duplicate presets, no per-algorithm explanation or pseudocode, no comparison/swap/write counters, no algorithm comparison, no Heap/Shell/Counting/Radix/Bucket sort, no searching, graph, data-structure, or DP modules, no persistence, no tests, no CI, and no deployment config.

## 6. Technical debt

- Algorithms and rendering are fused; none of the logic can be unit-tested without a DOM.
- Dead and debug code: many `console.log` calls, large commented-out blocks, an unused `RenderArray`, unused `i` and `algoValue` variables, unused CSS (`.cell.visited`, `.fa-heart`, `.link`, `#start`), and a comment referencing a prompt-based input design that was dropped.
- Inline `onclick` handlers in HTML.
- Global `*` reset sets `border: none`, `user-select: none`, and `font-family` on everything.
- Font Awesome 4.7 (2016), Boxicons, and two Google font loads (Roboto link unused; Poppins via `@import`).
- Footer copyright says 2024.

## 7. Security and accessibility concerns

Security (low severity, static site with no backend):

- **[Source]** Third-party CSS from `unpkg.com` and `cdnjs.cloudflare.com` loaded without Subresource Integrity.
- **[Source]** `target="_blank"` links lack explicit `rel="noopener noreferrer"` (modern browsers imply `noopener`, but it should be explicit).
- **[Source]** A personal email address is embedded in plain text in the HTML (spam-scraping exposure). This is the owner's decision; flagged only.
- **[Source]** No Content-Security-Policy or other headers configured.
- No `innerHTML` is fed from user input except `clearScreen` (`innerHTML = ""`) and the time labels, which receive fixed strings. No XSS path was found.

Accessibility [Source]:

- Core actions ("Generate array", "Sort", the menu toggle) are `<a>` elements with click handlers and no `href` or role, so they are not keyboard-focusable.
- `<select>` elements have no associated `<label>`; the manual-input label is not tied to the control in the way users expect.
- The `all: unset` rule on navbar links removes the default focus outline.
- State is conveyed by color only (gray, black, pink, green), with no text or pattern alternative.
- Bars have no accessible name or live-region announcements; the page title `h2` has a click handler that reloads the page.
- The visualization has no `prefers-reduced-motion` handling.
- Contrast was not measured.

## 8. Proposed architecture

Separate algorithm execution, state, playback, and rendering:

```
src/lib/engine/        Pure TypeScript, no DOM. Each algorithm is a generator/function
                       that returns a typed, deterministic list of step events.
src/lib/engine/player  Playback state machine: play, pause, step ±1, seek, restart,
                       cancellation token. Derives array state from events (replay).
src/lib/arrays/        Array generators and custom-input parser/validator (Zod).
src/components/        Renderer (bars), controls, explanation panel, navigation.
src/app/               Next.js App Router pages.
```

Decisions recorded in `docs/TECH_STACK.md` once versions are verified.

## 9. Migration risks

| Risk | Mitigation |
| --- | --- |
| Original logic is correct for values, but has no tests; a rewrite could regress | Build the new engine against a reference sort and property tests before wiring any UI; keep `legacy/` in the repo for comparison |
| Existing Netlify deployment is static | Keep the visualizers client-side so they can still deploy statically; document that backend features need a Node host and PostgreSQL |
| Scope is very large | Deliver in vertical slices; track honestly in `docs/IMPLEMENTATION_STATUS.md` |
| Step-back requires state snapshots or reversible events | Make events carry enough data (old and new values) to apply and invert |
| Large arrays can freeze the main thread | Cap array size from measurement; run generation in a worker if measurements justify it |

## 10. Prioritized implementation plan

1. **P0, engine:** typed event model, 10 sorting algorithms, reference tests (correctness, multiset preservation, stability, event-replay equals sorted output).
2. **P0, sorting UI:** array generation and validated custom input, playback controls, counters, per-algorithm info.
3. **P1, quality:** accessibility (labels, focus, non-color state cues, reduced motion), theming, responsive layout, Playwright flow.
4. **P1, comparison workspace.**
5. **P2, persistence:** PostgreSQL schema, migrations, auth, saved arrays and progress.
6. **P2, searching, graphs, data structures, DP.**
7. **P3, docs, CI, deployment guidance.**

The status of each item is tracked in `docs/IMPLEMENTATION_STATUS.md`.
