import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { runSearch } from "../search/registry";
import { SearchTimeline } from "../search/timeline";
import { Playback } from "./playback";

const data = Array.from({ length: 40 }, (_, i) => i * 3);
const mk = (algo: "linear" | "binary" = "linear", target = 117, arr = data) => new SearchTimeline(arr, target, runSearch(algo, arr, target));
const create = () => new Playback(mk(), (c) => c.view());

describe("Playback (generic controller)", () => {
  let p: Playback<SearchTimeline, ReturnType<SearchTimeline["view"]>>;
  beforeEach(() => {
    vi.useFakeTimers();
    p = create();
  });
  afterEach(() => {
    p.dispose();
    vi.useRealTimers();
  });

  it("starts idle at step 0 with a projected view", () => {
    const s = p.getSnapshot();
    expect(s.status).toBe("idle");
    expect(s.position).toBe(0);
    expect(s.total).toBeGreaterThan(0);
    expect(s.view.comparisons).toBe(0);
  });

  it("plays to completion and reports the result; no timers remain", () => {
    p.setSpeed(32);
    p.play();
    expect(p.getSnapshot().status).toBe("playing");
    vi.advanceTimersByTime(60_000);
    const s = p.getSnapshot();
    expect(s.status).toBe("completed");
    expect(s.view.result).toEqual({ found: true, index: 39 });
    expect(vi.getTimerCount()).toBe(0);
  });

  it("pauses and resumes from the same step", () => {
    p.play();
    vi.advanceTimersByTime(1500);
    p.pause();
    const at = p.getSnapshot().position;
    expect(at).toBeGreaterThan(0);
    expect(p.getSnapshot().status).toBe("paused");
    vi.advanceTimersByTime(10_000);
    expect(p.getSnapshot().position).toBe(at);
    expect(vi.getTimerCount()).toBe(0);
    p.play();
    vi.advanceTimersByTime(1500);
    expect(p.getSnapshot().position).toBeGreaterThan(at);
  });

  it("steps both directions, stopping playback, and boundaries are no-ops", () => {
    p.stepBackward();
    expect(p.getSnapshot().position).toBe(0);
    p.play();
    p.stepForward();
    expect(p.getSnapshot().status).not.toBe("playing");
    const pos = p.getSnapshot().position;
    p.stepForward();
    expect(p.getSnapshot().position).toBe(pos + 1);
    p.stepBackward();
    expect(p.getSnapshot().position).toBe(pos);
    vi.advanceTimersByTime(5000);
    expect(p.getSnapshot().position).toBe(pos);
    p.skipToEnd();
    p.stepForward();
    expect(p.getSnapshot().position).toBe(p.getSnapshot().total);
  });

  it("restart returns to step 0 and stops", () => {
    p.play();
    vi.advanceTimersByTime(2000);
    p.restart();
    expect(p.getSnapshot().position).toBe(0);
    expect(p.getSnapshot().status).toBe("idle");
    vi.advanceTimersByTime(5000);
    expect(p.getSnapshot().position).toBe(0);
  });

  it("play after completion restarts from the beginning", () => {
    p.skipToEnd();
    p.play();
    expect(p.getSnapshot().position).toBe(0);
    expect(p.getSnapshot().status).toBe("playing");
  });

  it("calling play repeatedly does not speed things up", () => {
    const q = create();
    p.play();
    p.play();
    p.play();
    q.play();
    vi.advanceTimersByTime(2000);
    expect(p.getSnapshot().position).toBe(q.getSnapshot().position);
    q.dispose();
  });

  it("load cancels the old run: no stale tick reaches the new one", () => {
    p.play();
    vi.advanceTimersByTime(700);
    const fn = vi.fn();
    p.subscribe(fn);
    p.load(mk("binary", 6, data));
    const calls = fn.mock.calls.length;
    expect(p.getSnapshot().position).toBe(0);
    expect(p.getSnapshot().status).toBe("idle");
    vi.advanceTimersByTime(10_000);
    expect(fn.mock.calls.length).toBe(calls);
    expect(vi.getTimerCount()).toBe(0);
  });

  it("speed: higher is faster, changing mid-play keeps a single timer, invalid values are ignored", () => {
    // A long run so neither player finishes during the test (201 steps).
    const big = Array.from({ length: 200 }, (_, i) => i * 3);
    const longRun = () => new Playback(mk("linear", 597, big), (c) => c.view());
    const slow = longRun();
    const fast = longRun();
    slow.setSpeed(1);
    fast.setSpeed(8);
    slow.play();
    fast.play();
    vi.advanceTimersByTime(2000);
    expect(fast.getSnapshot().status).toBe("playing");
    expect(fast.getSnapshot().position).toBeGreaterThan(slow.getSnapshot().position * 4);
    fast.setSpeed(4);
    fast.setSpeed(4);
    expect(vi.getTimerCount()).toBe(2); // one per playing controller, never duplicated
    fast.setSpeed(0);
    fast.setSpeed(Number.NaN);
    expect(fast.getSnapshot().speed).toBe(4);
    slow.dispose();
    fast.dispose();
  });

  it("seek clamps; subscribers are notified and can unsubscribe; snapshot identity changes only on update", () => {
    const fn = vi.fn();
    const off = p.subscribe(fn);
    const s1 = p.getSnapshot();
    expect(p.getSnapshot()).toBe(s1);
    p.seek(-5);
    expect(p.getSnapshot().position).toBe(0);
    p.seek(99999);
    expect(p.getSnapshot().position).toBe(p.getSnapshot().total);
    expect(fn).toHaveBeenCalledTimes(2);
    off();
    p.stepBackward();
    expect(fn).toHaveBeenCalledTimes(2);
  });

  it("with an empty run, controls are safe no-ops", () => {
    const e = new Playback(new SearchTimeline([], 1, []), (c) => c.view());
    e.play();
    e.stepForward();
    e.skipToEnd();
    expect(e.getSnapshot().status).toBe("idle");
    expect(vi.getTimerCount()).toBe(0);
    e.dispose();
  });
});
