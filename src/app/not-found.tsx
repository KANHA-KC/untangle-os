import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "Page not found",
};

// Server Component on purpose: the root not-found ships with every page (see Next docs)
export default function NotFound() {
  return (
    <main className="flex min-h-dvh flex-1 items-center justify-center bg-[var(--bg-canvas)] px-6 text-[var(--text-primary)]">
      <div className="max-w-sm text-center">
        <p className="text-xs font-medium tracking-wide text-[var(--text-secondary)]">404</p>
        <h1 className="mt-2 font-display text-2xl font-medium tracking-tight text-balance">
          This page does not exist.
        </h1>
        <p className="mt-2 text-sm text-[var(--text-secondary)] text-pretty">
          The link may be old or typed wrong. Your tasks are safe.
        </p>
        <Link
          href="/app"
          className="btn-tactile hit-44 mt-6 inline-flex rounded-full bg-[var(--text-primary)] px-4 py-2 text-sm font-medium text-[var(--bg-canvas)]"
        >
          Go to Today
        </Link>
      </div>
    </main>
  );
}
