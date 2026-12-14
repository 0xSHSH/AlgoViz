import { Recorder } from "../recorder";
import type { SortFn } from "../types";

export const selectionSort: SortFn = (input, options) => {
  const r = new Recorder(input, options);
  const n = r.length;
  for (let i = 0; i < n - 1; i++) {
    let min = i;
    for (let j = i + 1; j < n; j++) {
      if (r.compare(j, min) < 0) min = j;
    }
    r.swap(i, min, "Move the smallest remaining value to the front of the unsorted part.");
    r.sorted(i);
  }
  if (n > 0) r.sorted(n - 1);
  return r.finish();
};
