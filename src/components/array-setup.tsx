"use client";

import { RotateCcw, Shuffle } from "lucide-react";
import { useId, useState } from "react";
import { ARRAY_KINDS, generateArray, shuffled, type ArrayKind } from "@/lib/arrays/generators";
import { MAX_ARRAY_SIZE, MAX_VALUE, MIN_ARRAY_SIZE, MIN_VALUE } from "@/lib/arrays/limits";
import { parseCustomArray } from "@/lib/arrays/parse";
import { newSeed } from "@/lib/arrays/random";

export const btn =
  "inline-flex h-10 items-center justify-center gap-2 rounded-md border border-line bg-surface px-3 text-sm font-medium hover:bg-surface-2 disabled:cursor-not-allowed disabled:opacity-50";
export const field = "h-10 rounded-md border border-line bg-surface px-2 text-sm";

interface Props {
  /** The array shown on first render (must match what the parent holds). */
  initial: readonly number[];
  /** Called whenever the user produces a new array. Never called with invalid input. */
  onChange: (values: number[]) => void;
  /** Preset kinds offered in the dropdown. Defaults to the sorting presets. */
  kinds?: ReadonlyArray<{ id: ArrayKind; label: string }>;
  /** Which preset is selected at first. */
  initialKind?: ArrayKind;
  /** Replace the section heading (default "Input array"). */
  title?: string;
  className?: string;
}

/** Array source controls: preset kinds, size, shuffle, reset, and validated custom input. */
export function ArraySetup({ initial, onChange, kinds = ARRAY_KINDS, initialKind = "random", title = "Input array", className = "" }: Props) {
  const ids = { kind: useId(), size: useId(), custom: useId(), err: useId() };
  const [kind, setKind] = useState<ArrayKind>(initialKind);
  const [size, setSize] = useState(initial.length);
  const [origin, setOrigin] = useState<number[]>([...initial]);
  const [current, setCurrent] = useState<number[]>([...initial]);
  const [text, setText] = useState("");
  const [error, setError] = useState<string | null>(null);

  function emit(values: number[], newOrigin: boolean) {
    if (newOrigin) setOrigin(values);
    setCurrent(values);
    onChange(values);
  }
  function regenerate(k: ArrayKind, n: number) {
    setError(null);
    emit(generateArray(k, n, newSeed()), true);
  }
  function submit(e: React.FormEvent) {
    e.preventDefault();
    const r = parseCustomArray(text);
    if (!r.ok) {
      setError(r.error);
      return;
    }
    setError(null);
    setSize(r.values.length);
    emit(r.values, true);
  }

  return (
    <section aria-labelledby={`${ids.kind}-h`} className={`space-y-4 rounded-lg border border-line bg-surface p-4 ${className}`}>
      <h2 id={`${ids.kind}-h`} className="text-lg font-semibold">
        {title}
      </h2>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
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
            {kinds.map((k) => (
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
        <div className="flex flex-wrap items-end gap-2 lg:col-span-2">
          <button type="button" className={btn} onClick={() => regenerate(kind, size)}>
            <RotateCcw aria-hidden className="h-4 w-4" /> New array
          </button>
          <button type="button" className={btn} onClick={() => emit(shuffled(current, newSeed()), false)}>
            <Shuffle aria-hidden className="h-4 w-4" /> Shuffle
          </button>
          <button type="button" className={btn} onClick={() => emit(origin, false)} disabled={current === origin}>
            Reset array
          </button>
        </div>
      </div>

      <form onSubmit={submit} className="space-y-1" noValidate>
        <label htmlFor={ids.custom} className="text-sm font-medium">
          Custom array
        </label>
        <div className="flex flex-wrap gap-2">
          <input
            id={ids.custom}
            type="text"
            autoComplete="off"
            spellCheck={false}
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder="e.g. 5, 3, -8, 12, 3"
            aria-invalid={error ? true : undefined}
            aria-describedby={`${ids.err}-hint${error ? ` ${ids.err}` : ""}`}
            className={`${field} min-w-0 flex-1 font-mono`}
          />
          <button type="submit" className={btn}>
            Use these values
          </button>
        </div>
        <p id={`${ids.err}-hint`} className="text-xs text-muted">
          Whole numbers from {MIN_VALUE} to {MAX_VALUE}, separated by commas or spaces. {MIN_ARRAY_SIZE} to {MAX_ARRAY_SIZE} values.
        </p>
        {error && (
          <p id={ids.err} role="alert" className="text-sm font-medium text-danger">
            {error}
          </p>
        )}
      </form>
    </section>
  );
}
