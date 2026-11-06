import { outcomeOf, UnsortedInputError, type SearchEvent, type SearchFn } from "./types";

/** First index i where input[i] < input[i-1], or -1 if the array is sorted ascending. */
export function firstUnsortedIndex(input: readonly number[]): number {
  for (let i = 1; i < input.length; i++) if ((input[i] as number) < (input[i - 1] as number)) return i;
  return -1;
}

export function isSortedAscending(input: readonly number[]): boolean {
  return firstUnsortedIndex(input) === -1;
}

/** Linear search: checks each element in order and returns the first match. */
export const linearSearch: SearchFn = (input, target) => {
  const events: SearchEvent[] = [];
  for (let i = 0; i < input.length; i++) {
    const value = input[i] as number;
    const outcome = outcomeOf(value, target);
    events.push({ type: "compare", index: i, value, target, outcome });
    if (outcome === "equal") {
      events.push({ type: "found", index: i, note: `Found ${target} at index ${i}.` });
      return events;
    }
  }
  events.push({ type: "notFound", note: `${target} is not in the array.` });
  return events;
};

/**
 * Iterative binary search on an ascending array. Throws UnsortedInputError otherwise.
 * With duplicates it returns whichever matching index the halving reaches first.
 */
export const binarySearch: SearchFn = (input, target) => {
  const bad = firstUnsortedIndex(input);
  if (bad !== -1) throw new UnsortedInputError(bad, input[bad - 1] as number, input[bad] as number);

  const events: SearchEvent[] = [];
  let lo = 0;
  let hi = input.length - 1;
  while (lo <= hi) {
    events.push({ type: "range", lo, hi, note: `The target can only be in positions ${lo + 1} to ${hi + 1}.` });
    const mid = lo + Math.floor((hi - lo) / 2);
    const value = input[mid] as number;
    const outcome = outcomeOf(value, target);
    events.push({ type: "compare", index: mid, value, target, outcome });
    if (outcome === "equal") {
      events.push({ type: "found", index: mid, note: `Found ${target} at index ${mid}.` });
      return events;
    }
    if (outcome === "less") lo = mid + 1;
    else hi = mid - 1;
  }
  events.push({ type: "notFound", note: `The window is empty, so ${target} is not in the array.` });
  return events;
};
