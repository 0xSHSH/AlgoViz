"use client";
import { SPEEDS } from "@/lib/engine/player";
import { useEffect, useState } from "react";
import { btn, field } from "./array-setup";
import type { CreateConfigInput } from "@/lib/schemas";

export async function api<T>(
  path: string,
  method = "GET",
  body?: unknown,
): Promise<T> {
  const r = await fetch("/api/" + path, {
    method,
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
    cache: "no-store",
  });
  const value = r.status === 204 ? null : await r.json();
  if (!r.ok)
    throw Error(value?.error?.message || value?.message || "Request failed");
  return value;
}

type Entry = { id: string; name: string; values: number[] };
type Setup = CreateConfigInput & { id: string };
export function Library({
  setup,
  invalid,
  load,
}: {
  invalid?: boolean;
  setup: CreateConfigInput;
  load: (values: number[], item?: Setup) => void;
}) {
  const [name, setName] = useState("");
  const [message, say] = useState("");
  const [rows, setRows] = useState<(Entry | Setup)[]>([]);
  async function refresh(path?: string, method = "GET", data?: unknown) {
    try {
      if (path) await api(path, method, data);
      const [arrays, configs] = await Promise.all([
        api<{ items: Entry[] }>("arrays?limit=50"),
        api<{ items: Setup[] }>("configs?limit=50&module=" + setup.module),
      ]);
      setRows([...arrays.items, ...configs.items]);
      say(
        path
          ? "Library updated."
          : arrays.items.length + configs.items.length + " saved items",
      );
    } catch (e) {
      setRows([]);
      say(String(e));
    }
  }
  return (
    <details
      className="rounded-lg bg-surface border border-line p-4"
      onToggle={(e) => {
        if (e.currentTarget.open) void refresh();
      }}
    >
      <summary className="cursor-pointer font-semibold">
        Saved arrays &amp; setups
      </summary>
      <div className="flex flex-wrap gap-2 my-3">
        <input
          aria-label="Save as"
          placeholder="Name this input"
          maxLength={80}
          className={field}
          value={name}
          onChange={(e) => setName(e.target.value)}
        />
        <button
          className={btn}
          disabled={!name.trim()}
          onClick={() =>
            refresh("arrays", "POST", { name, values: setup.config.values })
          }
        >
          Save array
        </button>
        <button
          className={btn}
          disabled={!name.trim() || invalid}
          onClick={() => refresh("configs", "POST", { ...setup, name })}
        >
          Save setup
        </button>
      </div>
      <p role="status">{message}</p>
      {rows.map((row) => {
        const config = "config" in row ? row : undefined;
        const values = "values" in row ? row.values : row.config.values;
        return (
          <div key={row.id} className="flex gap-2 items-center flex-wrap my-2">
            <span className="break-all">
              {config ? "Setup" : "Array"} · {row.name}
            </span>
            <button
              className={btn}
              disabled={!values}
              onClick={() => values && load([...values], config)}
            >
              Load
            </button>
            <button
              className={btn}
              onClick={() =>
                refresh((config ? "configs/" : "arrays/") + row.id, "DELETE")
              }
            >
              Delete
            </button>
          </div>
        );
      })}
    </details>
  );
}

export function useSavedSpeed(player: { setSpeed: (speed: number) => void }) {
  useEffect(() => {
    let speed: number;
    try {
      speed = Number(sessionStorage.getItem("av-speed"));
    } catch {
      return;
    }
    if (SPEEDS.some((s) => s === speed)) player.setSpeed(speed);
  }, [player]);
}
