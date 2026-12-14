import { Recorder } from "../recorder";
import type { SortFn } from "../types";

/** Insertion sort that shifts larger elements right (writes) and drops the held value in. */
export const insertionSort: SortFn = (input, options) => {
  const r = new Recorder(input, options);
  const n = r.length;
  for (let i = 1; i < n; i++) {
    const held = r.val(i);
    let j = i - 1;
    while (j >= 0) {
      if (r.compareValues(i, held, j, r.val(j), `Compare the held value ${held} with ${r.val(j)}.`) < 0) {
        r.write(j + 1, r.val(j), "Shift the larger value one place to the right.");
        j--;
      } else {
        break;
      }
    }
    if (j + 1 !== i) r.write(j + 1, held, "Insert the held value into its place.");
  }
  return r.finish();
};
