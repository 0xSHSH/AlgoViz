import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { buildLanes } from "./compare";
import { ComparisonPlayer } from "./comparison-player";
import { runAlgorithm } from "./registry";

const input = Array.from({ length: 12 }, (_, i) => (i * 7 + 3) % 13); // unsorted, distinct
const load = (p: ComparisonPlayer, ids: Parameters<typeof buildLanes>[0] = ["bubble", "merge"], data = input) =>
  p.load(data, buildLanes(ids, data));

describe("ComparisonPlayer", () => {
  let clock = 0;
  let p: ComparisonPlayer;
  beforeEach(() => {
    vi.useFakeTimers();
    clock = 0;
    p = new ComparisonPlayer(() => clock);
  });
  afterEach(() => {
    p.dispose();
    vi.useRealTimers();
  });

  it("loads independent lanes that all start from the same array at step 0", () => {
    load(p, ["bubble", "merge", "quick"]);
    const s = p.getSnapshot();
    expect(s.lanes).toHaveLength(3);
    expect(s.status).toBe("idle");
    for (const l of s.lanes) {
      expect(l.snapshot.values).toEqual(input);
      expect(l.snapshot.position).toBe(0);
    }
    expect(s.maxSteps).toBe(Math.max(...s.lanes.map((l) => l.snapshot.total)));
  });

  it("keeps lanes with different lengths in lockstep and parks the shorter one at its end", () => {
    load(p, ["bubble", "merge"]);
    const [a, b] = p.getSnapshot().lanes;
    const shortTotal = Math.min(a!.snapshot.total, b!.snapshot.total);
    const longTotal = Math.max(a!.snapshot.total, b!.snapshot.total);
    expect(shortTotal).toBeLessThan(longTotal);

    p.seek(shortTotal + 5);
    const s = p.getSnapshot();
    const short = s.lanes.find((l) => l.snapshot.total === shortTotal)!;
    const long = s.lanes.find((l) => l.snapshot.total === longTotal)!;
    expect(s.t).toBe(shortTotal + 5);
    expect(short.snapshot.position).toBe(shortTotal);
    expect(short.finished).toBe(true);
    expect(long.snapshot.position).toBe(shortTotal + 5);
    expect(long.finished).toBe(false);
    expect(s.status).toBe("paused");
  });

  it("each lane's state equals what that algorithm alone would show at min(t, total)", () => {
    load(p, ["selection", "heap", "insertion"]);
    for (const t of [0, 3, 10, 25, 1000]) {
      p.seek(t);
      for (const lane of p.getSnapshot().lanes) {
        const solo = new ComparisonPlayer(() => 0);
        solo.load(input, [{ id: lane.id, events: runAlgorithm(lane.id, input) }]);
        solo.seek(Math.min(t, lane.snapshot.total));
        expect(lane.snapshot.values).toEqual(solo.getSnapshot().lanes[0]!.snapshot.values);
        expect(lane.snapshot.stats).toEqual(solo.getSnapshot().lanes[0]!.snapshot.stats);
        solo.dispose();
      }
    }
  });

  it("steps forward and backward together, even past a lane's end", () => {
    load(p);
    p.skipToEnd();
    const end = p.getSnapshot().maxSteps;
    p.stepBackward();
    const s = p.getSnapshot();
    expect(s.t).toBe(end - 1);
    const lengths = s.lanes.map((l) => l.snapshot.total);
    s.lanes.forEach((l, i) => expect(l.snapshot.position).toBe(Math.min(end - 1, lengths[i]!)));
    p.stepForward();
    expect(p.getSnapshot().status).toBe("completed");
  });

  it("step boundaries are no-ops", () => {
    load(p);
    p.stepBackward();
    expect(p.getSnapshot().t).toBe(0);
    p.skipToEnd();
    p.stepForward();
    expect(p.getSnapshot().t).toBe(p.getSnapshot().maxSteps);
  });

  it("plays to completion; every lane ends sorted and no timers leak", () => {
    load(p, ["bubble", "merge", "quick"]);
    p.setSpeed(64);
    p.play();
    expect(p.getSnapshot().status).toBe("playing");
    vi.advanceTimersByTime(60_000);
    const s = p.getSnapshot();
    expect(s.status).toBe("completed");
    for (const l of s.lanes) {
      expect(l.finished).toBe(true);
      expect(l.snapshot.values).toEqual([...input].sort((a, b) => a - b));
    }
    expect(vi.getTimerCount()).toBe(0);
  });

  it("pause stops all lanes; resume continues from the same shared step", () => {
    load(p);
    p.play();
    vi.advanceTimersByTime(1500);
    p.pause();
    const t = p.getSnapshot().t;
    expect(t).toBeGreaterThan(0);
    vi.advanceTimersByTime(10_000);
    expect(p.getSnapshot().t).toBe(t);
    expect(vi.getTimerCount()).toBe(0);
    p.play();
    vi.advanceTimersByTime(1500);
    expect(p.getSnapshot().t).toBeGreaterThan(t);
  });

  it("calling play repeatedly does not speed playback up", () => {
    const q = new ComparisonPlayer(() => 0);
    load(p);
    load(q);
    p.play();
    p.play();
    p.play();
    q.play();
    vi.advanceTimersByTime(2000);
    expect(p.getSnapshot().t).toBe(q.getSnapshot().t);
    q.dispose();
  });

  it("restart rewinds every lane, clears animation time and stops", () => {
    load(p);
    p.play();
    clock = 500;
    vi.advanceTimersByTime(1000);
    p.restart();
    const s = p.getSnapshot();
    expect(s.t).toBe(0);
    expect(s.status).toBe("idle");
    expect(s.animationMs).toBe(0);
    s.lanes.forEach((l) => expect(l.snapshot.values).toEqual(input));
    vi.advanceTimersByTime(5000);
    expect(p.getSnapshot().t).toBe(0);
  });

  it("pressing play after completion restarts from the beginning", () => {
    load(p);
    p.skipToEnd();
    p.play();
    expect(p.getSnapshot().t).toBe(0);
    expect(p.getSnapshot().status).toBe("playing");
  });

  it("loading new lanes cancels playback: no stale tick touches the new run", () => {
    load(p, ["bubble", "merge"]);
    p.play();
    vi.advanceTimersByTime(500);
    const fn = vi.fn();
    p.subscribe(fn);
    load(p, ["heap", "shell", "radix"], [3, 1, 2]);
    const calls = fn.mock.calls.length;
    expect(p.getSnapshot().lanes.map((l) => l.id)).toEqual(["heap", "shell", "radix"]);
    expect(p.getSnapshot().t).toBe(0);
    vi.advanceTimersByTime(10_000);
    expect(fn.mock.calls.length).toBe(calls);
    expect(p.getSnapshot().t).toBe(0);
    expect(vi.getTimerCount()).toBe(0);
  });

  it("higher speed advances further in the same time; changing speed mid-play keeps one timer", () => {
    const big = Array.from({ length: 60 }, (_, i) => 60 - i);
    const slow = new ComparisonPlayer(() => 0);
    load(slow, ["bubble", "insertion"], big);
    load(p, ["bubble", "insertion"], big);
    slow.setSpeed(1);
    p.setSpeed(32);
    slow.play();
    p.play();
    vi.advanceTimersByTime(2000);
    expect(p.getSnapshot().t).toBeGreaterThan(slow.getSnapshot().t * 5);
    p.setSpeed(8);
    p.setSpeed(8);
    expect(vi.getTimerCount()).toBe(2); // one per playing player (slow + p), not duplicated
    slow.dispose();
  });

  it("ignores invalid speeds", () => {
    p.setSpeed(0);
    p.setSpeed(Number.NaN);
    expect(p.getSnapshot().speed).toBe(1);
  });

  it("tracks animation time separately: accumulates only while playing, never while stepping", () => {
    load(p);
    p.play();
    clock = 400;
    p.pause();
    expect(p.getSnapshot().animationMs).toBe(400);
    clock = 9000; // time passes while paused
    p.stepForward();
    p.stepForward();
    expect(p.getSnapshot().animationMs).toBe(400);
    p.play();
    clock = 9300;
    p.pause();
    expect(p.getSnapshot().animationMs).toBe(700);
  });

  it("handles lanes that error (no events) alongside working lanes", () => {
    const lanes = buildLanes(["bubble", "counting"], [0, 500_000, 3]);
    p.load([0, 500_000, 3], lanes);
    p.skipToEnd();
    const s = p.getSnapshot();
    expect(s.lanes[0]!.finished).toBe(true);
    expect(s.lanes[1]!.finished).toBe(false);
    expect(s.status).toBe("completed");
  });

  it("with nothing loaded, controls are safe no-ops", () => {
    p.play();
    p.stepForward();
    p.stepBackward();
    p.restart();
    p.skipToEnd();
    expect(p.getSnapshot().status).toBe("idle");
    expect(vi.getTimerCount()).toBe(0);
  });

  it("notifies subscribers and stops after unsubscribe", () => {
    load(p);
    const fn = vi.fn();
    const off = p.subscribe(fn);
    p.stepForward();
    expect(fn).toHaveBeenCalledTimes(1);
    off();
    p.stepForward();
    expect(fn).toHaveBeenCalledTimes(1);
  });
});
