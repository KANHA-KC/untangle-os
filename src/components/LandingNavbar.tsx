"use client";

import Link from "next/link";
import { Moon, Sun } from "lucide-react";
import { useUntangle } from "@/context/UntangleContext";
import { LiquidGlass } from "@/components/LiquidGlass";
import { UntangleLogo } from "@/components/UntangleLogo";

interface LandingNavbarProps {
  /** Use anchor links (`#section`) on the home page and root-relative anchors (`/#section`) elsewhere. */
  isHome?: boolean;
}

export function LandingNavbar({ isHome = false }: LandingNavbarProps) {
  const { state, toggleTheme } = useUntangle();
  const anchorPrefix = isHome ? "#" : "/#";

  return (
    <header className="sticky top-0 z-30 px-4 pt-3 pb-1 sm:px-6">
      <div className="mx-auto max-w-5xl">
        <LiquidGlass
          variant="pill"
          className="nav-pill-contrast flex min-h-[64px] items-center px-6 py-4"
        >
          <div className="flex w-full items-center justify-between gap-4 md:grid md:grid-cols-[1fr_auto_1fr]">
            <Link
              href="/"
              className="flex items-center justify-self-start focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--text-primary)]"
            >
              <UntangleLogo size="sm" wordmark="Untangle" animateOnMount />
            </Link>

            <nav className="hidden items-center justify-self-center gap-7 whitespace-nowrap text-sm font-medium text-[var(--text-secondary)] md:flex">
              <Link
                href={`${anchorPrefix}contrast`}
                className="transition-colors hover:text-[var(--text-primary)]"
              >
                Why Untangle
              </Link>
              <Link
                href={`${anchorPrefix}packs`}
                className="transition-colors hover:text-[var(--text-primary)]"
              >
                Life Packs
              </Link>
              <Link
                href={`${anchorPrefix}pricing`}
                className="transition-colors hover:text-[var(--text-primary)]"
              >
                Pricing
              </Link>
              <Link
                href={`${anchorPrefix}faq`}
                className="transition-colors hover:text-[var(--text-primary)]"
              >
                FAQ
              </Link>
            </nav>

            <div className="flex items-center justify-self-end gap-2.5">
              <Link
                href="/login"
                target="_blank"
                rel="noopener noreferrer"
                className="hidden rounded-full px-3.5 py-2 text-sm font-medium text-[var(--text-secondary)] transition-colors hover:text-[var(--text-primary)] sm:inline-block"
              >
                Log in
              </Link>
              <Link
                href="/app?guest=1"
                target="_blank"
                rel="noopener noreferrer"
                className="btn-tactile rounded-full bg-[var(--text-primary)] px-5 py-2 text-sm font-medium text-[var(--nav-cta-text)] hover:opacity-90"
              >
                Start Free
              </Link>
              <button
                type="button"
                onClick={(e) => {
                  const rect = e.currentTarget.getBoundingClientRect();
                  const x = e.clientX || rect.left + rect.width / 2;
                  const y = e.clientY || rect.top + rect.height / 2;
                  toggleTheme({ x, y });
                }}
                className="btn-tactile hit-44 flex size-9 items-center justify-center rounded-full border border-[var(--border-hairline)] bg-[var(--text-primary)]/10 text-[var(--text-secondary)] transition-colors hover:text-[var(--text-primary)]"
                aria-label={
                  state.settings.theme === "light" ? "Switch to dark mode" : "Switch to light mode"
                }
              >
                {state.settings.theme === "light" ? (
                  <Moon className="size-4" />
                ) : (
                  <Sun className="size-4" />
                )}
              </button>
            </div>
          </div>
        </LiquidGlass>
      </div>
    </header>
  );
}
