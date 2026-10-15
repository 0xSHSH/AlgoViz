import { describe, expect, it } from "vitest";
import { createRng, randomInt } from "../arrays/random";
import { ALGORITHMS, runAlgorithm } from "./registry";
import { Timeline } from "./timeline";
import { MAX_ENGINE_INPUT, MAX_VALUE_RANGE, type AlgorithmId, type SortEvent } from "./types";

const ref = (a: readonly number[]) => [...a].sort((x, y) => x - y);

/** Replays events on the input and returns the final array. */
function replay(input: readonly number[], events: readonly SortEvent[]): number[] {
  const t = new Timeline(input, events);
  t.seek(t.total);
  return [...t.values];
}

const ids = ALGORITHMS.map((a) => a.id);
const rng = createRng(20261014);
const randArray = (n: number, lo = -50, hi = 50) => Array.from({ length: n }, () => randomInt(rng, lo, hi));

const FIXED: Record<string, number[]> = {
  empty: [],
  single: [7],
  two: [2, 1],
  sorted: [1, 2, 3, 4, 5, 6, 7],
  reversed: [9, 7, 5, 3, 1, 0],
  allEqual: [4, 4, 4, 4],
  duplicates: [4, 2, 4, 2, 4, 1, 1],
  negatives: [3, -1, -5, 2, 0, -5],
  extremes: [999, -999, 0, 999, -999],
};

describe.each(ids)("%s sort: correctness", (id) => {
  for (const [label, input] of Object.entries(FIXED)) {
    it(`sorts the ${label} case and preserves the multiset`, () => {
      const copy = [...input];
      const events = runAlgorithm(id, input);
      expect(input).toEqual(copy); // input is never mutated
      const out = replay(input, events);
      expect(out).toEqual(ref(input)); // equal to reference => same multiset, correct order
    });
  }

  it("matches a reference sort on 300 random arrays (sizes 0-40, with negatives and duplicates)", () => {
    for (let t = 0; t < 300; t++) {
      const input = randArray(randomInt(rng, 0, 40));
      expect(replay(input, runAlgorithm(id, input))).toEqual(ref(input));
    }
  });

  it("sorts a 500-element array and a 500-element reversed array", () => {
    const big = randArray(500, -999, 999);
    expect(replay(big, runAlgorithm(id, big))).toEqual(ref(big));
    const rev = ref(big).reverse();
    expect(replay(rev, runAlgorithm(id, rev))).toEqual(ref(rev));
  });

  it("is deterministic: same input gives identical events", () => {
    const input = randArray(25);
    expect(runAlgorithm(id, input)).toEqual(runAlgorithm(id, input));
  });

  it("ends with exactly one complete event, and every index is in range", () => {
    const input = randArray(20);
    const events = runAlgorithm(id, input);
    expect(events.at(-1)?.type).toBe("complete");
    expect(events.filter((e) => e.type === "complete")).toHaveLength(1);
    const n = input.length;
    const inRange = (i: number) => Number.isInteger(i) && i >= 0 && i < n;
    for (const e of events) {
      if (e.type === "compare" || e.type === "swap") expect([e.i, e.j].every(inRange)).toBe(true);
      if (e.type === "write" || e.type === "read" || e.type === "pivot" || e.type === "sorted") {
        expect(inRange(e.type === "write" || e.type === "read" || e.type === "pivot" || e.type === "sorted" ? e.index : -1)).toBe(true);
      }
    }
  });
});

