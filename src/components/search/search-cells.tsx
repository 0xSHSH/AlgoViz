import type { SearchView } from "@/lib/search/timeline";

export type CellState = "idle" | "eliminated" | "checked" | "current" | "found";

export function cellState(i: number, v: SearchView): CellState {
  if (v.result?.found && v.result.index === i) return "found";
  if (v.current === i && v.currentOutcome !== null && v.result === null) return "current";
  if (v.checked.has(i)) return "checked";
  if (v.range && (i < v.range.lo || i > v.range.hi)) return "eliminated";
  return "idle";
}

/** Draws the array as labelled cells. Presentation only. */
export function SearchCells({ view }: { view: SearchView }) {
  // Pointer markers (binary search): L and H are the window edges, M is the one being compared.
  const markers = new Map<number, string>();
  if (view.range && view.result === null) {
    markers.set(view.range.lo, "L");
    const prev = markers.get(view.range.hi);
    markers.set(view.range.hi, prev ? `${prev}H` : "H");
  }
  if (view.current !== null && view.result === null) {
    const prev = markers.get(view.current);
    markers.set(view.current, prev ? `${prev}M` : "M");
  }
  return (
    <div className="rounded-lg border border-line bg-surface p-3" aria-hidden="true">
      <div className="flex flex-wrap gap-x-1.5 gap-y-5 pb-2" data-testid="cells">
        {view.values.map((value, i) => {
          const state = cellState(i, view);
          return (
            <div key={i} className="flex flex-col items-center">
              <div className="scell" data-testid="cell" data-state={state} data-index={i} data-value={value} data-inrange={!!view.range && i >= view.range.lo && i <= view.range.hi}>
                {value}
                {state === "found" && <span className="absolute -right-1 -top-2 rounded-full bg-fg px-1 text-[10px] leading-4 text-bg">✓</span>}
              </div>
              <span className="mt-0.5 text-[10px] leading-none text-muted">{i}</span>
              <span className="h-3 text-[10px] font-bold leading-3 text-accent" data-testid="marker">
                {markers.get(i) ?? ""}
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
}

export const CELL_LEGEND: Array<[CellState, string]> = [
  ["idle", "Not yet checked"],
  ["current", "Being compared"],
  ["checked", "Checked, not a match"],
  ["eliminated", "Ruled out (outside window)"],
  ["found", "Match found"],
];

export function CellLegend() {
  return (
    <ul className="flex flex-wrap gap-x-4 gap-y-2 text-sm" aria-label="Legend">
      {CELL_LEGEND.map(([s, label]) => (
        <li key={s} className="flex items-center gap-2">
          <span className="scell !h-6 !min-w-6" data-state={s} aria-hidden="true" />
          {label}
        </li>
      ))}
      <li className="flex items-center gap-2">
        <span className="font-bold text-accent" aria-hidden="true">L M H</span>
        Window low, middle, high
      </li>
    </ul>
  );
}
