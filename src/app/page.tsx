import Link from "next/link";
import { ALGORITHMS } from "@/lib/engine/registry";

export default function HomePage() {
  return (
    <div className="space-y-12">
      <section className="space-y-4 py-6">
        <h1 className="max-w-3xl text-4xl font-bold tracking-tight sm:text-5xl">See how sorting algorithms actually work.</h1>
        <p className="max-w-2xl text-lg text-muted">
          Step through {ALGORITHMS.length} algorithms one operation at a time, go backward when you miss something, and read the real
          comparison and swap counts. No account needed.
        </p>
        <div className="flex flex-wrap gap-3">
          <Link href="/sort" className="rounded-md bg-accent px-5 py-3 font-medium text-accent-fg">
            Open the visualizer
          </Link>
          <Link href="/compare" className="rounded-md border border-line bg-surface px-5 py-3 font-medium hover:bg-surface-2">
            Compare algorithms
          </Link>
          <Link href="/search" className="rounded-md border border-line bg-surface px-5 py-3 font-medium hover:bg-surface-2">
            Searching
          </Link>
          <Link href="/algorithms" className="rounded-md border border-line bg-surface px-5 py-3 font-medium hover:bg-surface-2">
            Read the algorithm guide
          </Link>
        </div>
      </section>

      <section aria-labelledby="algos-h" className="space-y-3">
        <h2 id="algos-h" className="text-2xl font-semibold">Algorithms</h2>
        <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {ALGORITHMS.map((a) => (
            <li key={a.id}>
              <Link href={`/sort?algo=${a.id}`} className="block h-full rounded-lg border border-line bg-surface p-4 hover:bg-surface-2">
                <span className="font-semibold">{a.name}</span>
                <span className="mt-1 block text-sm text-muted">
                  Average <span className="font-mono">{a.complexity.average}</span> · {a.stable ? "stable" : "not stable"}
                </span>
              </Link>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
