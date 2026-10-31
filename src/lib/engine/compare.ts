import { getAlgorithm, runAlgorithm } from "./registry";
import type { Stats } from "./timeline";
import type { AlgorithmId, SortEvent } from "./types";

export const MIN_LANES = 2;
export const MAX_LANES = 4;

export interface LaneRun {
  id: AlgorithmId;
  events: SortEvent[];
  /** Set if the algorithm rejected the input; the lane then has no events. */
  error: string | null;
}

export interface RunTotals extends Stats {
  steps: number;
  /** comparisons + swaps + writes + reads */
  operations: number;
}

/** Counts every operation in a full run without replaying it. */
export function totalsOf(events: readonly SortEvent[]): RunTotals {
  const t: RunTotals = { comparisons: 0, swaps: 0, writes: 0, reads: 0, steps: events.length, operations: 0 };
  for (const e of events) {
    if (e.type === "compare") t.comparisons++;
    else if (e.type === "swap") t.swaps++;
    else if (e.type === "write") t.writes++;
    else if (e.type === "read") t.reads++;
  }
  t.operations = t.comparisons + t.swaps + t.writes + t.reads;
  return t;
}

/** Runs every algorithm on the exact same input. The input is never mutated. */
export function buildLanes(ids: readonly AlgorithmId[], input: readonly number[]): LaneRun[] {
  return ids.map((id) => {
    try {
      return { id, events: runAlgorithm(id, input), error: null };
    } catch (e) {
      return { id, events: [], error: e instanceof Error ? e.message : "Algorithm failed." };
    }
  });
}

export function median(values: readonly number[]): number {
  if (values.length === 0) return Number.NaN;
  const s = [...values].sort((a, b) => a - b);
  const mid = Math.floor(s.length / 2);
  return s.length % 2 === 1 ? (s[mid] as number) : ((s[mid - 1] as number) + (s[mid] as number)) / 2;
}

export interface Timing {
  id: AlgorithmId;
  medianMs: number;
  minMs: number;
  maxMs: number;
  runs: number;
}

export interface MeasureOptions {
  runs?: number;
  warmup?: number;
  /** Injected so tests can use a fake clock. */
  now?: () => number;
}

/**
 * Times event generation for one algorithm: the algorithm's own work plus the cost of recording
 * each event. It involves no animation, timers or rendering. Warm-up runs are discarded; the
 * median of the timed runs is reported. This is a rough, relative measure, not a benchmark.
 */
export function measureEngine(id: AlgorithmId, input: readonly number[], options: MeasureOptions = {}): Timing {
  const runs = Math.max(1, options.runs ?? 7);
  const warmup = Math.max(0, options.warmup ?? 2);
  const now = options.now ?? (() => performance.now());
  for (let i = 0; i < warmup; i++) runAlgorithm(id, input);
  const samples: number[] = [];
  for (let i = 0; i < runs; i++) {
    const t0 = now();
    runAlgorithm(id, input);
    samples.push(now() - t0);
  }
  return { id, medianMs: median(samples), minMs: Math.min(...samples), maxMs: Math.max(...samples), runs };
}

/** Growth ratios used to compare observed operation counts with theory. */
export function growthRatios(operations: number, n: number) {
  const nLogN = n > 1 ? n * Math.log2(n) : 1;
  return { perN: operations / Math.max(n, 1), perNLogN: operations / nLogN, perNSquared: operations / Math.max(n * n, 1) };
}

export function laneName(id: AlgorithmId): string {
  return getAlgorithm(id).name;
}
