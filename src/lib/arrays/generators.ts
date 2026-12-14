import { MAX_ARRAY_SIZE, MIN_ARRAY_SIZE, RANDOM_MAX, RANDOM_MIN } from "./limits";
import { createRng, randomInt } from "./random";

export type ArrayKind = "random" | "nearlySorted" | "reversed" | "duplicates" | "sorted";

export const ARRAY_KINDS: ReadonlyArray<{ id: ArrayKind; label: string }> = [
  { id: "random", label: "Random" },
  { id: "nearlySorted", label: "Nearly sorted" },
  { id: "reversed", label: "Reversed" },
  { id: "duplicates", label: "Many duplicates" },
];

/** Presets for the searching module, where a sorted array is the most useful starting point. */
export const SEARCH_ARRAY_KINDS: ReadonlyArray<{ id: ArrayKind; label: string }> = [
  { id: "sorted", label: "Sorted" },
  { id: "random", label: "Random (unsorted)" },
  { id: "duplicates", label: "Many duplicates" },
];

export function clampSize(size: number): number {
  if (!Number.isFinite(size)) return MIN_ARRAY_SIZE;
  return Math.max(MIN_ARRAY_SIZE, Math.min(MAX_ARRAY_SIZE, Math.floor(size)));
}

export function shuffled(values: readonly number[], seed: number): number[] {
  const rng = createRng(seed);
  const out = [...values];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [out[i], out[j]] = [out[j] as number, out[i] as number];
  }
  return out;
}

/** Deterministic for a given (kind, size, seed). */
export function generateArray(kind: ArrayKind, size: number, seed: number): number[] {
  const n = clampSize(size);
  const rng = createRng(seed);
  const random = () => randomInt(rng, RANDOM_MIN, RANDOM_MAX);

  switch (kind) {
    case "random":
      return Array.from({ length: n }, random);
    case "sorted":
      return Array.from({ length: n }, random).sort((a, b) => a - b);
    case "reversed":
      return Array.from({ length: n }, random).sort((a, b) => b - a);
    case "nearlySorted": {
      const out = Array.from({ length: n }, random).sort((a, b) => a - b);
      const swaps = Math.max(1, Math.floor(n * 0.1));
      for (let k = 0; k < swaps; k++) {
        const i = randomInt(rng, 0, n - 1);
        const j = Math.min(n - 1, i + randomInt(rng, 1, 3));
        [out[i], out[j]] = [out[j] as number, out[i] as number];
      }
      return out;
    }
    case "duplicates": {
      const distinct = Math.max(2, Math.min(5, Math.floor(n / 4)));
      const palette = Array.from({ length: distinct }, random);
      return Array.from({ length: n }, () => palette[randomInt(rng, 0, distinct - 1)] as number);
    }
  }
}
