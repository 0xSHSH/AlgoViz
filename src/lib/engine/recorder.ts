import type { SortEvent, SortOptions } from "./types";

/**
 * Wraps a working copy of the input and records an event for every observable operation.
 * Algorithms mutate data only through this class, so the recorded events and the final
 * array can never disagree.
 */
export class Recorder {
  readonly a: number[];
  readonly events: SortEvent[] = [];
  private readonly keyOf: (v: number) => number;

  constructor(input: readonly number[], options: SortOptions = {}) {
    this.a = [...input];
    this.keyOf = options.keyOf ?? ((v) => v);
  }

  get length(): number {
    return this.a.length;
  }

  /** Sort key at index (no event). */
  key(i: number): number {
    return this.keyOf(this.a[i] as number);
  }

  /** Raw stored value at index (no event). */
  val(i: number): number {
    return this.a[i] as number;
  }

  keyOfValue(v: number): number {
    return this.keyOf(v);
  }

  /** Records a comparison and returns key(i) - key(j). */
  compare(i: number, j: number, note?: string): number {
    this.events.push({ type: "compare", i, j, ...(note ? { note } : {}) });
    return this.key(i) - this.key(j);
  }

  /**
   * Compare two values that may no longer sit at their labelled positions (an element held
   * outside the array, or a merge buffer). `i` and `j` are the positions to highlight.
   * Returns key(vi) - key(vj).
   */
  compareValues(i: number, vi: number, j: number, vj: number, note?: string): number {
    this.events.push({ type: "compare", i, j, ...(note ? { note } : {}) });
    return this.keyOf(vi) - this.keyOf(vj);
  }

  read(index: number, note?: string): void {
    this.events.push({ type: "read", index, ...(note ? { note } : {}) });
  }

  swap(i: number, j: number, note?: string): void {
    if (i === j) return;
    const t = this.a[i] as number;
    this.a[i] = this.a[j] as number;
    this.a[j] = t;
    this.events.push({ type: "swap", i, j, ...(note ? { note } : {}) });
  }

  write(index: number, value: number, note?: string): void {
    const prev = this.a[index] as number;
    this.a[index] = value;
    this.events.push({ type: "write", index, value, prev, ...(note ? { note } : {}) });
  }

  pivot(index: number, note?: string): void {
    this.events.push({ type: "pivot", index, ...(note ? { note } : {}) });
  }

  range(lo: number, hi: number, label: string, note?: string): void {
    this.events.push({ type: "range", lo, hi, label, ...(note ? { note } : {}) });
  }

  aux(name: string, values: readonly number[], note?: string): void {
    this.events.push({ type: "aux", name, values: [...values], ...(note ? { note } : {}) });
  }

  sorted(index: number, note?: string): void {
    this.events.push({ type: "sorted", index, ...(note ? { note } : {}) });
  }

  finish(): SortEvent[] {
    this.events.push({ type: "complete", note: "The array is sorted." });
    return this.events;
  }
}
