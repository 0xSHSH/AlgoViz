# Architecture

Algorithm execution, state, playback and rendering are separate layers. Nothing in `src/lib` touches the DOM.

```
input array ──▶ algorithm (pure) ──▶ SortEvent[] ──▶ Timeline ──▶ Player ──▶ React UI
                  uses Recorder        typed,          replays /     timers,     bars,
                                       deterministic   inverts       cancellation controls
```

## Event model (`src/lib/engine/types.ts`)

`compare`, `read`, `swap`, `write`, `pivot`, `range`, `aux`, `sorted`, `complete`. Events that change the array carry enough data to be undone: a `swap` is its own inverse and a `write` stores the previous value. That is what makes stepping backward O(1).

Algorithms never mutate data directly. They go through `Recorder`, which applies each operation to a working copy and records the event, so events and the final array cannot disagree. The same input always produces the same events.

## Timeline (`timeline.ts`)

Cursor over the event list: `forward`, `backward`, `seek`. Tracks the array, counters, sorted set, and "latest pivot/range/aux" views (precomputed lookup tables, so each step is O(1)).

## Player (`player.ts`)

State machine: idle, playing, paused, completed. Every cancel path bumps a run token and clears the timer, so a tick from a cancelled run cannot touch state. `load()` cancels first. At high speeds it advances several events per 16 ms tick. Exposes `subscribe`/`getSnapshot` for `useSyncExternalStore`.

## Limits

| Limit | Value | Basis |
| --- | --- | --- |
| UI array size | 2 to 200 | DOM bars; worst case 40,000 events in about 20 ms (measured in Node) |
| Engine input | 1,000 | n=1000 reversed bubble sort = 1,000,000 events in about 0.2 s; n=5000 ran out of a 2 GB heap |
| Value range in UI | −999 to 999 | readable bars |
| Counting sort range | 100,000 | memory grows with range |

Measured in Node on one sandbox machine, not in browsers. A Web Worker was not added because generation at the UI cap is tiny.

## Rendering

`Bars` is presentation only. State is shown by color and by pattern (stripes, dots, lines) plus a text status line, so color is never the only cue.

## Learning and persistence

Comparison uses a single clock with an independent reversible timeline per lane. A finished lane stays at its final frame while other lanes advance. Sampling in measureEngine times event generation after warmup. This includes recording costs and excludes rendering. Search builds typed probe events with reversible state.

Graph traces preserve the order, selected edges and labels of each frame. A* uses a lower bound from the minimum edge weight per absolute ID difference. Data structures replay a bounded history on each render so undo needs no mutable shared instance. DP tables retain one reason per cell and reveal a prefix. The complexity text describes operations excluding trace copies, history replay, UI rendering and validation. Limits are ten nodes and 24 edges, 40 operations, Fibonacci index or amount 40, ten denominations and 12 letters per sequence.

Account pages read the session on the server. Route handlers delegate to owner-scoped Prisma services. Server modules initialize only when configured. The lesson catalog supplies immutable slug forms for saved progress. Visiting Account applies stored theme and playback defaults to the browser tab. The library saves input and setup, not playback position.
