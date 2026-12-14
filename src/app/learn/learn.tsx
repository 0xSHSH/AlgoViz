"use client";
import { type Structure } from "@/lib/lab/structures";
import { Sandbox } from "./structure";
import { useState } from "react";
import { graphs, type Graph } from "@/lib/lab/graph";
import { Network } from "./network";
import { field } from "@/components/array-setup";
import { lessons, type Lesson } from "@/lib/lab/lessons";
import { problems, type Problem } from "@/lib/lab/dp";
import { Dynamic } from "./dynamic";
export default function Learn({ initial = "BFS" }: { initial?: Lesson }) {
  const [topic, change] = useState<Lesson>(initial);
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
      {topic in problems ? (
        <Dynamic key={topic} kind={topic as Problem} />
      ) : topic in graphs ? (
        <Network key={topic} mode={topic as Graph} />
      ) : (
        <Sandbox key={topic} kind={topic as Structure} />
      )}
    </div>
  );
}
