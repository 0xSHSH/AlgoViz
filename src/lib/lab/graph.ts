export const graphs = {
  BFS: "Visit the nearest unvisited layer first with a FIFO queue. O(V + E).",
  DFS: "Follow each branch recursively, then backtrack. O(V + E).",
  Dijkstra:
    "Settle the smallest distance and relax outgoing edges. Linear minimum scans cost O(V² + E).",
  "A*": "Rank by distance plus a lower bound: node ID gap to the goal × minimum edge cost per ID unit. Triangle inequality guarantees consistency. O(V² + E).",
  "Topological sort":
    "Release vertices with zero remaining incoming edges. A blocked remainder implies a cycle. O(V + E).",
  Kruskal:
    "Take the lightest edges joining different sets. Union by size and sorting cost O(E log E + E log V + V).",
  Prim: "Grow a tree with the cheapest crossing edge. Scanning all edges per vertex costs O(VE + V).",
};
export type Graph = keyof typeof graphs;
export type Edge = [number, number, number];
export type Frame = {
  message: string;
  order: number[];
  selected: Edge[];
  labels: string[];
  active?: number;
};
export function traceGraph(
  mode: Graph,
  n: number,
  input: string,
  start: number,
  goal: number,
) {
  if (
    !Number.isInteger(n) ||
    n < 2 ||
    n > 10 ||
    ![start, goal].every((x) => Number.isInteger(x) && x >= 0 && x < n)
  )
    throw Error("Use 2–10 nodes and existing start and goal IDs.");
  const ids = Array.from({ length: n }, (_, i) => i);
  const edges: Edge[] = [],
    adj = ids.map(() => [] as Edge[]);
  const degree = ids.map(() => 0);
  const undirected = mode === "Kruskal" || mode === "Prim";
  for (const row of input.trim().split(/[,\n]/)) {
    const [a, b, w = 1] = row.trim().split(/\s+/).map(Number);
    if (
      !/^\d+\s+\d+(?:\s+\d+)?$/.test(row.trim()) ||
      a === undefined ||
      b === undefined ||
      a >= n ||
      b >= n ||
      a === b ||
      w < 1 ||
      w > 99 ||
      edges.length >= 24
    )
      throw Error(
        "Enter up to 24 edges as “from to weight”, one per line. Use distinct node IDs and weights 1–99.",
      );
    if (adj[a]!.some((e) => e[1] === b)) throw Error("Remove duplicate edges.");
    const edge: Edge = [a, b, w];
    edges.push(edge);
    adj[a]!.push(edge);
    degree[b]!++;
    if (undirected) adj[b]!.push([b, a, w]);
  }
  const order: number[] = [],
    selected: Edge[] = [],
    steps: Frame[] = [];
  const snap = (message: string, active?: number, labels: string[] = []) =>
    steps.push({
      message,
      active,
      labels,
      order: [...order],
      selected: [...selected],
    });
  snap(
    undirected
      ? "Undirected weighted graph"
      : "Directed graph · follow the arrows",
  );
  const seen = new Set<number>();
  if (mode === "DFS") {
    function visit(v: number) {
      seen.add(v);
      order.push(v);
      snap("Visit " + v, v);
      for (const edge of adj[v]!)
        if (!seen.has(edge[1])) {
          selected.push(edge);
          visit(edge[1]);
        }
      snap("Backtrack from " + v, v);
    }
    visit(start);
  } else if (mode === "BFS" || mode === "Topological sort") {
    const topo = mode !== "BFS",
      q = topo ? ids.filter((v) => degree[v] === 0) : [start];
    seen.add(start);
    for (let i = 0; i < q.length; i++) {
      const v = q[i]!;
      order.push(v);
      for (const edge of adj[v]!) {
        const u = edge[1];
        if (topo ? (degree[u] = degree[u]! - 1) === 0 : !seen.has(u)) {
          q.push(u);
          seen.add(u);
          selected.push(edge);
        }
      }
      snap(
        "Process " + v + " · queue: " + (q.slice(i + 1).join(", ") || "empty"),
        v,
        topo ? degree.map((d) => "in " + d) : [],
      );
    }
    if (topo && order.length < n)
      snap("Cycle detected · no topological ordering");
  } else if (undirected) {
    const parent = [...ids],
      size = ids.map(() => 1);
    function root(v: number) {
      while (parent[v] !== v) v = parent[v]!;
      return v;
    }
    if (mode === "Kruskal") {
      for (const edge of [...edges].sort((a, b) => a[2] - b[2])) {
        let a = root(edge[0]),
          b = root(edge[1]);
        if (a === b) {
          snap("Skip cycle " + edge.slice(0, 2).join("–"));
          continue;
        }
        if (size[a]! < size[b]!) [a, b] = [b, a];
        parent[b] = a;
        size[a]! += size[b]!;
        selected.push(edge);
        snap("Join " + edge.slice(0, 2).join("–"));
      }
    } else {
      seen.add(start);
      order.push(start);
      while (seen.size < n) {
        let best: Edge | undefined;
        for (const e of edges)
          if (seen.has(e[0]) !== seen.has(e[1]) && (!best || best[2] > e[2]))
            best = e;
        if (!best) break;
        const u = seen.has(best[0]) ? best[1] : best[0];
        seen.add(u);
        order.push(u);
        selected.push(best);
        snap("Grow to " + u, u);
      }
    }
    snap(
      selected.length === n - 1
        ? "Tree cost: " + selected.reduce((s, e) => s + e[2], 0)
        : "Disconnected · no spanning tree",
    );
  } else {
    const scale =
      mode === "A*"
        ? Math.min(...edges.map(([a, b, w]) => w / Math.abs(a - b)))
        : 0;
    const dist = ids.map(() => Infinity),
      prev = new Map<number, Edge>();
    dist[start] = 0;
    const score = (v: number) => dist[v]! + Math.abs(v - goal) * scale;
    while (true) {
      const v = ids
        .filter((i) => !seen.has(i) && Number.isFinite(dist[i]))
        .reduce((a, b) => (a >= 0 && score(a) <= score(b) ? a : b), -1);
      if (v < 0) {
        snap("Goal unreachable");
        break;
      }
      seen.add(v);
      order.push(v);
      for (const e of adj[v]!) {
        const [, u, w] = e;
        if (dist[u]! > dist[v]! + w) {
          dist[u] = dist[v]! + w;
          prev.set(u, e);
        }
      }
      const labels = dist.map((d) => (Number.isFinite(d) ? "d " + d : "∞"));
      snap(
        "Settle " + v + " · priority " + Number(score(v).toFixed(2)),
        v,
        labels,
      );
      if (v === goal) {
        for (let i = goal; i !== start;) {
          const e = prev.get(i)!;
          selected.push(e);
          i = e[0];
        }
        selected.reverse();
        snap("Shortest distance: " + dist[v], v, labels);
        break;
      }
    }
  }
  return { steps, edges, ids, undirected };
}
