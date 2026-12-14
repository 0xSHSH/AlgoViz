"use client";
import {Library} from "../library";

import { ArrowDownAZ, Pause, Play, SkipBack, SkipForward, StepBack, StepForward } from "lucide-react";
import { useEffect, useId, useMemo, useRef, useState, useSyncExternalStore } from "react";
import { generateArray, SEARCH_ARRAY_KINDS } from "@/lib/arrays/generators";
import { MAX_VALUE, MIN_VALUE } from "@/lib/arrays/limits";
import { createRng, newSeed, randomInt } from "@/lib/arrays/random";
import { SPEEDS } from "@/lib/engine/player";
import { Playback } from "@/lib/playback/playback";
import { firstUnsortedIndex } from "@/lib/search/algorithms";
import { getSearchAlgorithm, runSearch, SEARCH_ALGORITHMS } from "@/lib/search/registry";
import { SearchTimeline } from "@/lib/search/timeline";
import type { SearchAlgorithmId } from "@/lib/search/types";
import { ArraySetup, btn, field } from "../array-setup";
import { Badge, ComplexityTable, Pseudocode } from "../visualizer/algorithm-info";
import { CellLegend, SearchCells } from "./search-cells";

const INITIAL_SIZE = 16;
const INITIAL_SEED = 31;

type Prepared = { timeline: SearchTimeline; error: string | null };

/** Builds the timeline, or an empty one plus a readable reason if the input is not allowed. */
function prepare(algo: SearchAlgorithmId, values: readonly number[], target: number | null): Prepared {
  if (target === null) return { timeline: new SearchTimeline(values, 0, []), error: null };
  try {
    return { timeline: new SearchTimeline(values, target, runSearch(algo, values, target)), error: null };
  } catch (e) {
    return { timeline: new SearchTimeline(values, target, []), error: e instanceof Error ? e.message : "Could not run the search." };
  }
}

function parseTarget(text: string): { value: number | null; error: string | null } {
  const t = text.trim();
  if (t === "") return { value: null, error: "Enter a target number." };
  if (!/^[+-]?\d+$/.test(t)) return { value: null, error: `"${t.length > 12 ? t.slice(0, 12) + "…" : t}" is not a whole number.` };
  const n = Number(t);
  if (n < MIN_VALUE || n > MAX_VALUE) return { value: null, error: `The target must be between ${MIN_VALUE} and ${MAX_VALUE}.` };
  return { value: n, error: null };
}

