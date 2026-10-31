import { describe, expect, it, vi } from "vitest";
import { buildLanes, growthRatios, measureEngine, median, totalsOf } from "./compare";
import { ALGORITHMS, runAlgorithm } from "./registry";
import { Timeline } from "./timeline";

const input = [9, 4, -2, 7, 4, 0, 11, 3];

describe("buildLanes", () => {
  it("runs every algorithm on the exact same input and never mutates it", () => {
    const copy = [...input];
    const lanes = buildLanes(["bubble", "merge", "quick"], input);
    expect(input).toEqual(copy);
    expect(lanes.map((l) => l.id)).toEqual(["bubble", "merge", "quick"]);
    for (const lane of lanes) {
      expect(lane.error).toBeNull();
      const t = new Timeline(input, lane.events);
      expect([...t.values]).toEqual(input); // each lane starts from the identical array
      t.seek(t.total);
      expect([...t.values]).toEqual([...input].sort((a, b) => a - b));
    }
  });

  it("produces the same events as running the algorithm directly", () => {
    for (const lane of buildLanes(["heap", "radix"], input)) expect(lane.events).toEqual(runAlgorithm(lane.id, input));
  });

  it("isolates a failing algorithm in its own lane", () => {
    const lanes = buildLanes(["bubble", "counting"], [0, 500_000, 3]);
    expect(lanes[0]?.error).toBeNull();
    expect(lanes[1]?.error).toMatch(/value range/i);
    expect(lanes[1]?.events).toEqual([]);
  });
});

describe("totalsOf", () => {
  it("matches the stats reported by a full replay", () => {
    for (const a of ALGORITHMS) {
      const events = runAlgorithm(a.id, input);
      const t = new Timeline(input, events);
      t.seek(t.total);
      const totals = totalsOf(events);
      expect({ c: totals.comparisons, s: totals.swaps, w: totals.writes, r: totals.reads }).toEqual({
        c: t.stats.comparisons,
        s: t.stats.swaps,
        w: t.stats.writes,
        r: t.stats.reads,
      });
      expect(totals.steps).toBe(events.length);
      expect(totals.operations).toBe(totals.comparisons + totals.swaps + totals.writes + totals.reads);
    }
  });
});

describe("median", () => {
  it("handles odd, even, unsorted and empty input", () => {
    expect(median([3, 1, 2])).toBe(2);
    expect(median([4, 1, 3, 2])).toBe(2.5);
    expect(median([5])).toBe(5);
    expect(Number.isNaN(median([]))).toBe(true);
  });
});

describe("measureEngine", () => {
  it("reports the median of the timed runs using the injected clock, discarding warm-up", () => {
    const durations = [5, 1, 9, 3, 7]; // timed runs: 5 runs
    let clock = 0;
    let call = 0;
    const now = vi.fn(() => {
      // calls alternate start, end; advance by the next duration at each "end"
      const isEnd = call % 2 === 1;
      if (isEnd) clock += durations[(call - 1) / 2] as number;
      call++;
      return clock;
    });
    const t = measureEngine("bubble", input, { runs: 5, warmup: 3, now });
    expect(t.runs).toBe(5);
    expect(t.medianMs).toBe(5);
    expect(t.minMs).toBe(1);
    expect(t.maxMs).toBe(9);
    expect(now).toHaveBeenCalledTimes(10); // two clock reads per timed run, none for warm-up
  });

  it("measures real, non-negative time with the default clock and involves no timers", () => {
    vi.useFakeTimers();
    const t = measureEngine("merge", Array.from({ length: 200 }, (_, i) => (i * 37) % 101));
    expect(t.medianMs).toBeGreaterThanOrEqual(0);
    expect(Number.isFinite(t.medianMs)).toBe(true);
    expect(vi.getTimerCount()).toBe(0);
    vi.useRealTimers();
  });
});

describe("growthRatios", () => {
  it("normalises operation counts by n, n log n and n squared", () => {
    const g = growthRatios(1000, 100);
    expect(g.perN).toBe(10);
    expect(g.perNSquared).toBe(0.1);
    expect(g.perNLogN).toBeCloseTo(1000 / (100 * Math.log2(100)));
  });
  it("does not divide by zero for tiny n", () => {
    expect(Number.isFinite(growthRatios(5, 1).perNLogN)).toBe(true);
    expect(Number.isFinite(growthRatios(0, 0).perN)).toBe(true);
  });
});
