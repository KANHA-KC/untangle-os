"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, ArrowRight, Eye, EyeOff, Moon, Sun } from "lucide-react";
import { useUntangle } from "@/context/UntangleContext";
import { LiquidGlass } from "@/components/LiquidGlass";
import { UntangleLogo } from "@/components/UntangleLogo";

export function ResetPasswordView() {
  const router = useRouter();
  const { state, updatePassword, toggleTheme } = useUntangle();

  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setNotice(null);

    if (password.length < 6) {
      setError("Use 6 or more characters for your password.");
      return;
    }
    if (password !== confirmPassword) {
      setError("The 2 passwords are not the same. Type them again.");
      return;
    }

    setSubmitting(true);
    try {
      const result = await updatePassword(password);
      if (!result.ok) {
        setError(result.error ?? "We could not change your password. Ask for a new reset link.");
        return;
      }
      setNotice("Your password is changed. Opening the app...");
      setTimeout(() => {
        router.push("/app");
      }, 900);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="flex min-h-dvh flex-col bg-[var(--bg-canvas)] px-4 py-6 text-[var(--text-primary)] sm:px-6">
      <header className="mx-auto flex w-full max-w-5xl items-center justify-between">
        <Link
          href="/login"
          className="btn-tactile inline-flex items-center gap-2 rounded-full border border-[var(--border-hairline)] bg-[var(--bg-surface)]/80 px-3.5 py-2 text-xs font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
        >
          <ArrowLeft className="size-3.5" />
          <span>Back to log in</span>
        </Link>

        <button
          type="button"
          onClick={(e) => toggleTheme({ x: e.clientX, y: e.clientY })}
          aria-label="Change between light mode and dark mode"
          className="btn-tactile flex size-9 items-center justify-center rounded-full border border-[var(--border-hairline)] bg-[var(--bg-surface)]/80 text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
        >
          {state.settings.theme === "light" ? (
            <Moon className="size-4" />
          ) : (
            <Sun className="size-4" />
          )}
        </button>
      </header>

      <main className="flex flex-1 items-center justify-center py-10">
        <div className="w-full max-w-md">
          <LiquidGlass variant="panel" className="p-6 sm:p-8">
            <div className="mb-6">
              <UntangleLogo size="md" wordmark="Untangle" animateOnMount />
            </div>

            <h1 className="font-display font-medium text-3xl tracking-tight text-[var(--text-primary)]">
              Set a new password
            </h1>
            <p className="mt-1.5 text-sm text-[var(--text-secondary)]">
              Type a new password for your Untangle account.
            </p>

            <form onSubmit={handleSubmit} className="mt-6 space-y-4" noValidate>
              <div>
                <label
                  htmlFor="reset-password"
                  className="mb-1.5 block text-xs font-medium text-[var(--text-secondary)]"
                >
                  New password
                </label>
                <div className="relative">
                  <input
                    id="reset-password"
                    type={showPassword ? "text" : "password"}
                    autoComplete="new-password"
                    autoFocus
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Use 6 or more characters"
                    className="h-10 w-full rounded-full border border-[var(--border-hairline)] bg-[var(--bg-surface)] pl-4 pr-10 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-secondary)]/60 focus:border-[var(--text-primary)] focus:outline-none"
                    required
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((s) => !s)}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-full p-1.5 text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                    aria-label={showPassword ? "Hide password" : "Show password"}
                  >
                    {showPassword ? (
                      <EyeOff className="size-4" />
                    ) : (
                      <Eye className="size-4" />
                    )}
                  </button>
                </div>
              </div>

              <div>
                <label
                  htmlFor="reset-confirm-password"
                  className="mb-1.5 block text-xs font-medium text-[var(--text-secondary)]"
                >
                  Confirm new password
                </label>
                <input
                  id="reset-confirm-password"
                  type={showPassword ? "text" : "password"}
                  autoComplete="new-password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="Type your new password again"
                  className="h-10 w-full rounded-full border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-4 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-secondary)]/60 focus:border-[var(--text-primary)] focus:outline-none"
                  required
                />
              </div>

              {notice && (
                <p
                  role="status"
                  className="rounded-2xl border border-[var(--accent-sage)]/30 bg-[var(--accent-sage)]/10 px-4 py-2.5 text-xs text-[var(--accent-sage)]"
                >
                  {notice}
                </p>
              )}

              {error && (
                <p
                  role="alert"
                  className="rounded-2xl border border-[var(--accent-terracotta)]/30 bg-[var(--accent-terracotta)]/10 px-4 py-2.5 text-xs text-[var(--accent-terracotta)]"
                >
                  {error}
                </p>
              )}

              <button
                type="submit"
                disabled={submitting}
                className="btn-tactile mt-2 flex w-full items-center justify-center gap-2 rounded-full bg-[var(--text-primary)] px-4 py-2.5 text-sm font-medium text-[var(--bg-canvas)] hover:opacity-90 disabled:opacity-60"
              >
                <span>{submitting ? "Changing password..." : "Change password"}</span>
                <ArrowRight className="size-4" />
              </button>
            </form>
          </LiquidGlass>
        </div>
      </main>
    </div>
  );
}
