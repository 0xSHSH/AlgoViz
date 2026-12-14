import { Recorder } from "../recorder";
import type { SortFn } from "../types";

/**
 * Bucket sort with n buckets over [min, max]. Elements are distributed in input order and each
 * bucket is insertion-sorted with a strict comparison, so the whole sort is stable.
 */
export const bucketSort: SortFn = (input, options) => {
  const r = new Recorder(input, options);
  const n = r.length;
  if (n === 0) return r.finish();

  const values = [...input];
  const keys = values.map((v) => r.keyOfValue(v));
  const min = Math.min(...keys);
  const max = Math.max(...keys);
  const span = max - min + 1;
  const bucketCount = n;
  const buckets: number[][] = Array.from({ length: bucketCount }, () => []);

  for (let i = 0; i < n; i++) {
    const b = Math.floor((((keys[i] as number) - min) * bucketCount) / span);
    (buckets[b] as number[]).push(values[i] as number);
    r.read(i, `Put ${values[i]} into bucket ${b}.`);
  }
  r.aux("bucket sizes", buckets.map((b) => b.length), "How many values landed in each bucket.");

  for (const bucket of buckets) {
    for (let i = 1; i < bucket.length; i++) {
      const held = bucket[i] as number;
      let j = i - 1;
      while (j >= 0 && r.keyOfValue(bucket[j] as number) > r.keyOfValue(held)) {
        bucket[j + 1] = bucket[j] as number;
        j--;
      }
      bucket[j + 1] = held;
    }
  }

  let p = 0;
  for (const bucket of buckets) {
    for (const v of bucket) r.write(p++, v, "Concatenate the sorted buckets back into the array.");
  }
  return r.finish();
};
