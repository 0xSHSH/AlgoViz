import type { Metadata } from "next";
import { SortVisualizer } from "@/components/visualizer/sort-visualizer";
import { isAlgorithmId } from "@/lib/engine/registry";

export const metadata: Metadata = {
  title: "Sorting visualizer",
  description:
    "Step through Bubble, Selection, Insertion, Merge, Quick, Heap, Shell, Counting, Radix and Bucket sort. Pause, step backward, and watch real comparison and swap counts.",
  alternates: { canonical: "/sort" },
};

export default async function SortPage({ searchParams }: { searchParams: Promise<{ algo?: string | string[] }> }) {
  const { algo } = await searchParams;
  const requested = Array.isArray(algo) ? algo[0] : algo;
  const initial = requested && isAlgorithmId(requested) ? requested : "bubble";
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Sorting visualizer</h1>
        <p className="mt-1 max-w-3xl text-muted">
          Pick an algorithm, generate or type an array, then play, pause, or step through every operation. Stepping works in both
          directions.
        </p>
      </div>
      <SortVisualizer initialAlgorithm={initial} />
    </div>
  );
}
