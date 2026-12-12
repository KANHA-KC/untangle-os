import Link from "next/link";
import { ChevronRight } from "lucide-react";
import { LandingNavbar } from "@/components/LandingNavbar";
import { UntangleLogo } from "@/components/UntangleLogo";

export interface LegalSection {
  id: string;
  title: string;
  paragraphs: string[];
  bullets?: string[];
}

interface LegalDocumentShellProps {
  breadcrumbLabel: string;
  title: string;
  subtitle: string;
  lastUpdated: string;
  sections: LegalSection[];
}

export function LegalDocumentShell({
  breadcrumbLabel,
  title,
  subtitle,
  lastUpdated,
  sections,
}: LegalDocumentShellProps) {
  return (
    <div className="min-h-dvh bg-[var(--bg-canvas)] text-[var(--text-primary)]">
      <LandingNavbar />

      <main className="mx-auto max-w-4xl px-4 py-12 sm:px-6 sm:py-16">
        <div className="border-b border-[var(--border-hairline)] pb-8">
          <nav
            aria-label="Breadcrumb"
            className="flex items-center gap-1.5 font-mono text-xs text-[var(--text-secondary)]"
          >
            <Link href="/" className="transition-colors hover:text-[var(--text-primary)]">
              Home
            </Link>
            <ChevronRight className="size-3.5 opacity-60" aria-hidden="true" />
            <span className="font-medium text-[var(--accent-terracotta)]" aria-current="page">
              {breadcrumbLabel}
            </span>
          </nav>

          <h1 className="mt-3 font-display text-3xl font-medium tracking-tight sm:text-4xl">
            {title}
          </h1>
          <p className="mt-3 max-w-2xl text-sm leading-relaxed text-[var(--text-secondary)]">
            {subtitle}
          </p>
          <p className="mt-4 text-xs text-[var(--text-secondary)]">
            Last updated: {lastUpdated}
          </p>
        </div>

        <div className="mt-10 space-y-8">
          {sections.map((section) => (
            <section
              key={section.id}
              id={section.id}
              className="rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-6 sm:p-7"
            >
              <h2 className="font-display text-xl font-medium tracking-tight">
                {section.title}
              </h2>
              <div className="mt-3 space-y-3 text-sm leading-relaxed text-[var(--text-secondary)]">
                {section.paragraphs.map((paragraph, idx) => (
                  <p key={idx}>{paragraph}</p>
                ))}
              </div>
              {section.bullets && section.bullets.length > 0 && (
                <ul className="mt-4 space-y-2 border-t border-[var(--border-hairline)] pt-4 text-sm leading-relaxed text-[var(--text-secondary)]">
                  {section.bullets.map((bullet, idx) => (
                    <li key={idx} className="flex items-start gap-2.5">
                      <span
                        aria-hidden="true"
                        className="mt-2 size-1.5 shrink-0 rounded-full bg-[var(--accent-terracotta)]"
                      />
                      <span>{bullet}</span>
                    </li>
                  ))}
                </ul>
              )}
            </section>
          ))}
        </div>
      </main>

      <footer className="border-t border-[var(--border-hairline)] py-8">
        <div className="mx-auto flex max-w-5xl flex-col items-center justify-between gap-4 px-4 text-xs text-[var(--text-secondary)] sm:flex-row sm:px-6">
          <UntangleLogo size="sm" wordmark="Untangle" />
          <div className="flex flex-wrap items-center justify-center gap-x-6 gap-y-2">
            <Link
              href="/app"
              target="_blank"
              rel="noopener noreferrer"
              className="hover:text-[var(--text-primary)]"
            >
              Workspace
            </Link>
            <Link
              href="/login"
              target="_blank"
              rel="noopener noreferrer"
              className="hover:text-[var(--text-primary)]"
            >
              Log in
            </Link>
            <Link href="/#pricing" className="hover:text-[var(--text-primary)]">
              Pricing
            </Link>
            <Link href="/#waitlist" className="hover:text-[var(--text-primary)]">
              Beta
            </Link>
            <Link href="/privacy" className="hover:text-[var(--text-primary)]">
              Privacy Policy
            </Link>
            <Link href="/gdpr" className="hover:text-[var(--text-primary)]">
              GDPR
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
