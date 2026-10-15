import { bubbleSort } from "./algorithms/bubble";
import { bucketSort } from "./algorithms/bucket";
import { countingSort } from "./algorithms/counting";
import { heapSort } from "./algorithms/heap";
import { insertionSort } from "./algorithms/insertion";
import { mergeSort } from "./algorithms/merge";
import { quickSort } from "./algorithms/quick";
import { radixSort } from "./algorithms/radix";
import { selectionSort } from "./algorithms/selection";
import { shellSort } from "./algorithms/shell";
import { MAX_ENGINE_INPUT, type AlgorithmId, type AlgorithmInfo, type SortFn } from "./types";

interface Entry {
  info: AlgorithmInfo;
  run: SortFn;
}

const entries: Entry[] = [
  {
    run: bubbleSort,
    info: {
      id: "bubble",
      name: "Bubble Sort",
      complexity: { best: "O(n)", average: "O(n²)", worst: "O(n²)", space: "O(1)" },
      stable: true,
      inPlace: true,
      comparisonBased: true,
      summary:
        "Repeatedly compares neighbouring elements and swaps them when they are out of order, so the largest remaining value drifts to the end on each pass. This version stops early if a pass makes no swaps, which gives the O(n) best case on sorted input.",
      prerequisites: "None. Works on any comparable values, including negatives and duplicates.",
      pseudocode: [
        "for pass = 0 to n - 2:",
        "  swapped = false",
        "  for j = 0 to n - pass - 2:",
        "    if a[j] > a[j + 1]: swap(a[j], a[j + 1]); swapped = true",
        "  if not swapped: stop",
      ],
      operationsNote: "Counts comparisons and swaps.",
    },
  },
  {
    run: selectionSort,
    info: {
      id: "selection",
      name: "Selection Sort",
      complexity: { best: "O(n²)", average: "O(n²)", worst: "O(n²)", space: "O(1)" },
      stable: false,
      inPlace: true,
      comparisonBased: true,
      summary:
        "Finds the smallest element in the unsorted part and swaps it to the front. It always makes about n²/2 comparisons, but never more than n − 1 swaps, which is its one practical advantage.",
      prerequisites: "None.",
      pseudocode: [
        "for i = 0 to n - 2:",
        "  min = i",
        "  for j = i + 1 to n - 1:",
        "    if a[j] < a[min]: min = j",
        "  swap(a[i], a[min])",
      ],
      operationsNote: "Counts comparisons and swaps. Swaps are at most n − 1.",
    },
  },
  {
    run: insertionSort,
    info: {
      id: "insertion",
      name: "Insertion Sort",
      complexity: { best: "O(n)", average: "O(n²)", worst: "O(n²)", space: "O(1)" },
      stable: true,
      inPlace: true,
      comparisonBased: true,
      summary:
        "Grows a sorted prefix one element at a time: it lifts the next element, shifts larger sorted elements one place right, and drops the lifted element into the gap. Very fast on nearly sorted data.",
      prerequisites: "None.",
      pseudocode: [
        "for i = 1 to n - 1:",
        "  held = a[i]; j = i - 1",
        "  while j >= 0 and a[j] > held:",
        "    a[j + 1] = a[j]; j = j - 1",
        "  a[j + 1] = held",
      ],
      operationsNote: "Counts comparisons and writes (each shift is a write, not a swap).",
    },
  },
  {
    run: mergeSort,
    info: {
      id: "merge",
      name: "Merge Sort",
      complexity: { best: "O(n log n)", average: "O(n log n)", worst: "O(n log n)", space: "O(n)" },
      stable: true,
      inPlace: false,
      comparisonBased: true,
      summary:
        "Splits the array in half, sorts each half recursively, then merges the two sorted halves into one. The merge copies values into a temporary buffer, so it needs O(n) extra space and does its work through writes rather than swaps.",
      prerequisites: "None.",
      pseudocode: [
        "mergeSort(lo, hi):",
        "  if lo >= hi: return",
        "  mid = (lo + hi) / 2",
        "  mergeSort(lo, mid); mergeSort(mid + 1, hi)",
        "  merge(lo, mid, hi)   // take the smaller front value; ties go left",
      ],
      operationsNote: "Counts comparisons and writes. No swaps: merging overwrites positions from a buffer.",
    },
  },
  {
    run: quickSort,
    info: {
      id: "quick",
      name: "Quick Sort",
      complexity: { best: "O(n log n)", average: "O(n log n)", worst: "O(n²)", space: "O(log n)" },
      stable: false,
      inPlace: true,
      comparisonBased: true,
      summary:
        "Picks a pivot, partitions the range so smaller values are left of it and larger values right, then sorts each side. This version uses Lomuto partitioning with the last element as pivot, so already sorted or reverse-sorted input triggers the O(n²) worst case. Space is the recursion stack: O(log n) on average, O(n) in the worst case.",
      prerequisites: "None.",
      pseudocode: [
        "quickSort(lo, hi):",
        "  if lo >= hi: return",
        "  pivot = a[hi]; i = lo - 1",
        "  for j = lo to hi - 1:",
        "    if a[j] < pivot: i = i + 1; swap(a[i], a[j])",
        "  swap(a[i + 1], a[hi])",
        "  quickSort(lo, i); quickSort(i + 2, hi)",
      ],
      operationsNote: "Counts comparisons and swaps.",
    },
  },
  {
    run: heapSort,
    info: {
      id: "heap",
      name: "Heap Sort",
      complexity: { best: "O(n log n)", average: "O(n log n)", worst: "O(n log n)", space: "O(1)" },
      stable: false,
      inPlace: true,
      comparisonBased: true,
      summary:
        "Builds a max-heap inside the array, then repeatedly swaps the maximum to the end and restores the heap on the shrinking front part. Guaranteed O(n log n) with no extra memory, but poor cache behaviour and not stable.",
      prerequisites: "None.",
      pseudocode: [
        "build a max-heap from a[0..n-1]",
        "for end = n - 1 down to 1:",
        "  swap(a[0], a[end])",
        "  siftDown(0, size = end)",
      ],
      operationsNote: "Counts comparisons and swaps.",
    },
  },
  {
    run: shellSort,
    info: {
      id: "shell",
      name: "Shell Sort",
      complexity: { best: "O(n log n)", average: "Depends on the gap sequence", worst: "O(n²)", space: "O(1)" },
      stable: false,
      inPlace: true,
      comparisonBased: true,
      summary:
        "An insertion sort that first sorts elements far apart (a large gap), then shrinks the gap until it reaches 1. Early passes move values long distances cheaply, so the final pass finds the data nearly sorted. This version uses the gap sequence n/2, n/4, …, 1, whose worst case is O(n²); better sequences exist.",
      prerequisites: "None.",
      pseudocode: [
        "for gap = n / 2; gap > 0; gap = gap / 2:",
        "  for i = gap to n - 1:",
        "    held = a[i]; j = i",
        "    while j >= gap and a[j - gap] > held:",
        "      a[j] = a[j - gap]; j = j - gap",
        "    a[j] = held",
      ],
      operationsNote: "Counts comparisons and writes (gapped shifts).",
    },
  },
  {
    run: countingSort,
    info: {
      id: "counting",
      name: "Counting Sort",
      complexity: { best: "O(n + k)", average: "O(n + k)", worst: "O(n + k)", space: "O(n + k)" },
      stable: true,
      inPlace: false,
      comparisonBased: false,
      summary:
        "Never compares two elements. It counts how many times each value occurs, turns the counts into end positions with a running total, and places every element directly in its output slot. k is the size of the value range.",
      prerequisites: "Integers only. Memory grows with the value range k = max − min + 1; this app limits k to 100,000 (the input box accepts −999 to 999).",
      pseudocode: [
        "min, max = range of a; counts[0..max-min] = 0",
        "for each x in a: counts[x - min]++",
        "for k = 1 to max - min: counts[k] += counts[k - 1]",
        "for i = n - 1 down to 0:   // right to left keeps it stable",
        "  counts[a[i] - min]--; out[counts[a[i] - min]] = a[i]",
        "copy out back into a",
      ],
      operationsNote: "No comparisons. Counts reads (inspecting an element) and writes (copying the output back).",
    },
  },
  {
    run: radixSort,
    info: {
      id: "radix",
      name: "Radix Sort (LSD)",
      complexity: { best: "O(d·(n + b))", average: "O(d·(n + b))", worst: "O(d·(n + b))", space: "O(n + b)" },
      stable: true,
      inPlace: false,
      comparisonBased: false,
      summary:
        "Sorts by one decimal digit at a time, from the least significant digit to the most significant, using a stable counting sort for each digit. Because each pass is stable, earlier passes are preserved. d is the number of digits and b is the base (10). Negative numbers are handled by subtracting the minimum first.",
      prerequisites: "Integers only.",
      pseudocode: [
        "shift all keys so the minimum is 0",
        "for each digit position from least to most significant:",
        "  stable counting sort of a by that digit",
      ],
      operationsNote: "No comparisons. Counts reads and writes (one full rewrite per digit pass).",
    },
  },
  {
    run: bucketSort,
    info: {
      id: "bucket",
      name: "Bucket Sort",
      complexity: { best: "O(n + k)", average: "O(n + k)", worst: "O(n²)", space: "O(n + k)" },
      stable: true,
      inPlace: false,
      comparisonBased: false,
      summary:
        "Spreads the values over n equal-width buckets by value, sorts each small bucket with insertion sort, then concatenates the buckets. It is fast when values are spread evenly; if most values land in one bucket, it degrades to the O(n²) of insertion sort. Average-case figures assume roughly uniform input.",
      prerequisites: "Works best on roughly uniformly distributed values. Handles negatives and duplicates.",
      pseudocode: [
        "create n empty buckets",
        "for each x in a: put x in bucket floor((x - min) * n / (max - min + 1))",
        "insertion-sort each bucket",
        "concatenate buckets back into a",
      ],
      operationsNote: "Distribution uses reads and the final concatenation uses writes. Sorting inside each bucket is not animated.",
    },
  },
];

export const ALGORITHM_IDS = entries.map((e) => e.info.id) as AlgorithmId[];
export const ALGORITHMS: readonly AlgorithmInfo[] = entries.map((e) => e.info);

const byId = new Map<AlgorithmId, Entry>(entries.map((e) => [e.info.id, e]));

export function getAlgorithm(id: AlgorithmId): AlgorithmInfo {
  const e = byId.get(id);
  if (!e) throw new Error(`Unknown algorithm: ${id}`);
  return e.info;
}

export function runAlgorithm(id: AlgorithmId, input: readonly number[], options?: Parameters<SortFn>[1]) {
  const e = byId.get(id);
  if (!e) throw new Error(`Unknown algorithm: ${id}`);
  if (input.length > MAX_ENGINE_INPUT) {
    throw new RangeError(`Input has ${input.length} elements; the engine supports at most ${MAX_ENGINE_INPUT}.`);
  }
  return e.run(input, options);
}

export function isAlgorithmId(value: string): value is AlgorithmId {
  return byId.has(value as AlgorithmId);
}
