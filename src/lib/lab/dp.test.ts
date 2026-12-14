import { it, expect } from "vitest";
import { table } from "./dp";
it("tabulates Fibonacci bases and recurrence", () => {
  expect(table("Fibonacci", "8", "").cells.map((x) => x.value)).toEqual([
    0, 1, 1, 2, 3, 5, 8, 13, 21,
  ]);
  expect(() => table("Fibonacci", "41", "")).toThrow();
});
it("optimizes coin count rather than using greedy choice", () => {
  expect(table("Coin change", "6", "1 3 4").cells.at(-1)?.value).toBe(2);
  expect(table("Coin change", "7", "2 4").cells.at(-1)?.value).toBe(Infinity);
  expect(() => table("Coin change", "2", "0")).toThrow();
});
it("fills prefix matrix including empty prefixes", () => {
  const run = table("Longest common subsequence", "ABCBDAB", "BDCABA");
  expect(run.cells).toHaveLength(56);
  expect(run.cells.at(-1)?.value).toBe(4);
  expect(() => table("Longest common subsequence", "AB", "")).toThrow();
});
