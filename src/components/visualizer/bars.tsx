import type { Highlights } from "@/lib/engine/timeline";

export type BarState = "idle" | "compare" | "swap" | "write" | "read" | "pivot" | "sorted";

export function barState(i: number, h: Highlights, sorted: ReadonlySet<number>, done: boolean): BarState {
  if (done || sorted.has(i)) return "sorted";
  if (h.swapping.includes(i)) return "swap";
  if (h.writing.includes(i)) return "write";
  if (h.comparing.includes(i)) return "compare";
  if (h.reading.includes(i)) return "read";
  if (h.pivot === i) return "pivot";
  return "idle";
}

export const STATE_LABEL: Record<BarState, string> = {
  idle: "Unsorted",
  compare: "Comparing",
  swap: "Swapping",
  write: "Writing",
  read: "Reading",
  pivot: "Pivot",
  sorted: "Sorted",
};

interface BarsProps {
  values: readonly number[];
  /** Used to fix the vertical scale so bars do not rescale while the algorithm runs. */
  scaleFrom: readonly number[];
  highlights: Highlights;
  sorted: ReadonlySet<number>;
  done: boolean;
  heightClass?: string;
}

/** Renders values as bars. Handles negative values with a zero baseline. Presentation only. */
export function Bars({ values, scaleFrom, highlights, sorted, done, heightClass = "h-72 sm:h-96" }: BarsProps) {
  const lo = Math.min(0, ...scaleFrom);
  const hi = Math.max(0, ...scaleFrom);
  const span = hi - lo || 1;
  const showLabels = values.length <= 30;
  const range = highlights.range;

  return (
    <div className={`relative ${heightClass} w-full rounded-lg border border-line bg-surface p-2`} aria-hidden="true">
      {lo < 0 && (
        <div
          className="pointer-events-none absolute left-2 right-2 border-t border-dashed border-muted"
          style={{ top: `calc(8px + (100% - 16px) * ${hi / span})` }}
        />
      )}
      <div className="flex h-full gap-px">
        {values.map((v, i) => {
          const state = barState(i, highlights, sorted, done);
          const bottom = ((Math.min(v, 0) - lo) / span) * 100;
          const height = Math.max((Math.abs(v) / span) * 100, 0.8);
          const inRange = range !== null && i >= range.lo && i <= range.hi;
          return (
            <div
              key={i}
              className={`relative h-full min-w-0 flex-1 ${inRange ? "border-b-4 border-accent" : "border-b-4 border-transparent"}`}
              data-testid="bar-slot"
            >
              <div className="bar" data-state={state} data-testid="bar" data-value={v} style={{ bottom: `${bottom}%`, height: `${height}%` }} />
              {showLabels && (
                <span className="absolute -top-0.5 left-0 right-0 text-center text-[10px] leading-none text-muted sm:text-xs">
                  {v}
                </span>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}

const LEGEND: BarState[] = ["idle", "compare", "swap", "write", "read", "pivot", "sorted"];

export function Legend() {
  return (
    <ul className="flex flex-wrap gap-x-4 gap-y-2 text-sm" aria-label="Legend">
      {LEGEND.map((s) => (
        <li key={s} className="flex items-center gap-2">
          <span className="relative inline-block h-5 w-5 overflow-hidden rounded-sm border border-line" aria-hidden="true">
            <span className="bar !static block h-full w-full" data-state={s} />
          </span>
          {STATE_LABEL[s]}
        </li>
      ))}
      <li className="flex items-center gap-2">
        <span className="inline-block h-1 w-5 bg-accent" aria-hidden="true" />
        Active range
      </li>
    </ul>
  );
}
