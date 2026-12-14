import { it, expect } from "vitest";
import { traceGraph, type Graph } from "./graph";
const run = (m: Graph, s = "0 1 5,0 2 1,2 1 1,1 3 2,2 3 8") =>
  traceGraph(m, 4, s, 0, 3).steps.at(-1)!;
it("traverses in queue and recursion order", () => {
  expect(run("BFS").order).toEqual([0, 1, 2, 3]);
  expect(run("DFS").order).toEqual([0, 1, 3, 2]);
});
it("releases prerequisites and rejects cycles", () => {
  expect(run("Topological sort").order).toEqual([0, 2, 1, 3]);
  expect(run("Topological sort", "0 1,1 0").message).toMatch(/Cycle/);
});
for (const m of ["Dijkstra", "A*"] as const)
  it(m, () => {
    expect(run(m).message).toBe("Shortest distance: 4");
    expect(run(m).selected.map((e) => e[1])).toEqual([2, 1, 3]);
    expect(run(m, "1 2").message).toMatch(/unreachable/);
  });
for (const m of ["Prim", "Kruskal"] as const)
  it(m, () => {
    expect(run(m).message).toBe("Tree cost: 4");
    expect(run(m, "0 1").message).toMatch(/Disconnected/);
  });
it("rejects malformed edges", () => {
  for (const x of ["0 4", "0 0", "0 1 -1", "0 1,0 1", ""])
    expect(() => run("BFS", x)).toThrow();
});
