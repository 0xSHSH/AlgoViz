import { describeEvent } from "./describe";
import { Timeline, type Highlights, type Stats } from "./timeline";
import type { SortEvent } from "./types";

export type PlayerStatus = "idle" | "playing" | "paused" | "completed";

export interface PlayerSnapshot {
  status: PlayerStatus;
  position: number;
  total: number;
  speed: number;
  values: readonly number[];
  initial: readonly number[];
  sorted: ReadonlySet<number>;
  highlights: Highlights;
  stats: Stats;
  aux: { name: string; values: readonly number[] } | null;
  description: string;
  done: boolean;
}

/** Steps per second at 1x. */
export const BASE_STEPS_PER_SECOND = 8;
export const SPEEDS = [0.25, 0.5, 1, 2, 4, 8, 16, 32, 64, 128] as const;
const MIN_TICK_MS = 16;

type Listener = () => void;

/**
 * Playback state machine around a Timeline. All mutation goes through methods that bump
 * `runId` or clear the timer, so a callback from a cancelled run can never touch state.
 */
export class Player {
  private timeline = new Timeline([], []);
  private playing = false;
  private speed = 1;
  private timer: ReturnType<typeof setTimeout> | null = null;
  private runId = 0;
  private listeners = new Set<Listener>();
  private snapshot: PlayerSnapshot;

  constructor() {
    this.snapshot = this.build();
  }

  subscribe = (listener: Listener): (() => void) => {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  };

  getSnapshot = (): PlayerSnapshot => this.snapshot;

  /** Replace the run. Any playback in progress is cancelled first. */
  load(initial: readonly number[], events: readonly SortEvent[]): void {
    this.halt();
    this.timeline = new Timeline(initial, events);
    this.emit();
  }

  play(): void {
    if (this.timeline.total === 0 || this.playing) return;
    if (this.timeline.atEnd) this.timeline.seek(0);
    this.playing = true;
    this.schedule();
    this.emit();
  }

  pause(): void {
    if (!this.playing) return;
    this.halt();
    this.emit();
  }

  toggle(): void {
    if (this.playing) this.pause();
    else this.play();
  }

  stepForward(): void {
    this.halt();
    this.timeline.forward();
    this.emit();
  }

  stepBackward(): void {
    this.halt();
    this.timeline.backward();
    this.emit();
  }

  /** Go back to the first step and stop. */
  restart(): void {
    this.halt();
    this.timeline.seek(0);
    this.emit();
  }

  /** Jump to the end state and stop. */
  skipToEnd(): void {
    this.halt();
    this.timeline.seek(this.timeline.total);
    this.emit();
  }

  seek(position: number): void {
    this.halt();
    this.timeline.seek(position);
    this.emit();
  }

  setSpeed(speed: number): void {
    if (!Number.isFinite(speed) || speed <= 0) return;
    this.speed = speed;
    if (this.playing) {
      this.clearTimer();
      this.schedule();
    }
    this.emit();
  }

  /** Stop any pending tick. Listeners are removed by their own unsubscribe (StrictMode-safe). */
  dispose(): void {
    this.halt();
  }

  // ---- internals ----

  /** Stop playing and invalidate any pending tick. */
  private halt(): void {
    this.playing = false;
    this.runId++;
    this.clearTimer();
  }

  private clearTimer(): void {
    if (this.timer !== null) {
      clearTimeout(this.timer);
      this.timer = null;
    }
  }

  private schedule(): void {
    const myRun = this.runId;
    const stepsPerSecond = BASE_STEPS_PER_SECOND * this.speed;
    const interval = Math.max(MIN_TICK_MS, 1000 / stepsPerSecond);
    const batch = Math.max(1, Math.round((interval * stepsPerSecond) / 1000));
    this.timer = setTimeout(() => {
      if (myRun !== this.runId || !this.playing) return; // cancelled run
      this.timer = null;
      for (let k = 0; k < batch && this.timeline.forward(); k++) {
        /* advance */
      }
      if (this.timeline.atEnd) {
        this.playing = false;
        this.runId++;
      } else {
        this.schedule();
      }
      this.emit();
    }, interval);
  }

  private status(): PlayerStatus {
    const t = this.timeline;
    if (t.total === 0) return "idle";
    if (t.atEnd) return "completed";
    if (this.playing) return "playing";
    return t.atStart ? "idle" : "paused";
  }

  private build(): PlayerSnapshot {
    const t = this.timeline;
    return {
      status: this.status(),
      position: t.position,
      total: t.total,
      speed: this.speed,
      values: [...t.values],
      initial: t.initial,
      sorted: new Set(t.sorted),
      highlights: t.highlights,
      stats: t.stats,
      aux: t.aux,
      description: describeEvent(t.current, t.values),
      done: t.done,
    };
  }

  private emit(): void {
    this.snapshot = this.build();
    for (const l of [...this.listeners]) l();
  }
}
