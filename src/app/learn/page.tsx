"use client";
import { useState } from "react";
import { graphs, type Graph } from "@/lib/lab/graph";
import { Network } from "./network";
import { field } from "@/components/array-setup";
const lessons = { ...graphs };
type Lesson = keyof typeof lessons;
export default function Learn() {
  const [topic, change] = useState<Lesson>("BFS");
  return (
    <div className="space-y-5">
      <h1 className="text-3xl font-bold">Learning lab</h1>
      <label>
        Lesson{" "}
        <select
          className={field}
          value={topic}
          onChange={(e) => change(e.target.value as Lesson)}
        >
          {Object.keys(lessons).map((key) => (
            <option key={key}>{key}</option>
          ))}
        </select>
      </label>
      <p className="max-w-3xl text-muted">{lessons[topic]}</p>
      <Network key={topic} mode={topic as Graph} />
    </div>
  );
}
