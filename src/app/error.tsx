"use client"; // Error boundaries must be Client Components

import { useEffect } from "react";
import Link from "next/link";

export default function Error({ error, retry }: { error: unknown; retry: () => void }) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <main className="flex min-h-dvh flex-1 items-center justify-center bg-[var(--bg-canvas)] px-6 text-[var(--text-primary)]">
      <div role="alert" className="max-w-sm text-center">
        <h1 className="font-display text-2xl font-medium tracking-tight text-balance">
          Something went wrong.
        </h1>
        <p className="mt-2 text-sm text-[var(--text-secondary)] text-pretty">
          Your tasks are safe on this device. Try again. If it happens again, reload the page.
        </p>
        <div className="mt-6 flex items-center justify-center gap-2">
          <button
            type="button"
            onClick={() => retry()}
            className="btn-tactile hit-44 rounded-full bg-[var(--text-primary)] px-4 py-2 text-sm font-medium text-[var(--bg-canvas)]"
          >
            Try again
          </button>
          <Link
            href="/app"
            className="btn-tactile hit-44 rounded-full border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-4 py-2 text-sm font-medium"
          >
            Go to Today
          </Link>
        </div>
      </div>
    </main>
  );
}
