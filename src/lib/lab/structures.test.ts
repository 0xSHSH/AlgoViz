import { expect, it } from "vitest";
import { model, type Structure } from "./structures";
const seed = [7, 2, 12, 4].map((key) => ({ key, remove: false }));
function remove(kind: Structure, key = 7) {
  return model(kind, [...seed, { key, remove: true }]).flatMap((r) => r.values);
}
it("shifts suffix and relinks list", () => {
  expect(remove("Array", 2)).toEqual([7, 12, 4]);
  expect(remove("Linked list", 2)).toEqual([4, 12, 7]);
});
it("distinguishes LIFO and FIFO", () => {
  expect(remove("Stack")).toEqual([7, 2, 12]);
  expect(remove("Queue")).toEqual([2, 12, 4]);
});
it("deletes a root with two children", () =>
  expect(remove("Binary search tree")).toEqual([12, 2, 4]));
it("restores heap after extraction", () =>
  expect(remove("Min heap")).toEqual([4, 7, 12]));
it("preserves colliding keys and normalizes negative keys", () => {
  expect(remove("Hash table")).toEqual([2, 12, 4]);
  expect(
    model("Hash table", [...seed, { key: -3, remove: false }])[2]?.values,
  ).toEqual([7, 2, 12, -3]);
});
it("bounds operations and keys", () => {
  expect(() => model("Stack", Array(41).fill(seed[0]))).toThrow();
  expect(() => model("Queue", [{ key: 1.2, remove: false }])).toThrow();
});
