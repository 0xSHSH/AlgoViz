"use client";
import {Library} from "../library";

import { Pause, Play, SkipBack, SkipForward, StepBack, StepForward } from "lucide-react";
import { useEffect, useId, useMemo, useRef, useState, useSyncExternalStore } from "react";
import { generateArray } from "@/lib/arrays/generators";
import { buildLanes, growthRatios, laneName, MAX_LANES, MIN_LANES, measureEngine, totalsOf, type Timing } from "@/lib/engine/compare";
import { ComparisonPlayer } from "@/lib/engine/comparison-player";
import { SPEEDS } from "@/lib/engine/player";
import { ALGORITHMS, getAlgorithm } from "@/lib/engine/registry";
import type { AlgorithmId } from "@/lib/engine/types";
import { ArraySetup, btn, field } from "../array-setup";
import { Bars } from "../visualizer/bars";

const INITIAL_SIZE = 20;
const INITIAL_SEED = 77;
const DEFAULT_IDS: AlgorithmId[] = ["bubble", "merge"];

function fmtMs(ms: number): string {
  if (!Number.isFinite(ms)) return "n/a";
  return ms < 1 ? `${ms.toFixed(3)} ms` : `${ms.toFixed(2)} ms`;
}

export function CompareWorkspace() {
  const uid = useId();
  const [ids, setIds] = useState<AlgorithmId[]>(DEFAULT_IDS);
  const [revision,bump]=useState(0);
  const [base, setBase] = useState<number[]>(() => generateArray("random", INITIAL_SIZE, INITIAL_SEED));
  const lanes = useMemo(() => buildLanes(ids, base), [ids, base]);

  const [player] = useState(() => {
    const p = new ComparisonPlayer();
    p.load(base, lanes);
    return p;
  });
  const snap = useSyncExternalStore(player.subscribe, player.getSnapshot, player.getSnapshot);
  useEffect(()=>{const speed=Number(sessionStorage.getItem("av-speed"));if(SPEEDS.some(s=>s===speed)) player.setSpeed(speed)},[player]);
  useEffect(() => () => player.dispose(), [player]);

  // Reload whenever the selection or array changes. load() cancels any run in progress.
  const loadedFor = useRef(lanes);
  useEffect(() => {
    if (loadedFor.current === lanes) return;
    loadedFor.current = lanes;
    player.load(base, lanes);
  }, [lanes, base, player]);

  // Engine timing runs after mount (never during render) so it cannot cause hydration mismatches,
  // and it is scheduled outside animation ticks.
  const [timing, setTiming] = useState<{ lanes: unknown; byId: Partial<Record<AlgorithmId, Timing>> } | null>(null);
  useEffect(() => {
    let cancelled = false;
    const handle = setTimeout(() => {
      const byId: Partial<Record<AlgorithmId, Timing>> = {};
      for (const lane of lanes) {
        if (cancelled) return;
        if (!lane.error) byId[lane.id] = measureEngine(lane.id, base, { runs: 5, warmup: 1 });
      }
      if (!cancelled) setTiming({ lanes, byId });
    }, 0);
    return () => {
      cancelled = true;
      clearTimeout(handle);
    };
  }, [lanes, base]);
  const timings = timing && timing.lanes === lanes ? timing.byId : null;

  function toggle(id: AlgorithmId, checked: boolean) {
    setIds((prev) => {
      const next = checked ? [...prev, id] : prev.filter((x) => x !== id);
      if (next.length < MIN_LANES || next.length > MAX_LANES) return prev;
      return ALGORITHMS.map((a) => a.id).filter((x) => next.includes(x)); // keep the guide's order
    });
  }

  const { status, t, maxSteps } = snap;
  const playing = status === "playing";
  const n = base.length;
  const finishedCount = snap.lanes.filter((l) => l.finished).length;
  const totals = lanes.map((l) => ({ lane: l, totals: totalsOf(l.events), info: getAlgorithm(l.id) }));

  return (
    <div className="space-y-6">
      <Library setup={{name:"",module:"COMPARE",config:{values:base,speed:snap.speed,algorithms:ids}}}
        load={(values,item)=>{player.pause();setBase(values);bump(n=>n+1);
          if(item?.module==="COMPARE"){player.setSpeed(item.config.speed);setIds(item.config.algorithms as AlgorithmId[])}
        }} />
      <fieldset className="rounded-lg border border-line bg-surface p-4">
        <legend className="px-1 text-lg font-semibold">Algorithms to compare</legend>
        <p id={`${uid}-pick-hint`} className="mb-3 text-sm text-muted" data-testid="pick-hint">
          Selected {ids.length} of {MAX_LANES} allowed (at least {MIN_LANES} required). Every selected algorithm runs on the same array.
        </p>
        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-5">
          {ALGORITHMS.map((a) => {
            const checked = ids.includes(a.id);
            const disabled = (checked && ids.length <= MIN_LANES) || (!checked && ids.length >= MAX_LANES);
            return (
              <label
                key={a.id}
                className={`flex min-h-10 items-center gap-2 rounded-md border px-3 text-sm ${checked ? "border-accent bg-surface-2" : "border-line"} ${
                  disabled ? "opacity-60" : "cursor-pointer"
                }`}
              >
                <input
                  type="checkbox"
                  checked={checked}
                  disabled={disabled}
                  aria-describedby={`${uid}-pick-hint`}
                  onChange={(e) => toggle(a.id, e.target.checked)}
                  className="h-4 w-4 accent-[var(--accent)]"
                />
                {a.name}
              </label>
            );
          })}
        </div>
      </fieldset>

      <ArraySetup key={revision} initial={base} onChange={setBase} />

      <section aria-labelledby={`${uid}-play-h`} className="space-y-3">
        <h2 id={`${uid}-play-h`} className="sr-only">
          Playback
        </h2>
        <div role="toolbar" aria-label="Playback controls for all algorithms" className="flex flex-wrap items-center gap-2">
          <button type="button" className={btn} onClick={() => player.restart()} disabled={t === 0} aria-label="Restart all">
            <SkipBack aria-hidden className="h-4 w-4" /> <span className="hidden sm:inline">Restart</span>
          </button>
          <button type="button" className={btn} onClick={() => player.stepBackward()} disabled={t === 0} aria-label="Step all backward">
            <StepBack aria-hidden className="h-4 w-4" />
          </button>
          <button
            type="button"
            className={`${btn} min-w-28 !bg-accent !text-accent-fg`}
            onClick={() => player.toggle()}
            disabled={maxSteps === 0}
            aria-label={playing ? "Pause all" : status === "paused" ? "Resume all" : status === "completed" ? "Replay all" : "Play all"}
          >
            {playing ? <Pause aria-hidden className="h-4 w-4" /> : <Play aria-hidden className="h-4 w-4" />}
            {playing ? "Pause" : status === "paused" ? "Resume" : status === "completed" ? "Replay" : "Play"}
          </button>
          <button type="button" className={btn} onClick={() => player.stepForward()} disabled={t >= maxSteps} aria-label="Step all forward">
            <StepForward aria-hidden className="h-4 w-4" />
          </button>
          <button type="button" className={btn} onClick={() => player.skipToEnd()} disabled={t >= maxSteps} aria-label="Skip all to end">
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
            Step <span data-testid="shared-step">{t}</span> of {maxSteps}
          </label>
          <input
            id={`${uid}-scrub`}
            type="range"
            min={0}
            max={maxSteps}
            value={t}
            disabled={maxSteps === 0}
            onChange={(e) => player.seek(Number(e.target.value))}
            className="h-10 w-full accent-[var(--accent)]"
          />
        </div>
        <p
          role="status"
          aria-live={playing ? "off" : "polite"}
          data-testid="shared-status"
          className="rounded-md border border-line bg-surface-2 px-3 py-2 text-sm"
        >
          {finishedCount} of {snap.lanes.length} algorithms finished. Algorithms with fewer steps stop at their own end while the others continue.
          <span className="ml-1 text-muted">
            Animation time so far: <span data-testid="animation-time">{(snap.animationMs / 1000).toFixed(2)} s</span> (includes rendering; see notes below).
          </span>
        </p>
      </section>

      <section aria-labelledby={`${uid}-lanes-h`}>
        <h2 id={`${uid}-lanes-h`} className="sr-only">
          Visualizations
        </h2>
        <div className="grid gap-4 md:grid-cols-2">
          {snap.lanes.map((lane, i) => {
            const info = getAlgorithm(lane.id);
            const s = lane.snapshot;
            const err = lanes[i]?.error;
            return (
              <article
                key={lane.id}
                data-testid={`lane-${lane.id}`}
                aria-labelledby={`${uid}-${lane.id}-h`}
                className="min-w-0 space-y-2 rounded-lg border border-line bg-surface p-3"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h3 id={`${uid}-${lane.id}-h`} className="font-semibold">
                    {info.name}
                  </h3>
                  <span data-testid={`lane-${lane.id}-state`} className="rounded-full border border-line px-2 py-0.5 text-xs font-medium">
                    {lane.finished ? "Finished" : s.total === 0 ? "No steps" : "Running"}
                  </span>
                </div>
                <Bars values={s.values} scaleFrom={s.initial} highlights={s.highlights} sorted={s.sorted} done={s.done} heightClass="h-36 sm:h-44" />
                {err && (
                  <p role="alert" className="text-sm text-danger">
                    {err}
                  </p>
                )}
                <p className="min-h-10 text-xs text-muted" data-testid={`lane-${lane.id}-desc`}>
                  {s.description}
                </p>
                <dl className="grid grid-cols-3 gap-2 text-xs sm:grid-cols-5">
                  {(
                    [
                      ["Step", `${s.position}/${s.total}`],
                      ["Comparisons", s.stats.comparisons],
                      ["Swaps", s.stats.swaps],
                      ["Writes", s.stats.writes],
                      ["Reads", s.stats.reads],
                    ] as const
                  ).map(([k, v]) => (
                    <div key={k}>
                      <dt className="text-muted">{k}</dt>
                      <dd className="text-base font-semibold tabular-nums" data-testid={`lane-${lane.id}-${k.toLowerCase()}`}>
                        {v}
                      </dd>
                    </div>
                  ))}
                </dl>
              </article>
            );
          })}
        </div>
      </section>

      <section aria-labelledby={`${uid}-res-h`} className="space-y-3 rounded-lg border border-line bg-surface p-4">
        <h2 id={`${uid}-res-h`} className="text-lg font-semibold">
          Results for the full run ({n} elements)
        </h2>
        <div className="overflow-x-auto rounded-md border border-line">
          <table className="w-full min-w-[40rem] border-collapse text-sm" data-testid="results-table">
            <caption className="sr-only">Operation counts and engine time for each algorithm over the complete run</caption>
            <thead className="bg-surface-2 text-left">
              <tr>
                <th scope="col" className="p-2">Algorithm</th>
                <th scope="col" className="p-2">Steps</th>
                <th scope="col" className="p-2">Comparisons</th>
                <th scope="col" className="p-2">Swaps</th>
                <th scope="col" className="p-2">Writes</th>
                <th scope="col" className="p-2">Reads</th>
                <th scope="col" className="p-2">Engine time (median)</th>
              </tr>
            </thead>
            <tbody>
              {totals.map(({ lane, totals: tt }) => {
                const tm = timings?.[lane.id];
                return (
                  <tr key={lane.id} className="border-t border-line" data-testid={`result-${lane.id}`}>
                    <th scope="row" className="p-2 text-left font-medium">
                      {laneName(lane.id)}
                    </th>
                    <td className="p-2 tabular-nums" data-testid={`result-${lane.id}-steps`}>{tt.steps}</td>
                    <td className="p-2 tabular-nums" data-testid={`result-${lane.id}-comparisons`}>{tt.comparisons}</td>
                    <td className="p-2 tabular-nums" data-testid={`result-${lane.id}-swaps`}>{tt.swaps}</td>
                    <td className="p-2 tabular-nums" data-testid={`result-${lane.id}-writes`}>{tt.writes}</td>
                    <td className="p-2 tabular-nums" data-testid={`result-${lane.id}-reads`}>{tt.reads}</td>
                    <td
                      className="p-2 tabular-nums"
                      data-testid={`result-${lane.id}-time`}
                      title={tm ? `min ${fmtMs(tm.minMs)}, max ${fmtMs(tm.maxMs)} over ${tm.runs} runs` : undefined}
                    >
                      {tm ? fmtMs(tm.medianMs) : "Measuring…"}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        <h3 className="pt-2 font-semibold">Theory versus what was counted</h3>
        <div className="overflow-x-auto rounded-md border border-line">
          <table className="w-full min-w-[44rem] border-collapse text-sm" data-testid="theory-table">
            <caption className="sr-only">Theoretical complexity next to observed operation counts</caption>
            <thead className="bg-surface-2 text-left">
              <tr>
                <th scope="col" className="p-2">Algorithm</th>
                <th scope="col" className="p-2">Best</th>
                <th scope="col" className="p-2">Average</th>
                <th scope="col" className="p-2">Worst</th>
                <th scope="col" className="p-2">Observed operations</th>
                <th scope="col" className="p-2">÷ n</th>
                <th scope="col" className="p-2">÷ n log₂ n</th>
                <th scope="col" className="p-2">÷ n²</th>
              </tr>
            </thead>
            <tbody>
              {totals.map(({ lane, totals: tt, info }) => {
                const g = growthRatios(tt.operations, n);
                return (
                  <tr key={lane.id} className="border-t border-line">
                    <th scope="row" className="p-2 text-left font-medium">
                      {info.name}
                    </th>
                    <td className="p-2 font-mono">{info.complexity.best}</td>
                    <td className="p-2 font-mono">{info.complexity.average}</td>
                    <td className="p-2 font-mono">{info.complexity.worst}</td>
                    <td className="p-2 tabular-nums" data-testid={`ops-${lane.id}`}>{tt.operations}</td>
                    <td className="p-2 tabular-nums">{g.perN.toFixed(2)}</td>
                    <td className="p-2 tabular-nums">{g.perNLogN.toFixed(2)}</td>
                    <td className="p-2 tabular-nums">{g.perNSquared.toFixed(3)}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        <div className="space-y-2 text-sm leading-relaxed text-muted" data-testid="notes">
          <p>
            <strong className="text-fg">Counts are exact; engine time is rough.</strong> Comparisons, swaps, writes and reads are counted from the
            algorithm&apos;s real execution. Engine time is the median of 5 timed runs (after 1 warm-up) of generating the step list. That includes the
            small cost of recording every step, so it is useful only as a rough, relative comparison on this device. It is not a rigorous benchmark.
          </p>
          <p>
            <strong className="text-fg">Animation time is not algorithm time.</strong> The animation clock above runs at the chosen playback speed and
            includes rendering, so it says nothing about how fast an algorithm is. An algorithm with fewer steps simply finishes sooner on screen.
          </p>
          <p>
            <strong className="text-fg">Theory describes growth, not a single run.</strong> Big-O notation hides constant factors, and one array size
            cannot prove a growth rate. The ÷ columns divide observed operations by n, n log₂ n and n². If one of them stays roughly steady as you
            change the array size, that is the growth the algorithm is showing. Counts across different algorithms are not directly comparable,
            because a swap, a write and a comparison do different amounts of real work.
          </p>
        </div>
      </section>
    </div>
  );
}
