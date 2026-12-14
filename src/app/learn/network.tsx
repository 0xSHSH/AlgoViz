"use client";
import { useState } from "react";
import { traceGraph, type Graph } from "@/lib/lab/graph";
import { field, btn } from "@/components/array-setup";
import { Player } from "./player";
const example = "0 1 4\n0 2 1\n2 1 2\n1 3 1\n2 3 5\n3 4 3";
export function Network({ mode }: { mode: Graph }) {
  const [run, set] = useState(() => traceGraph(mode, 5, example, 0, 4)),
    [version, bump] = useState(0),
    [error, warn] = useState("");
  const { steps, ids, edges, undirected } = run;
  const point = (id: number) => {
    const angle = (2 * Math.PI * id) / ids.length - Math.PI / 2;
    return [220 + 158 * Math.cos(angle), 210 + 158 * Math.sin(angle)] as const;
  };
  return (
    <div className="grid md:grid-cols-[16rem_minmax(0,1fr)] gap-5">
      <form
        className="grid gap-3 content-start"
        onSubmit={(e) => {
          e.preventDefault();
          const data = new FormData(e.currentTarget);
          try {
            set(
              traceGraph(
                mode,
                Number(data.get("nodes")),
                String(data.get("edges")),
                Number(data.get("start")),
                Number(data.get("goal")),
              ),
            );
            bump(version + 1);
            warn("");
          } catch (e) {
            warn(String(e));
          }
        }}
      >
        <p>
          Number nodes from 0. {undirected ? "Undirected" : "Directed"} edges
          use one line each. Weight defaults to 1.
        </p>
        {["Nodes", "Start", "Goal"]
          .slice(
            0,
            mode === "Kruskal" || mode === "Topological sort"
              ? 1
              : mode === "Dijkstra" || mode === "A*"
                ? 3
                : 2,
          )
          .map((name, i) => (
            <label key={name} className="flex justify-between">
              {name}
              <input
                className={field}
                type="number"
                name={name.toLowerCase()}
                min={i ? 0 : 2}
                max={i ? 9 : 10}
                required
                defaultValue={[5, 0, 4][i]}
              />
            </label>
          ))}
        <label>
          Edges · from to weight
          <textarea
            className="w-full p-3 rounded-md bg-surface border border-line font-mono"
            name="edges"
            rows={6}
            maxLength={500}
            defaultValue={example}
          />
        </label>
        <button className={btn}>Apply graph</button>
        {error && <p role="alert">{error} Previous graph retained.</p>}
      </form>
      <Player count={steps.length} key={version}>
        {(i) => {
          const f = steps[i]!;
          return (
            <>
              <p role="status" className="font-semibold">
                {f.message}
              </p>
              <svg
                viewBox="0 0 440 422"
                className="max-h-[26rem] w-full"
                role="img"
                aria-label="Graph with weighted edges. Visit order and chosen edges follow."
              >
                <defs>
                  <marker
                    id="arrow"
                    markerWidth="7"
                    markerHeight="7"
                    refX="6"
                    refY="3"
                    orient="auto"
                  >
                    <path d="M0 0L6 3L0 6Z" fill="currentColor" />
                  </marker>
                </defs>
                {edges.map((edge, j) => {
                  const [a, b, w] = edge,
                    [x, y] = point(a),
                    [u, v] = point(b),
                    len = Math.hypot(x - u, y - v),
                    dx = (u - x) / len,
                    dy = (v - y) / len;
                  const chosen = f.selected.includes(edge),
                    offset =
                      !undirected && edges.some((e) => e[0] === b && e[1] === a)
                        ? 10
                        : 0;
                  return (
                    <g
                      key={j}
                      transform={`translate(${-dy * offset} ${dx * offset})`}
                    >
                      <line
                        x1={x}
                        y1={y}
                        x2={u - 24 * dx}
                        y2={v - 24 * dy}
                        stroke={chosen ? "var(--accent)" : "currentColor"}
                        strokeWidth={chosen ? 4 : 1.5}
                        markerEnd={undirected ? undefined : "url(#arrow)"}
                      />
                      <text
                        x={x + (u - x) * 0.38}
                        y={y + (v - y) * 0.38}
                        stroke="var(--surface)"
                        strokeWidth="5"
                        paintOrder="stroke"
                        textAnchor="middle"
                        fill="currentColor"
                      >
                        {w}
                      </text>
                    </g>
                  );
                })}
                {ids.map((id) => {
                  const [x, y] = point(id),
                    active = f.active === id;
                  return (
                    <g key={id}>
                      <circle
                        cx={x}
                        cy={y}
                        r={22}
                        fill={active ? "var(--accent)" : "var(--surface)"}
                        stroke="currentColor"
                        strokeWidth={f.order.includes(id) ? 4 : 1}
                      />
                      <text
                        x={x}
                        y={y + 5}
                        textAnchor="middle"
                        fill={active ? "var(--accent-fg)" : "currentColor"}
                      >
                        {id}
                      </text>
                      <text
                        x={x}
                        y={y + 40}
                        textAnchor="middle"
                        fill="currentColor"
                      >
                        {f.labels[id]}
                      </text>
                    </g>
                  );
                })}
              </svg>
              {f.labels.length > 0 && (
                <p>
                  Node labels ·{" "}
                  {f.labels
                    .map((text, index) => index + ": " + text)
                    .join(" • ")}
                </p>
              )}
              <p>Visit order · {f.order.join(" → ") || "—"}</p>
              <p>
                Chosen edges ·{" "}
                {f.selected
                  .map(([a, b]) => a + (undirected ? "–" : "→") + b)
                  .join(", ") || "—"}
              </p>
            </>
          );
        }}
      </Player>
    </div>
  );
}