describe("stability (equal keys keep their original order)", () => {
  // Each element is key * 1000 + originalIndex, and algorithms sort by key only.
  const keyOf = (v: number) => Math.floor(v / 1000);
  const tagged = (keys: number[]) => keys.map((k, i) => k * 1000 + i);
  const stableRef = (a: number[]) => [...a].sort((x, y) => keyOf(x) - keyOf(y)); // Array.sort is stable

  function trial(id: AlgorithmId): boolean {
    const keys = Array.from({ length: randomInt(rng, 4, 30) }, () => randomInt(rng, 0, 5));
    const input = tagged(keys);
    return JSON.stringify(replay(input, runAlgorithm(id, input, { keyOf }))) === JSON.stringify(stableRef(input));
  }

  for (const info of ALGORITHMS.filter((a) => a.stable)) {
    it(`${info.id} is stable on 300 random inputs with heavy duplicates`, () => {
      for (let t = 0; t < 300; t++) expect(trial(info.id)).toBe(true);
    });
  }

  for (const info of ALGORITHMS.filter((a) => !a.stable)) {
    it(`${info.id} is documented unstable: a counter-example exists`, () => {
      let witness = false;
      for (let t = 0; t < 500 && !witness; t++) witness = !trial(info.id);
      expect(witness).toBe(true);
    });
  }

  it("still orders unstable algorithms correctly by key", () => {
    for (const info of ALGORITHMS) {
      const keys = Array.from({ length: 25 }, () => randomInt(rng, 0, 5));
      const input = tagged(keys);
      const out = replay(input, runAlgorithm(info.id, input, { keyOf }));
      expect(out.map(keyOf)).toEqual(ref(keys));
    }
  });
});

describe("event shapes reflect what each algorithm really does", () => {
  const count = (events: SortEvent[], type: SortEvent["type"]) => events.filter((e) => e.type === type).length;
  const input = randArray(30, 0, 99);

  it("counting, radix and bucket sort make no pairwise comparisons", () => {
    for (const id of ["counting", "radix", "bucket"] as const) {
      expect(count(runAlgorithm(id, input), "compare")).toBe(0);
      expect(count(runAlgorithm(id, input), "read")).toBeGreaterThan(0);
    }
  });

  it("merge, insertion, shell, counting, radix and bucket never swap", () => {
    for (const id of ["merge", "insertion", "shell", "counting", "radix", "bucket"] as const) {
      expect(count(runAlgorithm(id, input), "swap")).toBe(0);
    }
  });

  it("bubble, selection, quick and heap never write", () => {
    for (const id of ["bubble", "selection", "quick", "heap"] as const) {
      expect(count(runAlgorithm(id, input), "write")).toBe(0);
    }
  });

  it("selection sort makes at most n - 1 swaps", () => {
    expect(count(runAlgorithm("selection", input), "swap")).toBeLessThanOrEqual(input.length - 1);
  });

  it("radix sort makes one write pass per decimal digit of the largest offset key", () => {
    const events = runAlgorithm("radix", [170, 45, 75, 90, 802, 24, 2, 66]);
    expect(count(events, "write")).toBe(3 * 8); // 802 has 3 digits
  });
});

describe("complexity claims, checked against counted operations", () => {
  const cmp = (id: AlgorithmId, input: number[]) => runAlgorithm(id, input).filter((e) => e.type === "compare").length;
  const n = 64;
  const sortedIn = Array.from({ length: n }, (_, i) => i);
  const reversedIn = [...sortedIn].reverse();

  it("bubble best case is linear (n - 1 comparisons on sorted input)", () => {
    expect(cmp("bubble", sortedIn)).toBe(n - 1);
  });
  it("insertion best case is linear (n - 1 comparisons on sorted input)", () => {
    expect(cmp("insertion", sortedIn)).toBe(n - 1);
  });
  it("selection is quadratic regardless of input", () => {
    expect(cmp("selection", sortedIn)).toBe((n * (n - 1)) / 2);
    expect(cmp("selection", reversedIn)).toBe((n * (n - 1)) / 2);
  });
  it("quick sort with a last-element pivot is quadratic on sorted input", () => {
    expect(cmp("quick", sortedIn)).toBe((n * (n - 1)) / 2);
  });
  it("quick sort is far below quadratic on random input", () => {
    expect(cmp("quick", randArray(n, 0, 999))).toBeLessThan(((n * (n - 1)) / 2) * 0.5);
  });
  it("merge sort never exceeds n*ceil(log2 n) comparisons", () => {
    for (const input of [sortedIn, reversedIn, randArray(n, 0, 999)]) {
      expect(cmp("merge", input)).toBeLessThanOrEqual(n * Math.ceil(Math.log2(n)));
    }
  });
  it("heap sort stays within 2 n log2 n comparisons", () => {
    for (const input of [sortedIn, reversedIn, randArray(n, 0, 999)]) {
      expect(cmp("heap", input)).toBeLessThanOrEqual(2 * n * Math.log2(n));
    }
  });
});

