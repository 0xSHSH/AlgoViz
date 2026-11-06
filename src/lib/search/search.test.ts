import { describe, expect, it } from "vitest";
import { createRng, randomInt } from "../arrays/random";
import { binarySearch, firstUnsortedIndex, isSortedAscending, linearSearch } from "./algorithms";
import { getSearchAlgorithm, isSearchAlgorithmId, MAX_SEARCH_INPUT, runSearch, SEARCH_ALGORITHMS } from "./registry";
import { SearchTimeline } from "./timeline";
import { UnsortedInputError, type SearchEvent } from "./types";

const rng = createRng(1015);
const randArray = (n: number, lo = -30, hi = 30) => Array.from({ length: n }, () => randomInt(rng, lo, hi));
const sortedArray = (n: number, lo = -30, hi = 30) => randArray(n, lo, hi).sort((a, b) => a - b);
const compares = (e: SearchEvent[]) => e.filter((x) => x.type === "compare");
const resultOf = (e: SearchEvent[]) => e.at(-1) as SearchEvent;

describe("isSortedAscending / firstUnsortedIndex", () => {
  it("accepts empty, single, sorted and equal-valued arrays", () => {
    for (const a of [[], [1], [1, 2, 3], [2, 2, 2], [-5, -5, 0, 7]]) expect(isSortedAscending(a)).toBe(true);
  });
  it("reports the first element that breaks the order", () => {
    expect(firstUnsortedIndex([1, 3, 2, 0])).toBe(2);
    expect(firstUnsortedIndex([5, 4])).toBe(1);
    expect(isSortedAscending([1, 2, 3, 2])).toBe(false);
  });
});

describe("linear search", () => {
  it("finds the first occurrence and stops there", () => {
    const e = linearSearch([4, 9, 7, 9, 1], 9);
    expect(resultOf(e)).toEqual(expect.objectContaining({ type: "found", index: 1 }));
    expect(compares(e)).toHaveLength(2);
  });
  it("reports not found after checking every element", () => {
    const e = linearSearch([4, 9, 7], 5);
    expect(resultOf(e).type).toBe("notFound");
    expect(compares(e)).toHaveLength(3);
  });
  it("handles the empty array without comparing", () => {
    const e = linearSearch([], 3);
    expect(compares(e)).toHaveLength(0);
    expect(resultOf(e).type).toBe("notFound");
  });
  it("best case is one comparison; worst case is n", () => {
    expect(compares(linearSearch([8, 1, 2, 3], 8))).toHaveLength(1);
    expect(compares(linearSearch([1, 2, 3, 8], 8))).toHaveLength(4);
  });
  it("agrees with Array.indexOf on 500 random arrays, including negatives and duplicates", () => {
    for (let t = 0; t < 500; t++) {
      const a = randArray(randomInt(rng, 0, 40));
      const target = randomInt(rng, -35, 35);
      const e = linearSearch(a, target);
      const idx = a.indexOf(target);
      if (idx === -1) {
        expect(resultOf(e).type).toBe("notFound");
        expect(compares(e)).toHaveLength(a.length);
      } else {
        expect(resultOf(e)).toEqual(expect.objectContaining({ type: "found", index: idx }));
        expect(compares(e)).toHaveLength(idx + 1);
      }
    }
  });
  it("works on unsorted input and never emits range events", () => {
    expect(linearSearch([9, 1, 8, 2], 2).some((x) => x.type === "range")).toBe(false);
  });
});

