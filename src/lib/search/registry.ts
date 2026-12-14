import { binarySearch, linearSearch } from "./algorithms";
import type { SearchAlgorithmId, SearchAlgorithmInfo, SearchEvent, SearchFn } from "./types";

export const MAX_SEARCH_INPUT = 1000;

const entries: Array<{ info: SearchAlgorithmInfo; run: SearchFn }> = [
  {
    run: linearSearch,
    info: {
      id: "linear",
      name: "Linear Search",
      complexity: { best: "O(1)", average: "O(n)", worst: "O(n)", space: "O(1)" },
      requiresSorted: false,
      summary:
        "Looks at each element from the start until it finds the target or runs out of elements. It is the simplest search and works on any array, sorted or not. The best case is when the target is first; the worst case is when it is last or missing.",
      prerequisites: "None. The array does not need to be sorted.",
      pseudocode: ["for i = 0 to n - 1:", "  if a[i] == target: return i", "return not found"],
      notes: "Each comparison checks one element, so comparisons equal the number of elements looked at. It returns the first match.",
    },
  },
  {
    run: binarySearch,
    info: {
      id: "binary",
      name: "Binary Search",
      complexity: { best: "O(1)", average: "O(log n)", worst: "O(log n)", space: "O(1)" },
      requiresSorted: true,
      summary:
        "Compares the target with the middle of a sorted window and throws away the half that cannot contain it, repeating until it finds the target or the window is empty. Each step halves the window, so 1,000 elements need at most 10 comparisons. This version is iterative, so it uses constant extra space.",
      prerequisites:
        "The array must be sorted in ascending order. With duplicate values it returns whichever matching position the halving reaches first, not necessarily the first or last.",
      pseudocode: [
        "lo = 0; hi = n - 1",
        "while lo <= hi:",
        "  mid = lo + (hi - lo) / 2",
        "  if a[mid] == target: return mid",
        "  if a[mid] < target: lo = mid + 1",
        "  else: hi = mid - 1",
        "return not found",
      ],
      notes: "Each comparison also discards half of the remaining window. The L, M and H markers show the window edges and the middle.",
    },
  },
];

export const SEARCH_ALGORITHMS: readonly SearchAlgorithmInfo[] = entries.map((e) => e.info);

export function isSearchAlgorithmId(v: string): v is SearchAlgorithmId {
  return entries.some((e) => e.info.id === v);
}

export function getSearchAlgorithm(id: SearchAlgorithmId): SearchAlgorithmInfo {
  const e = entries.find((x) => x.info.id === id);
  if (!e) throw new Error(`Unknown search algorithm: ${id}`);
  return e.info;
}

export function runSearch(id: SearchAlgorithmId, input: readonly number[], target: number): SearchEvent[] {
  const e = entries.find((x) => x.info.id === id);
  if (!e) throw new Error(`Unknown search algorithm: ${id}`);
  if (input.length > MAX_SEARCH_INPUT) throw new RangeError(`Input has ${input.length} elements; the maximum is ${MAX_SEARCH_INPUT}.`);
  if (!Number.isInteger(target)) throw new RangeError("The target must be a whole number.");
  return e.run(input, target);
}
