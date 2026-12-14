"use client";
import { useEffect, useState, type ReactNode } from "react";
import { btn } from "@/components/array-setup";
export function Player({
  count,
  children,
}: {
  count: number;
  children: (i: number) => ReactNode;
}) {
  const [i, seek] = useState(0),
    [playing, play] = useState(false);
  const last = count - 1;
  useEffect(() => {
    if (!playing || i === last) return;
    const timer = setTimeout(() => seek(i + 1), 650);
    return () => clearTimeout(timer);
  }, [i, last, playing]);
  function go(pos: number) {
    play(false);
    seek(pos);
  }
  return (
    <section className="min-w-0 rounded-xl border border-line bg-surface p-4 space-y-4">
      <div className="flex flex-wrap items-center gap-2">
        <button className={btn} onClick={() => go(0)}>
          Reset
        </button>
        <button className={btn} disabled={!i} onClick={() => go(i - 1)}>
          Back
        </button>
        <button
          className={btn}
          disabled={i === last}
          onClick={() => play(!playing)}
        >
          {playing && i < last ? "Pause" : "Play"}
        </button>
        <button className={btn} disabled={i === last} onClick={() => go(i + 1)}>
          Next
        </button>
        <button className={btn} onClick={() => go(last)}>
          Finish
        </button>
        <span>
          {i} / {last}
        </span>
      </div>
      <input
        className="w-full"
        type="range"
        min={0}
        max={last}
        aria-label="Step"
        value={i}
        onChange={(e) => go(+e.target.value)}
      />
      {children(i)}
    </section>
  );
}
