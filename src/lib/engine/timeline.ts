import type { SortEvent } from "./types";

export interface Stats {
  comparisons: number;
  swaps: number;
  writes: number;
  reads: number;
}

export interface Highlights {
  comparing: readonly number[];
  swapping: readonly number[];
  writing: readonly number[];
  reading: readonly number[];
  pivot: number | null;
  range: { lo: number; hi: number; label: string } | null;
}

const EMPTY: Highlights = { comparing: [], swapping: [], writing: [], reading: [], pivot: null, range: null };

/**
 * A replayable cursor over a list of events. `position` is the number of events applied.
 * Forward and backward steps are O(1) because every mutating event is invertible.
 */
export class Timeline {
  readonly initial: readonly number[];
  readonly events: readonly SortEvent[];
  private arr: number[];
  private pos = 0;
  private sortedSet = new Set<number>();
  private sortedCount = new Map<number, number>();
  /** lastPivot[p] etc. = index of the latest such event among the first p events, or -1. */
  private readonly lastPivot: Int32Array;
  private readonly lastRange: Int32Array;
  private readonly lastAux: Int32Array;
  private counters: Stats = { comparisons: 0, swaps: 0, writes: 0, reads: 0 };
  private auxView: { name: string; values: readonly number[] } | null = null;
  private pivotIndex: number | null = null;
  private rangeView: Highlights["range"] = null;

  constructor(initial: readonly number[], events: readonly SortEvent[]) {
    this.initial = [...initial];
    this.events = events;
    this.arr = [...initial];

    const n = events.length;
    this.lastPivot = new Int32Array(n + 1).fill(-1);
    this.lastRange = new Int32Array(n + 1).fill(-1);
    this.lastAux = new Int32Array(n + 1).fill(-1);
    for (let k = 0; k < n; k++) {
      const e = events[k] as SortEvent;
      this.lastPivot[k + 1] = this.lastPivot[k] as number;
      this.lastRange[k + 1] = this.lastRange[k] as number;
      this.lastAux[k + 1] = this.lastAux[k] as number;
      if (e.type === "pivot") this.lastPivot[k + 1] = k;
      // A new range starts a new region, so any older pivot no longer applies.
      if (e.type === "range") {
        this.lastRange[k + 1] = k;
        this.lastPivot[k + 1] = -1;
      }
      if (e.type === "aux") this.lastAux[k + 1] = k;
    }
  }

  get position(): number {
    return this.pos;
  }
  get total(): number {
    return this.events.length;
  }
  get values(): readonly number[] {
    return this.arr;
  }
  get sorted(): ReadonlySet<number> {
    return this.sortedSet;
  }
  get stats(): Stats {
    return { ...this.counters };
  }
  get aux() {
    return this.auxView;
  }
  get atEnd(): boolean {
    return this.pos >= this.events.length;
  }
  get atStart(): boolean {
    return this.pos === 0;
  }
  /** The event most recently applied, or null at the start. */
  get current(): SortEvent | null {
    return this.pos === 0 ? null : (this.events[this.pos - 1] as SortEvent);
  }
  get done(): boolean {
    const last = this.events[this.events.length - 1];
    return this.events.length > 0 && this.pos === this.events.length && last?.type === "complete";
  }

  get highlights(): Highlights {
    const e = this.current;
    const base: Highlights = { ...EMPTY, pivot: this.pivotIndex, range: this.rangeView };
    if (!e) return base;
    switch (e.type) {
      case "compare":
        return { ...base, comparing: [e.i, e.j] };
      case "swap":
        return { ...base, swapping: [e.i, e.j] };
      case "write":
        return { ...base, writing: [e.index] };
      case "read":
        return { ...base, reading: [e.index] };
      default:
        return base;
    }
  }

  forward(): boolean {
    if (this.atEnd) return false;
    this.apply(this.events[this.pos] as SortEvent);
    this.pos++;
    this.recomputeView();
    return true;
  }

  backward(): boolean {
    if (this.atStart) return false;
    this.pos--;
    this.invert(this.events[this.pos] as SortEvent);
    this.recomputeView();
    return true;
  }

  seek(target: number): void {
    const t = Math.max(0, Math.min(this.events.length, Math.floor(target)));
    while (this.pos < t) this.forward();
    while (this.pos > t) this.backward();
  }

  private apply(e: SortEvent): void {
    switch (e.type) {
      case "compare":
        this.counters.comparisons++;
        break;
      case "read":
        this.counters.reads++;
        break;
      case "swap": {
        const t = this.arr[e.i] as number;
        this.arr[e.i] = this.arr[e.j] as number;
        this.arr[e.j] = t;
        this.counters.swaps++;
        break;
      }
      case "write":
        this.arr[e.index] = e.value;
        this.counters.writes++;
        break;
      case "sorted":
        this.sortedCount.set(e.index, (this.sortedCount.get(e.index) ?? 0) + 1);
        this.sortedSet.add(e.index);
        break;
      default:
        break;
    }
  }

  private invert(e: SortEvent): void {
    switch (e.type) {
      case "compare":
        this.counters.comparisons--;
        break;
      case "read":
        this.counters.reads--;
        break;
      case "swap": {
        const t = this.arr[e.i] as number;
        this.arr[e.i] = this.arr[e.j] as number;
        this.arr[e.j] = t;
        this.counters.swaps--;
        break;
      }
      case "write":
        this.arr[e.index] = e.prev;
        this.counters.writes--;
        break;
      case "sorted": {
        const c = (this.sortedCount.get(e.index) ?? 1) - 1;
        if (c <= 0) {
          this.sortedCount.delete(e.index);
          this.sortedSet.delete(e.index);
        } else {
          this.sortedCount.set(e.index, c);
        }
        break;
      }
      default:
        break;
    }
  }

  /** Pivot, range and aux are "latest wins" views, looked up from tables built once. */
  private recomputeView(): void {
    const piv = this.lastPivot[this.pos] as number;
    const rng = this.lastRange[this.pos] as number;
    const aux = this.lastAux[this.pos] as number;
    const pe = piv >= 0 ? (this.events[piv] as SortEvent) : null;
    const re = rng >= 0 ? (this.events[rng] as SortEvent) : null;
    const ae = aux >= 0 ? (this.events[aux] as SortEvent) : null;
    this.pivotIndex = pe && pe.type === "pivot" ? pe.index : null;
    this.rangeView = re && re.type === "range" ? { lo: re.lo, hi: re.hi, label: re.label } : null;
    this.auxView = ae && ae.type === "aux" ? { name: ae.name, values: ae.values } : null;
  }
}
