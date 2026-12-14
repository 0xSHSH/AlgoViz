"use client";
import {Library} from "../library";

import { Pause, Play, RotateCcw, Shuffle, SkipBack, SkipForward, StepBack, StepForward } from "lucide-react";
import { useEffect, useId, useMemo, useRef, useState } from "react";
import { ARRAY_KINDS, generateArray, shuffled, type ArrayKind } from "@/lib/arrays/generators";
import { MAX_ARRAY_SIZE, MAX_VALUE, MIN_ARRAY_SIZE, MIN_VALUE } from "@/lib/arrays/limits";
import { parseCustomArray } from "@/lib/arrays/parse";
import { newSeed } from "@/lib/arrays/random";
import { SPEEDS } from "@/lib/engine/player";
import { ALGORITHMS, getAlgorithm, runAlgorithm } from "@/lib/engine/registry";
import type { AlgorithmId } from "@/lib/engine/types";
import { usePlayer } from "../use-player";
import { AlgorithmInfoPanel } from "./algorithm-info";
import { Bars, Legend } from "./bars";

const INITIAL_SIZE = 24;
// Fixed seed so the server-rendered and first client render match.
const INITIAL_SEED = 2026;

const btn =
  "inline-flex h-10 items-center justify-center gap-2 rounded-md border border-line bg-surface px-3 text-sm font-medium hover:bg-surface-2 disabled:cursor-not-allowed disabled:opacity-50";
const field = "h-10 rounded-md border border-line bg-surface px-2 text-sm";

function safeRun(id: AlgorithmId, values: readonly number[]) {
  try {
    return { events: runAlgorithm(id, values), error: null as string | null };
  } catch (e) {
    return { events: [], error: e instanceof Error ? e.message : "Could not run this algorithm." };
  }
}

