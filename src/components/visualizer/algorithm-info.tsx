import type { AlgorithmInfo, Complexity } from "@/lib/engine/types";

export function Badge({ children, tone }: { children: React.ReactNode; tone?: "yes" | "no" | "neutral" }) {
  const cls =
    tone === "yes"
      ? "border-green-700 text-green-800 dark:border-green-400 dark:text-green-300"
      : tone === "no"
        ? "border-amber-700 text-amber-800 dark:border-amber-400 dark:text-amber-300"
        : "border-line text-fg";
  return <span className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-medium ${cls}`}>{children}</span>;
}

export function AlgorithmBadges({ info }: { info: AlgorithmInfo }) {
  return (
    <div className="flex flex-wrap gap-2">
      <Badge tone={info.stable ? "yes" : "no"}>{info.stable ? "Stable" : "Not stable"}</Badge>
      <Badge tone={info.inPlace ? "yes" : "no"}>{info.inPlace ? "In place" : "Uses extra memory"}</Badge>
      <Badge tone="neutral">{info.comparisonBased ? "Comparison sort" : "Non-comparison sort"}</Badge>
    </div>
  );
}

export function ComplexityTable({ info, caption }: { info: { name: string; complexity: Complexity }; caption?: string }) {
  const rows: Array<[string, string]> = [
    ["Best case", info.complexity.best],
    ["Average case", info.complexity.average],
    ["Worst case", info.complexity.worst],
    ["Extra space", info.complexity.space],
  ];
  return (
    <table className="w-full border-collapse text-sm">
      <caption className="sr-only">{caption ?? `${info.name} complexity`}</caption>
      <tbody>
        {rows.map(([k, v]) => (
          <tr key={k} className="border-b border-line last:border-0">
            <th scope="row" className="py-1.5 pr-3 text-left font-medium text-muted">
              {k}
            </th>
            <td className="py-1.5 font-mono">{v}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

export function Pseudocode({ lines }: { lines: readonly string[] }) {
  return (
    <pre
      tabIndex={0}
      aria-label="Pseudocode (scrollable)"
      className="min-w-0 max-w-full overflow-x-auto rounded-md border border-line bg-surface-2 p-3 text-xs leading-relaxed sm:text-sm"
    >
      <code>{lines.join("\n")}</code>
    </pre>
  );
}

export function AlgorithmInfoPanel({ info }: { info: AlgorithmInfo }) {
  return (
    <section aria-labelledby="algo-info-title" className="space-y-4 rounded-lg border border-line bg-surface p-4">
      <h2 id="algo-info-title" className="text-xl font-semibold">
        {info.name}
      </h2>
      <AlgorithmBadges info={info} />
      <p className="leading-relaxed">{info.summary}</p>
      <div className="grid gap-4 md:grid-cols-2">
        <div className="min-w-0">
          <h3 className="mb-1 font-semibold">Complexity</h3>
          <ComplexityTable info={info} />
        </div>
        <div className="min-w-0">
          <h3 className="mb-1 font-semibold">Pseudocode</h3>
          <Pseudocode lines={info.pseudocode} />
        </div>
      </div>
      <p className="text-sm text-muted">
        <strong className="text-fg">Input requirements:</strong> {info.prerequisites}
      </p>
      <p className="text-sm text-muted">
        <strong className="text-fg">What is counted:</strong> {info.operationsNote}
      </p>
    </section>
  );
}