export function SearchVisualizer({ initialAlgorithm }: { initialAlgorithm: SearchAlgorithmId }) {
  const uid = useId();
  const [algo, setAlgo] = useState<SearchAlgorithmId>(initialAlgorithm);
  const [revision,bump]=useState(0);
  const [base, setBase] = useState<number[]>(() => generateArray("sorted", INITIAL_SIZE, INITIAL_SEED));
  const [targetText, setTargetText] = useState<string>(() => String(generateArray("sorted", INITIAL_SIZE, INITIAL_SEED)[9]));
  const parsed = parseTarget(targetText);

  const prepared = useMemo(() => prepare(algo, base, parsed.value), [algo, base, parsed.value]);

  const [player] = useState(() => new Playback(prepared.timeline, (c) => c.view()));
  const snap = useSyncExternalStore(player.subscribe, player.getSnapshot, player.getSnapshot);
  useEffect(()=>{const speed=Number(sessionStorage.getItem("av-speed"));if(SPEEDS.some(s=>s===speed)) player.setSpeed(speed)},[player]);
  useEffect(() => () => player.dispose(), [player]);

  const loadedFor = useRef(prepared);
  useEffect(() => {
    if (loadedFor.current === prepared) return;
    loadedFor.current = prepared;
    player.load(prepared.timeline); // cancels any run in progress
  }, [prepared, player]);

  const info = getSearchAlgorithm(algo);
  const unsortedAt = info.requiresSorted ? firstUnsortedIndex(base) : -1;
  const { status, position, total, view } = snap;
  const playing = status === "playing";
  const targetPresent = parsed.value !== null && base.includes(parsed.value);
  const inputError = parsed.error ?? (unsortedAt !== -1 ? prepared.error : null);

  function pickFromArray() {
    const rng = createRng(newSeed());
    setTargetText(String(base[randomInt(rng, 0, base.length - 1)]));
  }
  function pickMissing() {
    const have = new Set(base);
    const rng = createRng(newSeed());
    for (let i = 0; i < 200; i++) {
      const c = randomInt(rng, -50, 150);
      if (!have.has(c)) return setTargetText(String(c));
    }
    setTargetText(String(MAX_VALUE));
  }

  return (
    <div className="space-y-6">
      <Library setup={{name:"",module:"SEARCH",config:{values:base,speed:snap.speed,algorithm:algo,target:targetText.trim()?Number(targetText):NaN}}}
        load={(values,item)=>{player.pause();setBase(values);bump(n=>n+1);
          if(item?.module==="SEARCH"){player.setSpeed(item.config.speed);setAlgo(item.config.algorithm);setTargetText(String(item.config.target))}
        }} />
      <section aria-labelledby={`${uid}-algo-h`} className="space-y-4 rounded-lg border border-line bg-surface p-4">
        <h2 id={`${uid}-algo-h`} className="text-lg font-semibold">
          Search setup
        </h2>
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="flex flex-col gap-1">
            <label htmlFor={`${uid}-algo`} className="text-sm font-medium">
              Algorithm
            </label>
            <select id={`${uid}-algo`} className={field} value={algo} onChange={(e) => setAlgo(e.target.value as SearchAlgorithmId)}>
              {SEARCH_ALGORITHMS.map((a) => (
                <option key={a.id} value={a.id}>
                  {a.name}
                </option>
              ))}
            </select>
          </div>
          <div className="flex flex-col gap-1">
            <label htmlFor={`${uid}-target`} className="text-sm font-medium">
              Target value
            </label>
            <div className="flex flex-wrap gap-2">
              <input
                id={`${uid}-target`}
                type="text"
                inputMode="numeric"
                autoComplete="off"
                value={targetText}
                onChange={(e) => setTargetText(e.target.value)}
                aria-invalid={parsed.error ? true : undefined}
                aria-describedby={parsed.error ? `${uid}-target-err` : undefined}
                className={`${field} w-28 font-mono`}
              />
              <button type="button" className={btn} onClick={pickFromArray}>
                Pick a value in the array
              </button>
              <button type="button" className={btn} onClick={pickMissing}>
                Pick a missing value
              </button>
            </div>
            {parsed.error && (
              <p id={`${uid}-target-err`} role="alert" className="text-sm font-medium text-danger">
                {parsed.error}
              </p>
            )}
            {!parsed.error && (
              <p className="text-xs text-muted" data-testid="target-hint">
                {targetPresent ? "This value is in the array." : "This value is not in the array, so the search will end with “not found”."}
              </p>
            )}
          </div>
        </div>
      </section>

      <ArraySetup key={revision} initial={base} onChange={setBase} kinds={SEARCH_ARRAY_KINDS} initialKind="sorted" title="Array to search" />

      {unsortedAt !== -1 && (
        <div role="alert" data-testid="unsorted-alert" className="flex flex-wrap items-center gap-3 rounded-md border border-danger px-3 py-2 text-sm text-danger">
          <span>
            Binary search needs a sorted array. Entry {unsortedAt + 1} ({base[unsortedAt]}) is smaller than entry {unsortedAt} ({base[unsortedAt - 1]}).
          </span>
          <button type="button" className={`${btn} text-fg`} onClick={() => setBase([...base].sort((a, b) => a - b))}>
            <ArrowDownAZ aria-hidden className="h-4 w-4" /> Sort the array
          </button>
        </div>
      )}

      <section aria-labelledby={`${uid}-viz-h`} className="space-y-3">
        <h2 id={`${uid}-viz-h`} className="sr-only">
          Visualization
        </h2>
        <SearchCells view={view} />
        <p role="status" aria-live={playing ? "off" : "polite"} data-testid="status" className="min-h-12 rounded-md border border-line bg-surface-2 px-3 py-2 text-sm">
          {inputError ? "Fix the input above to run the search." : view.description}
        </p>

        <div role="toolbar" aria-label="Playback controls" className="flex flex-wrap items-center gap-2">
          <button type="button" className={btn} onClick={() => player.restart()} disabled={position === 0} aria-label="Restart">
            <SkipBack aria-hidden className="h-4 w-4" /> <span className="hidden sm:inline">Restart</span>
          </button>
          <button type="button" className={btn} onClick={() => player.stepBackward()} disabled={position === 0} aria-label="Step backward">
            <StepBack aria-hidden className="h-4 w-4" />
          </button>
          <button
            type="button"
            className={`${btn} min-w-28 !bg-accent !text-accent-fg`}
            onClick={() => player.toggle()}
            disabled={total === 0}
            aria-label={playing ? "Pause" : status === "paused" ? "Resume" : status === "completed" ? "Replay" : "Play"}
          >
            {playing ? <Pause aria-hidden className="h-4 w-4" /> : <Play aria-hidden className="h-4 w-4" />}
            {playing ? "Pause" : status === "paused" ? "Resume" : status === "completed" ? "Replay" : "Play"}
          </button>
          <button type="button" className={btn} onClick={() => player.stepForward()} disabled={position >= total} aria-label="Step forward">
            <StepForward aria-hidden className="h-4 w-4" />
          </button>
          <button type="button" className={btn} onClick={() => player.skipToEnd()} disabled={position >= total} aria-label="Skip to end">
            <SkipForward aria-hidden className="h-4 w-4" /> <span className="hidden sm:inline">Skip to end</span>
          </button>
          <div className="ml-auto flex items-center gap-2">
            <label htmlFor={`${uid}-speed`} className="text-sm font-medium">
              Speed
            </label>
            <select id={`${uid}-speed`} className={field} value={snap.speed} onChange={(e) => player.setSpeed(Number(e.target.value))}>
              {SPEEDS.map((s) => (
                <option key={s} value={s}>
                  {s}×
                </option>
              ))}
            </select>
          </div>
        </div>
        <div className="flex items-center gap-3">
          <label htmlFor={`${uid}-scrub`} className="whitespace-nowrap text-sm font-medium">
            Step <span data-testid="step-counter">{position}</span> of {total}
          </label>
          <input
            id={`${uid}-scrub`}
            type="range"
            min={0}
            max={total}
            value={position}
            disabled={total === 0}
            onChange={(e) => player.seek(Number(e.target.value))}
            className="h-10 w-full accent-[var(--accent)]"
          />
        </div>
      </section>

      <section aria-labelledby={`${uid}-res-h`} className="grid gap-4 lg:grid-cols-[2fr_3fr]">
        <div className="rounded-lg border border-line bg-surface p-4">
          <h2 id={`${uid}-res-h`} className="mb-2 text-lg font-semibold">
            Progress and result
          </h2>
          <dl className="grid grid-cols-3 gap-3 text-sm">
            <div>
              <dt className="text-muted">Comparisons</dt>
              <dd className="text-2xl font-semibold tabular-nums" data-testid="stat-comparisons">{view.comparisons}</dd>
            </div>
            <div>
              <dt className="text-muted">Current index</dt>
              <dd className="text-2xl font-semibold tabular-nums" data-testid="stat-index">{view.current === null ? "–" : view.current}</dd>
            </div>
            <div>
              <dt className="text-muted">Window</dt>
              <dd className="text-2xl font-semibold tabular-nums" data-testid="stat-window">
                {view.range ? `${view.range.lo}–${view.range.hi}` : "–"}
              </dd>
            </div>
          </dl>
          <p className="mt-3 text-sm font-medium" data-testid="result" aria-live="polite">
            {view.result === null
              ? "Result: not finished yet."
              : view.result.found
                ? `Found ${view.target} at index ${view.result.index} after ${view.comparisons} comparison${view.comparisons === 1 ? "" : "s"}.`
                : `${view.target} was not found after ${view.comparisons} comparison${view.comparisons === 1 ? "" : "s"}.`}
          </p>
          <p className="mt-2 text-xs text-muted">{info.notes}</p>
        </div>
        <div className="rounded-lg border border-line bg-surface p-4">
          <h2 className="mb-2 text-lg font-semibold">Legend</h2>
          <CellLegend />
          <details className="mt-3 text-sm">
            <summary className="cursor-pointer font-medium">Show the array as text</summary>
            <p className="mt-2 break-words font-mono text-xs">{base.join(", ")}</p>
          </details>
        </div>
      </section>

      <section aria-labelledby={`${uid}-info-h`} className="space-y-4 rounded-lg border border-line bg-surface p-4">
        <h2 id={`${uid}-info-h`} className="text-xl font-semibold">
          {info.name}
        </h2>
        <div className="flex flex-wrap gap-2">
          <Badge tone={info.requiresSorted ? "no" : "yes"}>{info.requiresSorted ? "Needs a sorted array" : "Works on any array"}</Badge>
          <Badge tone="neutral">Does not change the array</Badge>
        </div>
        <p className="leading-relaxed">{info.summary}</p>
        <div className="grid gap-4 md:grid-cols-2">
          <div className="min-w-0">
            <h3 className="mb-1 font-semibold">Complexity</h3>
            <ComplexityTable info={info} />
          </div>
          <div className="min-w-0">
            <h3 className="mb-1 font-semibold">Pseudocode</h3>
            <Pseudocode lines={info.pseudocode} />
          </div>
        </div>
        <p className="text-sm text-muted">
          <strong className="text-fg">Input requirements:</strong> {info.prerequisites}
        </p>
        <p className="text-sm text-muted">
          n is the array length. Complexity describes how the number of comparisons grows; Binary Search is only valid because the array is sorted.
        </p>
      </section>
    </div>
  );
}
