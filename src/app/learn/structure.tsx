import { useState } from "react";
import { model, type Structure, type Action } from "@/lib/lab/structures";
import { field, btn } from "@/components/array-setup";
export function Sandbox({ kind }: { kind: Structure }) {
  const [history, set] = useState<Action[]>(() =>
    [7, 2, 12, 4].map((key) => ({ key, remove: false })),
  );
  const [value, input] = useState("5");
  const rows = model(kind, history),
    x = Number(value);
  const valid = !!value && Number.isInteger(x) && Math.abs(x) <= 999;
  const auto = ["Stack", "Queue", "Min heap"].includes(kind);
  const full = history.length >= 40;
  const values = rows.flatMap((r) => r.values);
  const add = (remove: boolean) =>
    set([...history, { key: auto && remove ? 0 : x, remove }]);
  return (
    <div className="space-y-4">
      <div className="flex gap-2 items-center flex-wrap">
        <label>
          Key{" "}
          <input
            className={field}
            type="number"
            value={value}
            min={-999}
            max={999}
            onChange={(e) => input(e.target.value)}
          />
        </label>
        <button
          className={btn}
          disabled={full || !valid}
          onClick={() => add(false)}
        >
          {kind === "Queue" ? "Enqueue" : kind === "Stack" ? "Push" : "Insert"}
        </button>
        <button
          className={btn}
          disabled={
            full || (auto ? !values.length : !valid || !values.includes(x))
          }
          onClick={() => add(true)}
        >
          {kind === "Queue"
            ? "Dequeue"
            : kind === "Stack"
              ? "Pop"
              : kind === "Min heap"
                ? "Extract minimum"
                : "Remove key"}
        </button>
        <button
          className={btn}
          disabled={!history.length}
          onClick={() => set(history.slice(0, -1))}
        >
          Undo
        </button>
        <button className={btn} onClick={() => set([])}>
          Clear
        </button>
      </div>
      {!valid && <p role="alert">Use an integer from −999 to 999.</p>}
      <p role="status">
        {values.length} items · {history.length}/40 operations{" "}
        {full ? "· undo or clear to continue" : ""}
      </p>
      <div className="rounded-lg border border-line bg-surface p-5 space-y-3">
        {rows.map(({ label, values }) => (
          <div key={label} className="flex flex-wrap items-center gap-2">
            <span className="text-muted">{label}</span>
            {values.map((v, i) => (
              <span className="inline-flex gap-2 items-center" key={i}>
                {i > 0 && ["Linked list", "Hash table"].includes(kind) && "→"}
                <strong className="p-3 rounded-lg bg-accent text-accent-fg">
                  {v}
                </strong>
                {kind === "Array" && <small>[{i}]</small>}
              </span>
            ))}
            {kind === "Linked list" ? "→ null" : !values.length ? "∅" : ""}
          </div>
        ))}
        {!rows.length && "Empty tree"}
      </div>
    </div>
  );
}
