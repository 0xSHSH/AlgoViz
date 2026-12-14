import { BASE_STEPS_PER_SECOND, Player, type PlayerSnapshot } from "./player";
import type { AlgorithmId, SortEvent } from "./types";

export type ComparisonStatus = "idle" | "playing" | "paused" | "completed";

export interface LaneSnapshot {
  id: AlgorithmId;
  snapshot: PlayerSnapshot;
  /** This lane has applied all of its events (other lanes may still be running). */
  finished: boolean;
}

export interface ComparisonSnapshot {
  status: ComparisonStatus;
  /** Shared step counter. Each lane shows min(t, its own total) events. */
  t: number;
  /** Length of the longest lane. */
  maxSteps: number;
  speed: number;
  lanes: readonly LaneSnapshot[];
  /** Wall-clock time spent animating (playing). Includes rendering; not an algorithm measurement. */
  animationMs: number;
}

export interface LaneInput {
  id: AlgorithmId;
  events: readonly SortEvent[];
}

const MIN_TICK_MS = 16;
type Listener = () => void;

/**
 * Plays several algorithms against the same input in lockstep. One shared step counter `t`
 * drives every lane; a lane with fewer events simply stops at its own end while the others
 * continue. Stepping and seeking move `t`, so lanes can never drift apart. Each lane keeps
 * its own independent Timeline/Player state.
 */
export class ComparisonPlayer {
  private lanes: Array<{ id: AlgorithmId; player: Player }> = [];
  private t = 0;
  private maxSteps = 0;
  private playing = false;
  private speed = 1;
  private timer: ReturnType<typeof setTimeout> | null = null;
  private runId = 0;
  private animAccum = 0;
  private animStart: number | null = null;
  private listeners = new Set<Listener>();
  private snapshot: ComparisonSnapshot;

  constructor(private readonly now: () => number = () => performance.now()) {
    this.snapshot = this.build();
  }

  subscribe = (l: Listener): (() => void) => {
    this.listeners.add(l);
    return () => this.listeners.delete(l);
  };
  getSnapshot = (): ComparisonSnapshot => this.snapshot;

  /** Replace all lanes. Cancels any playback and resets time. */
  load(initial: readonly number[], lanes: readonly LaneInput[]): void {
    this.halt();
    for (const l of this.lanes) l.player.dispose();
    this.lanes = lanes.map(({ id, events }) => {
      const player = new Player();
      player.load(initial, events);
      return { id, player };
    });
    this.maxSteps = Math.max(0, ...lanes.map((l) => l.events.length));
    this.t = 0;
    this.animAccum = 0;
    this.emit();
  }

  play(): void {
    if (this.maxSteps === 0 || this.playing) return;
    if (this.t >= this.maxSteps) this.moveTo(0);
    this.playing = true;
    this.animStart = this.now();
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
    this.moveTo(this.t + 1);
    this.emit();
  }

  stepBackward(): void {
    this.halt();
    this.moveTo(this.t - 1);
    this.emit();
  }

  /** Back to step 0, animation time cleared, stopped. */
  restart(): void {
    this.halt();
    this.animAccum = 0;
    this.moveTo(0);
    this.emit();
  }

  skipToEnd(): void {
    this.halt();
    this.moveTo(this.maxSteps);
    this.emit();
  }

  seek(t: number): void {
    this.halt();
    this.moveTo(t);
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
    for (const l of this.lanes) l.player.dispose();
  }

  // ---- internals ----

  private moveTo(t: number): void {
    this.t = Math.max(0, Math.min(this.maxSteps, Math.floor(t)));
    for (const l of this.lanes) {
      const total = l.player.getSnapshot().total;
      l.player.seek(Math.min(this.t, total));
    }
  }

  private halt(): void {
    if (this.playing && this.animStart !== null) this.animAccum += this.now() - this.animStart;
    this.animStart = null;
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
      if (myRun !== this.runId || !this.playing) return; // cancelled run
      this.timer = null;
      this.moveTo(this.t + batch);
      if (this.t >= this.maxSteps) {
        this.halt(); // also closes the animation-time interval
      } else {
        this.schedule();
      }
      this.emit();
    }, interval);
  }

  private status(): ComparisonStatus {
    if (this.maxSteps === 0) return "idle";
    if (this.t >= this.maxSteps) return "completed";
    if (this.playing) return "playing";
    return this.t === 0 ? "idle" : "paused";
  }

  private build(): ComparisonSnapshot {
    const running = this.playing && this.animStart !== null ? this.now() - this.animStart : 0;
    return {
      status: this.status(),
      t: this.t,
      maxSteps: this.maxSteps,
      speed: this.speed,
      lanes: this.lanes.map(({ id, player }) => {
        const snapshot = player.getSnapshot();
        return { id, snapshot, finished: snapshot.total > 0 && snapshot.position >= snapshot.total };
      }),
      animationMs: this.animAccum + running,
    };
  }

  private emit(): void {
    this.snapshot = this.build();
    for (const l of [...this.listeners]) l();
  }
}
