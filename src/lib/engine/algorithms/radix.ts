import { Recorder } from "../recorder";
import type { SortFn } from "../types";

const BASE = 10;

/** LSD radix sort in base 10. Integers only; negatives are handled by offsetting by the minimum key. */
export const radixSort: SortFn = (input, options) => {
  const r = new Recorder(input, options);
  const n = r.length;
  if (n === 0) return r.finish();

  let current = [...input];
  const keys = current.map((v) => r.keyOfValue(v));
  if (!keys.every(Number.isInteger)) throw new RangeError("Radix sort requires integer keys.");
  const min = Math.min(...keys);
  const maxOffset = Math.max(...keys) - min;
  const offset = (v: number) => r.keyOfValue(v) - min;

  for (let exp = 1; Math.floor(maxOffset / exp) > 0; exp *= BASE) {
    r.range(0, n - 1, `digit ${exp}`, `Stable counting pass on the digit worth ${exp}.`);
    const counts = new Array<number>(BASE).fill(0);
    const digitOf = (v: number) => Math.floor(offset(v) / exp) % BASE;
    for (let i = 0; i < n; i++) {
      r.read(i, `Digit of ${current[i]} is ${digitOf(current[i] as number)}.`);
      const d = digitOf(current[i] as number);
      counts[d] = (counts[d] as number) + 1;
    }
    r.aux(`digit counts (${exp}s)`, counts);
    for (let d = 1; d < BASE; d++) counts[d] = (counts[d] as number) + (counts[d - 1] as number);
    const output = new Array<number>(n);
    for (let i = n - 1; i >= 0; i--) {
      const d = digitOf(current[i] as number);
      counts[d] = (counts[d] as number) - 1;
      output[counts[d] as number] = current[i] as number;
    }
    for (let p = 0; p < n; p++) r.write(p, output[p] as number, "Write the values back in digit order.");
    current = output;
  }
  return r.finish();
};
