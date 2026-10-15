import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { Player } from "./player";
import { runAlgorithm } from "./registry";

const input = [5, 2, 9, 1, 7, 3];
const load = (p: Player, algo: Parameters<typeof runAlgorithm>[0] = "bubble", data = input) =>
  p.load(data, runAlgorithm(algo, data));

describe("Player", () => {
  let p: Player;
  beforeEach(() => {
    vi.useFakeTimers();
    p = new Player();
  });
  afterEach(() => {
    p.dispose();
    vi.useRealTimers();
  });

  it("starts idle with nothing loaded and ignores play", () => {
    p.play();
    expect(p.getSnapshot().status).toBe("idle");
    expect(vi.getTimerCount()).toBe(0);
  });

  it("loads in the idle state at position 0 with the initial array", () => {
    load(p);
    const s = p.getSnapshot();
    expect(s.status).toBe("idle");
    expect(s.position).toBe(0);
    expect(s.values).toEqual(input);
    expect(s.total).toBeGreaterThan(0);
  });

  it("plays, advances over time, and completes with a sorted array", () => {
    load(p);
    p.play();
    expect(p.getSnapshot().status).toBe("playing");
    vi.advanceTimersByTime(60_000);
    const s = p.getSnapshot();
    expect(s.status).toBe("completed");
    expect(s.done).toBe(true);
    expect(s.values).toEqual([...input].sort((a, b) => a - b));
    expect(vi.getTimerCount()).toBe(0); // no leaked timers after completion
  });

  it("pause stops advancing; play resumes from the same position", () => {
    load(p);
    p.play();
    vi.advanceTimersByTime(500);
    p.pause();
    const pausedAt = p.getSnapshot().position;
    expect(p.getSnapshot().status).toBe("paused");
    vi.advanceTimersByTime(10_000);
    expect(p.getSnapshot().position).toBe(pausedAt);
    expect(vi.getTimerCount()).toBe(0);
    p.play();
    vi.advanceTimersByTime(500);
    expect(p.getSnapshot().position).toBeGreaterThan(pausedAt);
  });

  it("calling play twice does not double the speed", () => {
    load(p);
    const q = new Player();
    load(q);
    p.play();
    p.play();
    p.play();
    q.play();
    vi.advanceTimersByTime(1000);
    expect(p.getSnapshot().position).toBe(q.getSnapshot().position);
    q.dispose();
  });

  it("steps forward and backward one event at a time and pauses playback", () => {
    load(p);
    p.play();
    p.stepForward();
    expect(p.getSnapshot().status).not.toBe("playing");
    const pos = p.getSnapshot().position;
    p.stepForward();
    expect(p.getSnapshot().position).toBe(pos + 1);
    p.stepBackward();
    expect(p.getSnapshot().position).toBe(pos);
    vi.advanceTimersByTime(5000);
    expect(p.getSnapshot().position).toBe(pos); // stepping stopped the timer
  });

  it("step backward at the start and step forward at the end are no-ops", () => {
    load(p);
    p.stepBackward();
    expect(p.getSnapshot().position).toBe(0);
    p.skipToEnd();
    const total = p.getSnapshot().total;
    p.stepForward();
    expect(p.getSnapshot().position).toBe(total);
    expect(p.getSnapshot().status).toBe("completed");
  });

  it("restart returns to step 0 and stops", () => {
    load(p);
    p.play();
    vi.advanceTimersByTime(1000);
    p.restart();
    const s = p.getSnapshot();
    expect(s.position).toBe(0);
    expect(s.status).toBe("idle");
    expect(s.values).toEqual(input);
    vi.advanceTimersByTime(5000);
    expect(p.getSnapshot().position).toBe(0);
  });

  it("pressing play after completion restarts from the beginning", () => {
    load(p);
    p.skipToEnd();
    p.play();
    expect(p.getSnapshot().position).toBe(0);
    expect(p.getSnapshot().status).toBe("playing");
  });

  it("loading a new run cancels the old one: no stale ticks reach the new run", () => {
    load(p, "bubble");
    p.play();
    vi.advanceTimersByTime(300);
    const listener = vi.fn();
    p.subscribe(listener);
    load(p, "insertion", [9, 8, 7]);
    const after = listener.mock.calls.length;
    expect(p.getSnapshot().position).toBe(0);
    expect(p.getSnapshot().status).toBe("idle");
    expect(p.getSnapshot().values).toEqual([9, 8, 7]);
    vi.advanceTimersByTime(10_000);
    expect(listener.mock.calls.length).toBe(after); // nothing fired after load
    expect(p.getSnapshot().position).toBe(0);
    expect(vi.getTimerCount()).toBe(0);
  });

  it("a higher speed advances more steps in the same time", () => {
    const slow = new Player();
    const fast = new Player();
    load(slow, "bubble", Array.from({ length: 60 }, (_, i) => 60 - i));
    load(fast, "bubble", Array.from({ length: 60 }, (_, i) => 60 - i));
    slow.setSpeed(1);
    fast.setSpeed(32);
    slow.play();
    fast.play();
    vi.advanceTimersByTime(2000);
    expect(fast.getSnapshot().position).toBeGreaterThan(slow.getSnapshot().position * 5);
    slow.dispose();
    fast.dispose();
  });

  it("changing speed while playing reschedules without double-ticking", () => {
    load(p, "bubble", Array.from({ length: 60 }, (_, i) => 60 - i));
    p.play();
    p.setSpeed(8);
    p.setSpeed(8);
    expect(vi.getTimerCount()).toBe(1);
  });

  it("ignores invalid speeds", () => {
    p.setSpeed(0);
    p.setSpeed(-3);
    p.setSpeed(Number.NaN);
    expect(p.getSnapshot().speed).toBe(1);
  });

  it("notifies subscribers and stops after unsubscribe; snapshot identity only changes on update", () => {
    load(p);
    const fn = vi.fn();
    const unsub = p.subscribe(fn);
    const s1 = p.getSnapshot();
    expect(p.getSnapshot()).toBe(s1);
    p.stepForward();
    expect(fn).toHaveBeenCalledTimes(1);
    expect(p.getSnapshot()).not.toBe(s1);
    unsub();
    p.stepForward();
    expect(fn).toHaveBeenCalledTimes(1);
  });

  it("seek clamps to the valid range", () => {
    load(p);
    p.seek(-10);
    expect(p.getSnapshot().position).toBe(0);
    p.seek(10_000_000);
    expect(p.getSnapshot().position).toBe(p.getSnapshot().total);
  });
});
