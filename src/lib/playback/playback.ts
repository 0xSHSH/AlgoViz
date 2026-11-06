import { BASE_STEPS_PER_SECOND } from "../engine/player";

/** Anything with a position over a fixed list of steps that can move both ways. */
export interface Cursor {
  readonly position: number;
  readonly total: number;
  forward(): boolean;
  backward(): boolean;
  seek(position: number): void;
}

export type PlaybackStatus = "idle" | "playing" | "paused" | "completed";

export interface PlaybackSnapshot<V> {
  status: PlaybackStatus;
  position: number;
  total: number;
  speed: number;
  /** Module-specific state derived from the cursor (what to draw). */
  view: V;
}

const MIN_TICK_MS = 16;
type Listener = () => void;

/**
 * Generic playback state machine shared by the searching, graph and DP modules.
 * Cancellation works through `runId`: any call that stops or replaces playback bumps it, so a
 * tick from a cancelled run can never touch state.
 */
export class Playback<C extends Cursor, V> {
  private cursor: C;
  private playing = false;
  private speed = 1;
  private timer: ReturnType<typeof setTimeout> | null = null;
  private runId = 0;
  private listeners = new Set<Listener>();
  private snapshot: PlaybackSnapshot<V>;

  constructor(
    initial: C,
    private readonly project: (cursor: C) => V,
  ) {
    this.cursor = initial;
    this.snapshot = this.build();
  }

  subscribe = (l: Listener): (() => void) => {
    this.listeners.add(l);
    return () => this.listeners.delete(l);
  };
  getSnapshot = (): PlaybackSnapshot<V> => this.snapshot;

  /** Replace the run. Cancels anything in progress. */
  load(cursor: C): void {
    this.halt();
    this.cursor = cursor;
    this.emit();
  }

  play(): void {
    if (this.cursor.total === 0 || this.playing) return;
    if (this.cursor.position >= this.cursor.total) this.cursor.seek(0);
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
    this.cursor.forward();
    this.emit();
  }
  stepBackward(): void {
    this.halt();
    this.cursor.backward();
    this.emit();
  }
  restart(): void {
    this.halt();
    this.cursor.seek(0);
    this.emit();
  }
  skipToEnd(): void {
    this.halt();
    this.cursor.seek(this.cursor.total);
    this.emit();
  }
  seek(position: number): void {
    this.halt();
    this.cursor.seek(position);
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
  dispose(): void {
    this.halt();
  }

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
    const sps = BASE_STEPS_PER_SECOND * this.speed;
    const interval = Math.max(MIN_TICK_MS, 1000 / sps);
    const batch = Math.max(1, Math.round((interval * sps) / 1000));
    this.timer = setTimeout(() => {
      if (myRun !== this.runId || !this.playing) return;
      this.timer = null;
      for (let k = 0; k < batch && this.cursor.forward(); k++) {
        /* advance */
      }
      if (this.cursor.position >= this.cursor.total) this.halt();
      else this.schedule();
      this.emit();
    }, interval);
  }
  private status(): PlaybackStatus {
    const c = this.cursor;
    if (c.total === 0) return "idle";
    if (c.position >= c.total) return "completed";
    if (this.playing) return "playing";
    return c.position === 0 ? "idle" : "paused";
  }
  private build(): PlaybackSnapshot<V> {
    return {
      status: this.status(),
      position: this.cursor.position,
      total: this.cursor.total,
      speed: this.speed,
      view: this.project(this.cursor),
    };
  }
  private emit(): void {
    this.snapshot = this.build();
    for (const l of [...this.listeners]) l();
  }
}
