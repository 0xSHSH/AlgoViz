import { Recorder } from "../recorder";
import type { SortFn } from "../types";

export const heapSort: SortFn = (input, options) => {
  const r = new Recorder(input, options);
  const n = r.length;

  const siftDown = (start: number, size: number) => {
    let i = start;
    for (;;) {
      const l = 2 * i + 1;
      const rt = 2 * i + 2;
      let largest = i;
      if (l < size && r.compare(l, largest) > 0) largest = l;
      if (rt < size && r.compare(rt, largest) > 0) largest = rt;
      if (largest === i) return;
      r.swap(i, largest, "A child is larger than its parent: swap to restore the max-heap.");
      i = largest;
    }
  };

  for (let i = Math.floor(n / 2) - 1; i >= 0; i--) siftDown(i, n);
  for (let end = n - 1; end > 0; end--) {
    r.swap(0, end, "Move the heap maximum to its final position.");
    r.sorted(end);
    siftDown(0, end);
  }
  if (n > 0) r.sorted(0);
  return r.finish();
};