describe("binary search", () => {
  it("finds present values and reports the matching index", () => {
    const a = [1, 3, 5, 7, 9, 11, 13];
    for (let i = 0; i < a.length; i++) {
      const e = binarySearch(a, a[i] as number);
      expect(resultOf(e)).toEqual(expect.objectContaining({ type: "found", index: i }));
    }
  });
  it("reports not found for absent values below, between and above the data", () => {
    for (const t of [0, 4, 8, 14]) expect(resultOf(binarySearch([1, 3, 5, 7, 9, 11, 13], t)).type).toBe("notFound");
  });
  it("handles empty and single-element arrays", () => {
    expect(compares(binarySearch([], 1))).toHaveLength(0);
    expect(resultOf(binarySearch([], 1)).type).toBe("notFound");
    expect(resultOf(binarySearch([4], 4))).toEqual(expect.objectContaining({ type: "found", index: 0 }));
    expect(resultOf(binarySearch([4], 5)).type).toBe("notFound");
  });
  it("rejects unsorted input with the position of the first violation", () => {
    expect(() => binarySearch([1, 5, 3, 9], 3)).toThrow(UnsortedInputError);
    try {
      binarySearch([1, 5, 3, 9], 3);
    } catch (e) {
      expect(e).toBeInstanceOf(UnsortedInputError);
      expect((e as UnsortedInputError).index).toBe(2);
      expect((e as Error).message).toMatch(/entry 3 \(3\) is smaller than entry 2 \(5\)/);
    }
  });
  it("accepts sorted arrays with duplicates and negatives, returning a position that really holds the target", () => {
    const a = [-4, -4, 0, 2, 2, 2, 7];
    const e = binarySearch(a, 2);
    const r = resultOf(e) as Extract<SearchEvent, { type: "found" }>;
    expect(a[r.index]).toBe(2);
  });
  it("agrees with includes() on 500 random sorted arrays", () => {
    for (let t = 0; t < 500; t++) {
      const a = sortedArray(randomInt(rng, 0, 60));
      const target = randomInt(rng, -35, 35);
      const e = binarySearch(a, target);
      const r = resultOf(e);
      if (a.includes(target)) {
        expect(r.type).toBe("found");
        expect(a[(r as Extract<SearchEvent, { type: "found" }>).index]).toBe(target);
      } else {
        expect(r.type).toBe("notFound");
      }
    }
  });
  it("never needs more than floor(log2 n) + 1 comparisons (the worst-case claim)", () => {
    for (const n of [1, 2, 3, 7, 8, 100, 255, 256, 1000]) {
      const a = Array.from({ length: n }, (_, i) => i * 2);
      const bound = Math.floor(Math.log2(n)) + 1;
      let worst = 0;
      for (let t = -1; t <= n * 2; t++) worst = Math.max(worst, compares(binarySearch(a, t)).length);
      expect(worst).toBeLessThanOrEqual(bound);
      if (n >= 8) expect(worst).toBe(bound); // the bound is actually reached
    }
  });
  it("is much cheaper than linear search on a large array (observed, not assumed)", () => {
    const a = Array.from({ length: 1000 }, (_, i) => i);
    expect(compares(linearSearch(a, 999))).toHaveLength(1000);
    expect(compares(binarySearch(a, 999)).length).toBeLessThanOrEqual(10);
  });
  it("the window shrinks every iteration and the middle stays inside it", () => {
    const a = sortedArray(50);
    const e = binarySearch(a, 12345);
    let prevWidth = Infinity;
    let range: { lo: number; hi: number } | null = null;
    for (const ev of e) {
      if (ev.type === "range") {
        const w = ev.hi - ev.lo + 1;
        expect(w).toBeLessThan(prevWidth);
        prevWidth = w;
        range = { lo: ev.lo, hi: ev.hi };
      }
      if (ev.type === "compare") expect(ev.index >= range!.lo && ev.index <= range!.hi).toBe(true);
    }
  });
  it("outcomes are consistent with the values", () => {
    for (const ev of binarySearch(sortedArray(30), 3)) {
      if (ev.type === "compare") {
        expect(ev.outcome).toBe(ev.value < ev.target ? "less" : ev.value > ev.target ? "greater" : "equal");
      }
    }
  });
});