describe("input requirements", () => {
  it("rejects inputs above the engine cap instead of exhausting memory", () => {
    const tooBig = Array.from({ length: MAX_ENGINE_INPUT + 1 }, (_, i) => i);
    for (const id of ids) expect(() => runAlgorithm(id, tooBig)).toThrow(RangeError);
  });
  it("accepts an input exactly at the engine cap", () => {
    const atCap = Array.from({ length: MAX_ENGINE_INPUT }, (_, i) => (i * 7919) % 1000);
    expect(replay(atCap, runAlgorithm("merge", atCap))).toEqual(ref(atCap));
  });
  it("counting sort rejects a value range above the documented limit", () => {
    expect(() => runAlgorithm("counting", [0, MAX_VALUE_RANGE + 5])).toThrow(RangeError);
  });
  it("counting and radix sort reject non-integers", () => {
    expect(() => runAlgorithm("counting", [1.5, 2])).toThrow(RangeError);
    expect(() => runAlgorithm("radix", [1.5, 2])).toThrow(RangeError);
  });
  it("bucket sort handles non-integer values", () => {
    const input = [0.5, -2.25, 3, 0.5, 1.75];
    expect(replay(input, runAlgorithm("bucket", input))).toEqual(ref(input));
  });
});

describe("Timeline stepping is reversible", () => {
  for (const id of ids) {
    it(`${id}: stepping backward restores every earlier state`, () => {
      const input = randArray(15, 0, 20);
      const events = runAlgorithm(id, input);
      const fwd = new Timeline(input, events);
      const snapshots: Array<{ values: number[]; stats: unknown; sorted: number[] }> = [];
      snapshots.push({ values: [...fwd.values], stats: fwd.stats, sorted: [...fwd.sorted].sort() });
      while (fwd.forward()) snapshots.push({ values: [...fwd.values], stats: fwd.stats, sorted: [...fwd.sorted].sort() });
      expect(snapshots).toHaveLength(events.length + 1);
      for (let p = events.length; p >= 0; p--) {
        expect({ values: [...fwd.values], stats: fwd.stats, sorted: [...fwd.sorted].sort() }).toEqual(snapshots[p]);
        fwd.backward();
      }
      expect(fwd.atStart).toBe(true);
      expect([...fwd.values]).toEqual(input);
    });
  }

  it("seek jumps to the same state as stepping", () => {
    const input = randArray(20, 0, 50);
    const events = runAlgorithm("quick", input);
    const a = new Timeline(input, events);
    const b = new Timeline(input, events);
    const target = Math.floor(events.length / 2);
    a.seek(target);
    for (let i = 0; i < target; i++) b.forward();
    expect([...a.values]).toEqual([...b.values]);
    expect(a.stats).toEqual(b.stats);
    expect(a.highlights).toEqual(b.highlights);
  });

  it("reports done only at the end of a complete run", () => {
    const events = runAlgorithm("bubble", [3, 1, 2]);
    const t = new Timeline([3, 1, 2], events);
    expect(t.done).toBe(false);
    t.seek(t.total);
    expect(t.done).toBe(true);
    t.backward();
    expect(t.done).toBe(false);
  });
});
