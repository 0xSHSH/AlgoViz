/**
 * Search event model. Searching never changes the array, so events only describe where the
 * algorithm is looking and what it learned. That makes every event trivially reversible.
 */
export type SearchOutcome = "less" | "equal" | "greater";

export type SearchEvent =
  /** The active search window is [lo, hi] (inclusive). */
  | { type: "range"; lo: number; hi: number; note?: string }
  /** a[index] (= value) was compared with the target. `outcome` is value vs target. */
  | { type: "compare"; index: number; value: number; target: number; outcome: SearchOutcome; note?: string }
  | { type: "found"; index: number; note?: string }
  | { type: "notFound"; note?: string };

export type SearchAlgorithmId = "linear" | "binary";

export interface SearchComplexity {
  best: string;
  average: string;
  worst: string;
  space: string;
}

export interface SearchAlgorithmInfo {
  id: SearchAlgorithmId;
  name: string;
  complexity: SearchComplexity;
  requiresSorted: boolean;
  summary: string;
  prerequisites: string;
  pseudocode: readonly string[];
  /** Plain-language note on what the counters mean for this algorithm. */
  notes: string;
}

/** Thrown when binary search is given an array that is not sorted ascending. */
export class UnsortedInputError extends Error {
  /** Index of the first element that is smaller than the one before it. */
  readonly index: number;
  constructor(index: number, previous: number, value: number) {
    super(`The array is not sorted: entry ${index + 1} (${value}) is smaller than entry ${index} (${previous}).`);
    this.name = "UnsortedInputError";
    this.index = index;
  }
}

export type SearchFn = (input: readonly number[], target: number) => SearchEvent[];

export function outcomeOf(value: number, target: number): SearchOutcome {
  return value < target ? "less" : value > target ? "greater" : "equal";
}
