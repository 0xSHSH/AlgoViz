import { Recorder } from "../recorder";
import type { SortFn } from "../types";

/** Top-down merge sort. Ties take the left element, which keeps the sort stable. */
export const mergeSort: SortFn = (input, options) => {
  const r = new Recorder(input, options);

  const merge = (lo: number, mid: number, hi: number) => {
    r.range(lo, hi, "merge", `Merge the sorted halves [${lo}..${mid}] and [${mid + 1}..${hi}].`);
    const left = r.a.slice(lo, mid + 1);
    const right = r.a.slice(mid + 1, hi + 1);
    let i = 0;
    let j = 0;
    let k = lo;
    while (i < left.length && j < right.length) {
      const diff = r.compareValues(
        lo + i,
        left[i] as number,
        mid + 1 + j,
        right[j] as number,
        `Compare ${left[i]} (left half) with ${right[j]} (right half).`,
      );
      if (diff <= 0) {
        r.write(k++, left[i++] as number, "Take from the left half (ties go left to stay stable).");
      } else {
        r.write(k++, right[j++] as number, "Take the smaller value from the right half.");
      }
    }
    while (i < left.length) r.write(k++, left[i++] as number, "Copy the rest of the left half.");
    while (j < right.length) r.write(k++, right[j++] as number, "Copy the rest of the right half.");
  };

  const sort = (lo: number, hi: number) => {
    if (lo >= hi) return;
    const mid = lo + Math.floor((hi - lo) / 2);
    sort(lo, mid);
    sort(mid + 1, hi);
    merge(lo, mid, hi);
  };

  sort(0, r.length - 1);
  return r.finish();
};
