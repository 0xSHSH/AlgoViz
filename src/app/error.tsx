"use client";

export default function ErrorPage({ reset }: { error: Error; reset: () => void }) {
  return (
    <div role="alert" className="space-y-3 py-10">
      <h1 className="text-3xl font-bold">Something went wrong</h1>
      <p className="text-muted">The page failed to load. Your data is not affected.</p>
      <button type="button" onClick={reset} className="rounded-md bg-accent px-4 py-2 font-medium text-accent-fg">
        Try again
      </button>
    </div>
  );
}