export function SortVisualizer({ initialAlgorithm }: { initialAlgorithm: AlgorithmId }) {
  const ids = { algo: useId(), kind: useId(), size: useId(), custom: useId(), customErr: useId(), speed: useId(), step: useId() };

  const [algo, setAlgo] = useState<AlgorithmId>(initialAlgorithm);
  const [kind, setKind] = useState<ArrayKind>("random");
  const [size, setSize] = useState(INITIAL_SIZE);
  /** The array as first generated or entered; Reset returns to it after shuffles. */
  const [origin, setOrigin] = useState<number[]>(() => generateArray("random", INITIAL_SIZE, INITIAL_SEED));
  const [base, setBase] = useState<number[]>(origin);
  const [customText, setCustomText] = useState("");
  const [customError, setCustomError] = useState<string | null>(null);

  const first = useMemo(() => safeRun(initialAlgorithm, origin), []); // eslint-disable-line react-hooks/exhaustive-deps
  const [player, snap] = usePlayer(origin, first.events);
  useEffect(()=>{const speed=Number(sessionStorage.getItem("av-speed"));if(SPEEDS.some(s=>s===speed)) player.setSpeed(speed)},[player]);
  const [engineError, setEngineError] = useState<string | null>(first.error);

  // Re-run whenever the algorithm or the array changes. load() cancels any run in progress.
  const loaded = useRef<{ algo: AlgorithmId; base: number[] } | null>({ algo: initialAlgorithm, base: origin });
  useEffect(() => {
    if (loaded.current && loaded.current.algo === algo && loaded.current.base === base) return;
    loaded.current = { algo, base };
    const r = safeRun(algo, base);
    player.load(base, r.events);
    setEngineError(r.error);
  }, [algo, base, player]);

  const info = getAlgorithm(algo);
  const { status, position, total, stats, values, highlights, sorted, done, aux, description } = snap;
  const playing = status === "playing";

  function regenerate(nextKind: ArrayKind, nextSize: number) {
    const arr = generateArray(nextKind, nextSize, newSeed());
    setOrigin(arr);
    setBase(arr);
    setCustomError(null);
  }

  function onSubmitCustom(e: React.FormEvent) {
    e.preventDefault();
    const result = parseCustomArray(customText);
    if (!result.ok) {
      setCustomError(result.error);
      return;
    }
    setCustomError(null);
    setSize(result.values.length);
    setOrigin(result.values);
    setBase(result.values);
  }

  function onKeyDown(e: React.KeyboardEvent<HTMLDivElement>) {
    if (e.target !== e.currentTarget) return;
    if (e.key === " ") {
      e.preventDefault();
      player.toggle();
    } else if (e.key === "ArrowRight") {
      e.preventDefault();
      player.stepForward();
    } else if (e.key === "ArrowLeft") {
      e.preventDefault();
      player.stepBackward();
    }
  }

  return (
    <div className="space-y-6">
      <Library setup={{name:"",module:"SORT",config:{values:base,speed:snap.speed,algorithm:algo,arrayKind:kind}}}
        load={(values,item)=>{player.pause();setBase(values);setOrigin(values);setSize(values.length);setCustomText(values.join(", "));setCustomError(null);
          if(item?.module==="SORT"){player.setSpeed(item.config.speed);setAlgo(item.config.algorithm as AlgorithmId);setKind(item.config.arrayKind)}
        }} />
      {/* Array and algorithm controls */}
      <section aria-labelledby="setup-title" className="space-y-4 rounded-lg border border-line bg-surface p-4">
        <h2 id="setup-title" className="text-lg font-semibold">
          Setup
        </h2>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div className="flex flex-col gap-1">
            <label htmlFor={ids.algo} className="text-sm font-medium">
              Algorithm
            </label>
            <select id={ids.algo} className={field} value={algo} onChange={(e) => setAlgo(e.target.value as AlgorithmId)}>
              {ALGORITHMS.map((a) => (
                <option key={a.id} value={a.id}>
                  {a.name}
                </option>
              ))}
            </select>
          </div>
          <div className="flex flex-col gap-1">
            <label htmlFor={ids.kind} className="text-sm font-medium">
              Array type
            </label>
            <select
              id={ids.kind}
              className={field}
              value={kind}
              onChange={(e) => {
                const k = e.target.value as ArrayKind;
                setKind(k);
                regenerate(k, size);
              }}
            >
              {ARRAY_KINDS.map((k) => (
                <option key={k.id} value={k.id}>
                  {k.label}
                </option>
              ))}
            </select>
          </div>
          <div className="flex flex-col gap-1">
            <label htmlFor={ids.size} className="text-sm font-medium">
              Array size: <span data-testid="size-value">{size}</span>
            </label>
            <input
              id={ids.size}
              type="range"
              min={MIN_ARRAY_SIZE}
              max={MAX_ARRAY_SIZE}
              value={size}
              onChange={(e) => {
                const n = Number(e.target.value);
                setSize(n);
                regenerate(kind, n);
              }}
              className="h-10 w-full accent-[var(--accent)]"
            />
          </div>
          <div className="flex flex-wrap items-end gap-2">
            <button type="button" className={btn} onClick={() => regenerate(kind, size)}>
              <RotateCcw aria-hidden className="h-4 w-4" /> New array
            </button>
            <button type="button" className={btn} onClick={() => setBase(shuffled(base, newSeed()))}>
              <Shuffle aria-hidden className="h-4 w-4" /> Shuffle
            </button>
            <button type="button" className={btn} onClick={() => setBase(origin)} disabled={base === origin}>
              Reset array
            </button>
          </div>
        </div>

        <form onSubmit={onSubmitCustom} className="space-y-1" noValidate>
          <label htmlFor={ids.custom} className="text-sm font-medium">
            Custom array
          </label>
          <div className="flex flex-wrap gap-2">
            <input
              id={ids.custom}
              type="text"
              inputMode="text"
              autoComplete="off"
              spellCheck={false}
              value={customText}
              onChange={(e) => setCustomText(e.target.value)}
              placeholder="e.g. 5, 3, -8, 12, 3"
              aria-invalid={customError ? true : undefined}
              aria-describedby={`${ids.customErr}-hint${customError ? ` ${ids.customErr}` : ""}`}
              className={`${field} min-w-0 flex-1 font-mono`}
            />
            <button type="submit" className={btn}>
              Use these values
            </button>
          </div>
          <p id={`${ids.customErr}-hint`} className="text-xs text-muted">
            Whole numbers from {MIN_VALUE} to {MAX_VALUE}, separated by commas or spaces. {MIN_ARRAY_SIZE} to {MAX_ARRAY_SIZE} values.
          </p>
          {customError && (
            <p id={ids.customErr} role="alert" className="text-sm font-medium text-danger">
              {customError}
            </p>
          )}
        </form>
      </section>

      {/* Visualization */}
      <section aria-labelledby="viz-title" className="space-y-3">
        <h2 id="viz-title" className="sr-only">
          Visualization
        </h2>
        <div
          tabIndex={0}
          role="group"
          aria-label="Visualization. Press Space to play or pause, Left and Right arrows to step."
          aria-keyshortcuts="Space ArrowLeft ArrowRight"
          onKeyDown={onKeyDown}
          className="space-y-3 rounded-lg outline-offset-4"
          data-testid="viz"
        >
          <Bars values={values} scaleFrom={snap.initial} highlights={highlights} sorted={sorted} done={done} />
          <p
            data-testid="status"
            className="min-h-12 rounded-md border border-line bg-surface-2 px-3 py-2 text-sm"
            role="status"
            aria-live={playing ? "off" : "polite"}
          >
            {description}
          </p>
        </div>

        {engineError && (
          <p role="alert" className="rounded-md border border-danger px-3 py-2 text-sm text-danger">
            {engineError}
          </p>
        )}

        {/* Playback */}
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
            <label htmlFor={ids.speed} className="text-sm font-medium">
              Speed
            </label>
            <select id={ids.speed} className={field} value={snap.speed} onChange={(e) => player.setSpeed(Number(e.target.value))}>
              {SPEEDS.map((s) => (
                <option key={s} value={s}>
                  {s}×
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <label htmlFor={ids.step} className="whitespace-nowrap text-sm font-medium">
            Step <span data-testid="step-counter">{position}</span> of {total}
          </label>
          <input
            id={ids.step}
            type="range"
            min={0}
            max={total}
            value={position}
            onChange={(e) => player.seek(Number(e.target.value))}
            disabled={total === 0}
            className="h-10 w-full accent-[var(--accent)]"
          />
        </div>
      </section>

      {/* Counters and legend */}
      <section aria-labelledby="stats-title" className="grid gap-4 lg:grid-cols-[2fr_3fr]">
        <div className="rounded-lg border border-line bg-surface p-4">
          <h2 id="stats-title" className="mb-2 text-lg font-semibold">
            Operations so far
          </h2>
          <dl className="grid grid-cols-2 gap-x-4 gap-y-2 text-sm sm:grid-cols-4">
            {(
              [
                ["Comparisons", stats.comparisons],
                ["Swaps", stats.swaps],
                ["Writes", stats.writes],
                ["Reads", stats.reads],
              ] as const
            ).map(([label, n]) => (
              <div key={label}>
                <dt className="text-muted">{label}</dt>
                <dd className="text-2xl font-semibold tabular-nums" data-testid={`stat-${label.toLowerCase()}`}>
                  {n}
                </dd>
              </div>
            ))}
          </dl>
          <p className="mt-3 text-xs text-muted">{info.operationsNote}</p>
          {aux && (
            <div className="mt-3 text-xs">
              <p className="font-medium">{aux.name}</p>
              <p className="break-words font-mono text-muted">[{aux.values.slice(0, 60).join(", ")}{aux.values.length > 60 ? ", …" : ""}]</p>
            </div>
          )}
        </div>
        <div className="rounded-lg border border-line bg-surface p-4">
          <h2 className="mb-2 text-lg font-semibold">Legend</h2>
          <Legend />
          <details className="mt-3 text-sm">
            <summary className="cursor-pointer font-medium">Show the current values as text</summary>
            <p className="mt-2 break-words font-mono text-xs" data-testid="values-text">
              {values.join(", ")}
            </p>
          </details>
        </div>
      </section>

      <AlgorithmInfoPanel info={info} />
    </div>
  );
}
