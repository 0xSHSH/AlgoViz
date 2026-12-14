/**
 * Visualization event model.
 *
 * Events are produced by pure, deterministic algorithm functions. They describe what an
 * algorithm did; they never touch the DOM. State is derived by replaying events on the
 * initial array (see timeline.ts). Every event that changes the array carries enough
 * information to be inverted, which is what makes stepping backward possible.
 */
export type SortEvent =
  /** Two elements were compared (`i` vs `j`). Does not change the array. */
  | { type: "compare"; i: number; j: number; note?: string }
  /** An element was inspected without a pairwise comparison (counting/radix/bucket). */
  | { type: "read"; index: number; note?: string }
  /** Two positions exchanged values. Self-inverse. */
  | { type: "swap"; i: number; j: number; note?: string }
  /** A position was overwritten. `prev` is the value that was replaced. */
  | { type: "write"; index: number; value: number; prev: number; note?: string }
  /** `index` holds the current pivot. */
  | { type: "pivot"; index: number; note?: string }
  /** Marks the inclusive range `[lo, hi]` as the region being worked on. */
  | { type: "range"; lo: number; hi: number; label: string; note?: string }
  /** Snapshot of an auxiliary structure (e.g. counting array) for display only. */
  | { type: "aux"; name: string; values: readonly number[]; note?: string }
  /** `index` is now in its final sorted position. */
  | { type: "sorted"; index: number; note?: string }
  /** The algorithm finished. */
  | { type: "complete"; note?: string };

export type SortEventType = SortEvent["type"];

export type AlgorithmId =
  | "bubble"
  | "selection"
  | "insertion"
  | "merge"
  | "quick"
  | "heap"
  | "shell"
  | "counting"
  | "radix"
  | "bucket";

export interface Complexity {
  best: string;
  average: string;
  worst: string;
  space: string;
}

export interface AlgorithmInfo {
  id: AlgorithmId;
  name: string;
  complexity: Complexity;
  /** Equal keys keep their original relative order. */
  stable: boolean;
  /** Uses O(1) auxiliary space beyond the input (recursion stack excluded for clarity in notes). */
  inPlace: boolean;
  /** Orders elements by pairwise comparison (lower bound Ω(n log n) applies). */
  comparisonBased: boolean;
  summary: string;
  prerequisites: string;
  pseudocode: readonly string[];
  /** What to expect from the step counters, since not all sorts compare/swap. */
  operationsNote: string;
}

export interface SortOptions {
  /**
   * Maps a stored value to its sort key. Defaults to identity. Tests use this to attach a
   * payload to a key so stability can be verified; the UI always uses numbers directly.
   */
  keyOf?: (value: number) => number;
}

export type SortFn = (input: readonly number[], options?: SortOptions) => SortEvent[];

/** Counting sort and radix sort allocate arrays proportional to the value range. */
export const MAX_VALUE_RANGE = 100_000;

/**
 * Hard cap on input length accepted by the engine. Quadratic algorithms log O(n^2) events:
 * measured in Node, n=1000 reversed bubble sort emits 1,000,000 events (~0.2 s), while
 * n=5000 exhausted a 2 GB heap. The UI cap (MAX_ARRAY_SIZE) is much lower than this.
 */
export const MAX_ENGINE_INPUT = 1000;
