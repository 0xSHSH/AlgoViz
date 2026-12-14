import type { Metadata } from "next";
import { CompareWorkspace } from "@/components/compare/compare-workspace";

export const metadata: Metadata = {
  title: "Compare sorting algorithms",
  description:
    "Run two to four sorting algorithms on the same array side by side, with real operation counts, engine timing kept separate from animation, and theory next to measurements.",
  alternates: { canonical: "/compare" },
};

export default function ComparePage() {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Compare algorithms</h1>
        <p className="mt-1 max-w-3xl text-muted">
          Pick two to four algorithms. They all start from the same array and play in lockstep, one shared step at a time. Step counts differ, so
          faster algorithms finish early.
        </p>
      </div>
      <CompareWorkspace />
    </div>
  );
}
