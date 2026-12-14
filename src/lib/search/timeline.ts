import type { Cursor } from "../playback/playback";
import type { SearchEvent, SearchOutcome } from "./types";

export type SearchResult = { found: true; index: number } | { found: false } | null;

export interface SearchView {
  values: readonly number[];
  target: number;
  /** Active window (binary search), or null. */
  range: { lo: number; hi: number } | null;
  /** Index being compared right now. */
  current: number | null;
  currentOutcome: SearchOutcome | null;
  /** Indices already compared (and not the match). */
  checked: ReadonlySet<number>;
  comparisons: number;
  result: SearchResult;
  /** The step just applied, for narration. */
  event: SearchEvent | null;
  description: string;
}

function describe(e: SearchEvent | null, target: number): string {
  if (!e) return "Ready. Press Play or Step to begin.";
  if (e.note && e.type !== "range" && e.type !== "compare") return e.note;
  switch (e.type) {
    case "range":
      return e.note ?? `Search window: positions ${e.lo + 1} to ${e.hi + 1}.`;
    case "compare": {
      const rel = e.outcome === "equal" ? "equal to" : e.outcome === "less" ? "less than" : "greater than";
      return `Compare position ${e.index + 1} (value ${e.value}) with the target ${target}: ${e.value} is ${rel} ${target}.`;
    }
    case "found":
    case "notFound":
      return e.note ?? "";
  }
}

/** Replayable cursor over search events. Search never mutates the array. */
export class SearchTimeline implements Cursor {
  readonly values: readonly number[];
  readonly target: number;
  readonly events: readonly SearchEvent[];
  private pos = 0;
  /** Precomputed per position so every step is O(1) to apply or undo. */
  private readonly lastRange: Int32Array;
  private readonly comparisonCount: Int32Array;
  private readonly compareIndices: number[] = [];

  constructor(values: readonly number[], target: number, events: readonly SearchEvent[]) {
    this.values = [...values];
    this.target = target;
    this.events = events;
    const n = events.length;
    this.lastRange = new Int32Array(n + 1).fill(-1);
    this.comparisonCount = new Int32Array(n + 1);
    for (let k = 0; k < n; k++) {
      const e = events[k] as SearchEvent;
      this.lastRange[k + 1] = e.type === "range" ? k : (this.lastRange[k] as number);
      this.comparisonCount[k + 1] = (this.comparisonCount[k] as number) + (e.type === "compare" ? 1 : 0);
      if (e.type === "compare") this.compareIndices.push(e.index);
    }
  }

  get position(): number {
    return this.pos;
  }
  get total(): number {
    return this.events.length;
  }
  forward(): boolean {
    if (this.pos >= this.events.length) return false;
    this.pos++;
    return true;
  }
  backward(): boolean {
    if (this.pos === 0) return false;
    this.pos--;
    return true;
  }
  seek(p: number): void {
    this.pos = Math.max(0, Math.min(this.events.length, Math.floor(p)));
  }

  view(): SearchView {
    const p = this.pos;
    const event = p === 0 ? null : (this.events[p - 1] as SearchEvent);
    const r = this.lastRange[p] as number;
    const re = r >= 0 ? (this.events[r] as SearchEvent) : null;
    const count = this.comparisonCount[p] as number;
    const compared = this.compareIndices.slice(0, count);
    const last = event && event.type === "compare" ? event : null;
    const found = event && event.type === "found" ? event : null;
    const result: SearchResult = found ? { found: true, index: found.index } : event?.type === "notFound" ? { found: false } : null;
    // "checked" excludes the element being compared right now and the match itself
    const checked = new Set(compared.filter((i) => !(last && i === last.index && last.outcome === "equal")));
    if (last) checked.delete(last.index);
    if (found) checked.delete(found.index);
    return {
      values: this.values,
      target: this.target,
      range: re && re.type === "range" ? { lo: re.lo, hi: re.hi } : null,
      current: last ? last.index : found ? found.index : null,
      currentOutcome: last ? last.outcome : found ? "equal" : null,
      checked,
      comparisons: count,
      result,
      event,
      description: describe(event, this.target),
    };
  }
}
