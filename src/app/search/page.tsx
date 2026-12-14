import type { Metadata } from "next";
import { SearchVisualizer } from "@/components/search/search-visualizer";
import { isSearchAlgorithmId } from "@/lib/search/registry";

export const metadata: Metadata = {
  title: "Searching visualizer",
  description:
    "Watch Linear Search and Binary Search step by step. Pick a target, see every comparison, and learn why Binary Search needs a sorted array.",
  alternates: { canonical: "/search" },
};

export default async function SearchPage({ searchParams }: { searchParams: Promise<{ algo?: string | string[] }> }) {
  const { algo } = await searchParams;
  const requested = Array.isArray(algo) ? algo[0] : algo;
  const initial = requested && isSearchAlgorithmId(requested) ? requested : "linear";
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Searching visualizer</h1>
        <p className="mt-1 max-w-3xl text-muted">
          Choose an algorithm and a target, then play, pause, or step through the search in either direction. Binary Search checks that the
          array is sorted first.
        </p>
      </div>
      <SearchVisualizer initialAlgorithm={initial} />
    </div>
  );
}
