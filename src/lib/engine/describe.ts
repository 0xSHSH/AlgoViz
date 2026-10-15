import type { SortEvent } from "./types";

/** Plain-English description of the step just applied. Prefers the algorithm's own note. */
export function describeEvent(event: SortEvent | null, values: readonly number[]): string {
  if (!event) return "Ready. Press Play or Step to begin.";
  const v = (i: number) => String(values[i]);
  const base = (() => {
    switch (event.type) {
      case "compare":
        return `Compare ${v(event.i)} (position ${event.i + 1}) with ${v(event.j)} (position ${event.j + 1}).`;
      case "read":
        return `Read the value ${v(event.index)} at position ${event.index + 1}.`;
      case "swap":
        return `Swap positions ${event.i + 1} and ${event.j + 1}.`;
      case "write":
        return `Write ${event.value} to position ${event.index + 1}.`;
      case "pivot":
        return `Position ${event.index + 1} (value ${v(event.index)}) is the pivot.`;
      case "range":
        return `Working on positions ${event.lo + 1} to ${event.hi + 1} (${event.label}).`;
      case "aux":
        return `Auxiliary data: ${event.name}.`;
      case "sorted":
        return `Position ${event.index + 1} is in its final place.`;
      case "complete":
        return "Done. The array is sorted.";
    }
  })();
  // Notes explain *why*; keep the factual line first and add the note when it adds meaning.
  return event.note && event.type !== "complete" && !event.note.startsWith("Compare") ? `${base} ${event.note}` : event.note?.startsWith("Compare") ? event.note : base;
}
