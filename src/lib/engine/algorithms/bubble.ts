import { Recorder } from "../recorder";
import type { SortFn } from "../types";

/** Bubble sort with early exit when a full pass makes no swap. */
export const bubbleSort: SortFn = (input, options) => {
  const r = new Recorder(input, options);
  const n = r.length;
  for (let pass = 0; pass < n - 1; pass++) {
    let swapped = false;
    for (let j = 0; j < n - pass - 1; j++) {
      if (r.compare(j, j + 1) > 0) {
        r.swap(j, j + 1, "Left value is larger, so the pair is swapped.");
        swapped = true;
      }
    }
    r.sorted(n - pass - 1, "The largest remaining value has bubbled to the end.");
    if (!swapped) break;
  }
  return r.finish();
};
