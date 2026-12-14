import { useState } from "react";
import { table, type Problem } from "@/lib/lab/dp";
import { btn, field } from "@/components/array-setup";
import { Player } from "./player";
export function Dynamic({ kind }: { kind: Problem }) {
  const lcs = kind === "Longest common subsequence",
    fib = kind === "Fibonacci";
  const a = lcs ? "ABCD" : "8",
    b = lcs ? "ACD" : "1 3 4";
  const [run, set] = useState(() => table(kind, a, b)),
    [version, bump] = useState(0),
    [error, warn] = useState("");
  const { columns, rows, cells, title } = run;
  return (
    <div className="space-y-4">
      <form
        className="flex flex-wrap gap-3 items-end"
        onSubmit={(e) => {
          e.preventDefault();
          const data = new FormData(e.currentTarget);
          try {
            set(table(kind, String(data.get("a")), String(data.get("b"))));
            bump(version + 1);
            warn("");
          } catch (e) {
            warn(String(e));
          }
        }}
      >
        <label>
          {lcs ? "First string" : fib ? "Index" : "Amount"}{" "}
          <input
            className={field + " w-36"}
            defaultValue={a}
            name="a"
            maxLength={12}
          />
        </label>
        {!fib && (
          <label>
            {lcs ? "Second string" : "Coins"}{" "}
            <input
              className={field + " w-36"}
              name="b"
              defaultValue={b}
              maxLength={40}
            />
          </label>
        )}
        <button className={btn}>Build table</button>
      </form>
      {error && <p role="alert">{error} Previous table retained.</p>}
      <Player key={version} count={cells.length + 1}>
        {(i) => {
          const cell = cells[i - 1];
          return (
            <>
              <p role="status">
                {cell
                  ? cell.reason +
                    " = " +
                    (cell.value === Infinity ? "∞" : cell.value)
                  : "Start with the base cases."}{" "}
                {i === cells.length &&
                  title +
                    ": " +
                    (cell?.value === Infinity ? "impossible" : cell?.value)}
              </p>
              <div
                className="overflow-auto"
                tabIndex={0}
                role="region"
                aria-label="Table of subproblems"
              >
                <table className="text-center tabular-nums">
                  <thead>
                    <tr>
                      <th scope="col">Prefix / index</th>
                      {columns.map((x, j) => (
                        <th scope="col" key={j} className="p-2">
                          {x}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {rows.map((r, k) => (
                      <tr key={k}>
                        <th scope="row">{r}</th>
                        {columns.map((_, j) => {
                          const pos = k * columns.length + j,
                            v = cells[pos]!.value;
                          return (
                            <td
                              key={j}
                              aria-current={pos === i - 1 ? "step" : undefined}
                              className={
                                "border border-line p-2 " +
                                (pos === i - 1
                                  ? "bg-accent text-accent-fg font-bold"
                                  : "")
                              }
                            >
                              {pos < i ? (v === Infinity ? "∞" : v) : "·"}
                            </td>
                          );
                        })}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </>
          );
        }}
      </Player>
    </div>
  );
}
