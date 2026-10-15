import { Recorder } from "../recorder";
import { MAX_VALUE_RANGE, type SortFn } from "../types";

const AUX_DISPLAY_LIMIT = 2048;

/** Stable counting sort. Integers only; the value range (max - min + 1) is limited. */
export const countingSort: SortFn = (input, options) => {
  const r = new Recorder(input, options);
  const n = r.length;
  if (n === 0) return r.finish();

  const values = [...input];
  const keys = values.map((v) => r.keyOfValue(v));
  if (!keys.every(Number.isInteger)) throw new RangeError("Counting sort requires integer keys.");
  const min = Math.min(...keys);
  const max = Math.max(...keys);
  const range = max - min + 1;
  if (range > MAX_VALUE_RANGE) {
    throw new RangeError(`Counting sort supports a value range up to ${MAX_VALUE_RANGE}; got ${range}.`);
  }

  const counts = new Array<number>(range).fill(0);
  for (let i = 0; i < n; i++) {
    r.read(i, `Count the value ${values[i]}.`);
    counts[(keys[i] as number) - min] = (counts[(keys[i] as number) - min] as number) + 1;
  }
  if (range <= AUX_DISPLAY_LIMIT) r.aux(`counts (value ${min}..${max})`, counts, "Occurrences of each value.");

  for (let k = 1; k < range; k++) counts[k] = (counts[k] as number) + (counts[k - 1] as number);
  if (range <= AUX_DISPLAY_LIMIT) r.aux(`prefix sums (value ${min}..${max})`, counts, "Each entry is the end position of that value.");

  const output = new Array<number>(n);
  for (let i = n - 1; i >= 0; i--) {
    const slot = (keys[i] as number) - min;
    counts[slot] = (counts[slot] as number) - 1;
    output[counts[slot] as number] = values[i] as number;
    r.read(i, `Place ${values[i]} at output position ${counts[slot]} (scanning right to left keeps it stable).`);
  }
  for (let p = 0; p < n; p++) r.write(p, output[p] as number, "Copy the output array back into the input.");
  return r.finish();
};
