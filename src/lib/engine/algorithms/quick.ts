import { Recorder } from "../recorder";
import type { SortFn } from "../types";

/**
 * Quick sort with Lomuto partitioning and the last element as pivot. Uses an explicit stack
 * (left part processed first) so large sorted inputs cannot overflow the call stack.
 */
export const quickSort: SortFn = (input, options) => {
  const r = new Recorder(input, options);
  const stack: Array<[number, number]> = [[0, r.length - 1]];
  while (stack.length > 0) {
    const [lo, hi] = stack.pop() as [number, number];
    if (lo > hi) continue;
    if (lo === hi) {
      r.sorted(lo, "A single element is already in place.");
      continue;
    }
    r.range(lo, hi, "partition", `Partition [${lo}..${hi}] around the last element.`);
    r.pivot(hi, "The last element is the pivot.");
    let i = lo - 1;
    for (let j = lo; j < hi; j++) {
      if (r.compare(j, hi) < 0) {
        i++;
        r.swap(i, j, "Smaller than the pivot: move it into the left partition.");
      }
    }
    r.swap(i + 1, hi, "Place the pivot between the two partitions.");
    r.sorted(i + 1, "The pivot is now in its final position.");
    stack.push([i + 2, hi]);
    stack.push([lo, i]);
  }
  return r.finish();
};