describe("registry", () => {
  it("describes both algorithms with accurate complexity", () => {
    expect(SEARCH_ALGORITHMS.map((a) => a.id)).toEqual(["linear", "binary"]);
    expect(getSearchAlgorithm("linear").complexity).toEqual({ best: "O(1)", average: "O(n)", worst: "O(n)", space: "O(1)" });
    expect(getSearchAlgorithm("binary").complexity.worst).toBe("O(log n)");
    expect(getSearchAlgorithm("binary").requiresSorted).toBe(true);
    expect(getSearchAlgorithm("linear").requiresSorted).toBe(false);
    for (const a of SEARCH_ALGORITHMS) expect(a.pseudocode.length).toBeGreaterThan(2);
  });
  it("validates ids, targets and size", () => {
    expect(isSearchAlgorithmId("binary")).toBe(true);
    expect(isSearchAlgorithmId("bogus")).toBe(false);
    expect(() => runSearch("linear", [1, 2], 1.5)).toThrow(RangeError);
    expect(() => runSearch("linear", new Array(MAX_SEARCH_INPUT + 1).fill(1), 1)).toThrow(RangeError);
  });
  it("is deterministic", () => {
    const a = sortedArray(40);
    expect(runSearch("binary", a, 7)).toEqual(runSearch("binary", a, 7));
  });
});

describe("SearchTimeline", () => {
  const data = [2, 4, 6, 8, 10, 12, 14, 16];

  it("starts empty, ends with a result, and counts comparisons", () => {
    const t = new SearchTimeline(data, 12, runSearch("binary", data, 12));
    expect(t.view().result).toBeNull();
    expect(t.view().comparisons).toBe(0);
    t.seek(t.total);
    expect(t.view().result).toEqual({ found: true, index: 5 });
    expect(t.view().comparisons).toBe(compares(runSearch("binary", data, 12)).length);
  });

  it("reports not found at the end", () => {
    const t = new SearchTimeline(data, 5, runSearch("binary", data, 5));
    t.seek(t.total);
    expect(t.view().result).toEqual({ found: false });
  });

  it("stepping backward restores every earlier view exactly", () => {
    for (const algo of ["linear", "binary"] as const) {
      const t = new SearchTimeline(data, 14, runSearch(algo, data, 14));
      const views = [JSON.stringify(serialise(t))];
      while (t.forward()) views.push(JSON.stringify(serialise(t)));
      for (let p = t.total; p >= 0; p--) {
        expect(JSON.stringify(serialise(t))).toBe(views[p]);
        t.backward();
      }
      expect(t.position).toBe(0);
    }
  });

  it("seek matches stepping and clamps out-of-range positions", () => {
    const events = runSearch("linear", data, 16);
    const a = new SearchTimeline(data, 16, events);
    const b = new SearchTimeline(data, 16, events);
    a.seek(5);
    for (let i = 0; i < 5; i++) b.forward();
    expect(JSON.stringify(serialise(a))).toBe(JSON.stringify(serialise(b)));
    a.seek(-3);
    expect(a.position).toBe(0);
    a.seek(1e9);
    expect(a.position).toBe(a.total);
  });

  it("linear search: checked indices are exactly those compared before the current one", () => {
    const t = new SearchTimeline(data, 8, runSearch("linear", data, 8));
    t.seek(3); // three compares: indices 0,1,2
    expect(t.view().current).toBe(2);
    expect([...t.view().checked].sort()).toEqual([0, 1]);
    t.seek(5); // compare idx 3 (equal) then found
    expect(t.view().current).toBe(3);
    expect(t.view().checked.has(3)).toBe(false);
  });

  it("binary search: exposes the active window and the middle", () => {
    const t = new SearchTimeline(data, 16, runSearch("binary", data, 16));
    t.seek(1);
    expect(t.view().range).toEqual({ lo: 0, hi: 7 });
    t.seek(2);
    expect(t.view().current).toBe(3);
    expect(t.view().currentOutcome).toBe("less");
    expect(t.view().description).toMatch(/less than/);
  });
});

function serialise(t: SearchTimeline) {
  const v = t.view();
  return { p: t.position, range: v.range, cur: v.current, out: v.currentOutcome, checked: [...v.checked].sort(), c: v.comparisons, r: v.result, d: v.description };
}
