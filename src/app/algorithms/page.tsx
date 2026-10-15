import type { Metadata } from "next";
import Link from "next/link";
import { AlgorithmBadges, ComplexityTable, Pseudocode } from "@/components/visualizer/algorithm-info";
import { ALGORITHMS } from "@/lib/engine/registry";

export const metadata: Metadata = {
  title: "Algorithm guide",
  description: "Complexity, stability, memory use, pseudocode and requirements for ten sorting algorithms.",
  alternates: { canonical: "/algorithms" },
};

export default function AlgorithmsPage() {
  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Algorithm guide</h1>
        <p className="mt-1 max-w-3xl text-muted">
          Reference notes for every sorting algorithm in AlgoViz. n is the number of elements; k is the value range; d is the digit
          count. Complexity figures describe growth, not exact running time.
        </p>
      </div>

      <div className="overflow-x-auto rounded-lg border border-line">
        <table className="w-full min-w-[40rem] border-collapse text-sm">
          <caption className="sr-only">Summary of sorting algorithm complexity</caption>
          <thead className="bg-surface-2 text-left">
            <tr>
              <th scope="col" className="p-3">Algorithm</th>
              <th scope="col" className="p-3">Best</th>
              <th scope="col" className="p-3">Average</th>
              <th scope="col" className="p-3">Worst</th>
              <th scope="col" className="p-3">Space</th>
              <th scope="col" className="p-3">Stable</th>
            </tr>
          </thead>
          <tbody>
            {ALGORITHMS.map((a) => (
              <tr key={a.id} className="border-t border-line">
                <th scope="row" className="p-3 text-left font-medium">
                  <a href={`#${a.id}`} className="underline underline-offset-2">{a.name}</a>
                </th>
                <td className="p-3 font-mono">{a.complexity.best}</td>
                <td className="p-3 font-mono">{a.complexity.average}</td>
                <td className="p-3 font-mono">{a.complexity.worst}</td>
                <td className="p-3 font-mono">{a.complexity.space}</td>
                <td className="p-3">{a.stable ? "Yes" : "No"}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {ALGORITHMS.map((a) => (
        <section key={a.id} id={a.id} aria-labelledby={`${a.id}-h`} className="scroll-mt-4 space-y-3 rounded-lg border border-line bg-surface p-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 id={`${a.id}-h`} className="text-xl font-semibold">{a.name}</h2>
            <Link href={`/sort?algo=${a.id}`} className="rounded-md bg-accent px-3 py-2 text-sm font-medium text-accent-fg">
              Visualize {a.name}
            </Link>
          </div>
          <AlgorithmBadges info={a} />
          <p className="leading-relaxed">{a.summary}</p>
          <div className="grid gap-4 md:grid-cols-2">
            <div className="min-w-0"><ComplexityTable info={a} /></div>
            <div className="min-w-0"><Pseudocode lines={a.pseudocode} /></div>
          </div>
          <p className="text-sm text-muted"><strong className="text-fg">Input requirements:</strong> {a.prerequisites}</p>
        </section>
      ))}
    </div>
  );
}
