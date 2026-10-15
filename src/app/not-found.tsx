import Link from "next/link";

export default function NotFound() {
  return (
    <div className="space-y-3 py-10">
      <h1 className="text-3xl font-bold">Page not found</h1>
      <p className="text-muted">That page does not exist.</p>
      <Link href="/sort" className="inline-block rounded-md bg-accent px-4 py-2 font-medium text-accent-fg">
        Go to the visualizer
      </Link>
    </div>
  );
}
