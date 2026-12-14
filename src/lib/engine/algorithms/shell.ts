import { Recorder } from "../recorder";
import type { SortFn } from "../types";

/** Shell sort using Shell's original gap sequence: n/2, n/4, ... 1. */
export const shellSort: SortFn = (input, options) => {
  const r = new Recorder(input, options);
  const n = r.length;
  for (let gap = Math.floor(n / 2); gap > 0; gap = Math.floor(gap / 2)) {
    r.range(0, n - 1, `gap ${gap}`, `Gapped insertion sort with gap ${gap}.`);
    for (let i = gap; i < n; i++) {
      const held = r.val(i);
      let j = i;
      while (j >= gap) {
        if (r.compareValues(i, held, j - gap, r.val(j - gap), `Compare the held value ${held} with ${r.val(j - gap)}.`) < 0) {
          r.write(j, r.val(j - gap), `Shift the value ${gap} place(s) to the right.`);
          j -= gap;
        } else {
          break;
        }
      }
      if (j !== i) r.write(j, held, "Insert the held value into its gapped position.");
    }
  }
  return r.finish();
};
