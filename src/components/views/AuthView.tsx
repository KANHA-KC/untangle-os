"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, ArrowRight, Eye, EyeOff, Moon, Sun } from "lucide-react";
import { useUntangle } from "@/context/UntangleContext";
import { LiquidGlass } from "@/components/LiquidGlass";
import { UntangleLogo } from "@/components/UntangleLogo";

interface AuthViewProps {
  mode: "login" | "signup";
}

export function AuthView({ mode }: AuthViewProps) {
  const router = useRouter();
  const { state, user, login, signup, loginWithGoogle, requestPasswordReset, logout, toggleTheme } =
    useUntangle();

  const isSignup = mode === "signup";
  const [isForgot, setIsForgot] = useState(false);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setNotice(null);
    setSubmitting(true);

    try {
      if (isForgot) {
        const result = await requestPasswordReset(email);
        if (!result.ok) {
          setError(result.error ?? "We could not send the reset link. Try again.");
          return;
        }
        setNotice("Look in your email inbox. If this email has an account, we sent you a link to reset your password.");
        return;
      }

      if (isSignup) {
        const result = await signup(name, email, password);
        if (!result.ok) {
          setError(result.error ?? "Something went wrong. Your tasks are safe on this device. Try again.");
          return;
        }
        if (result.needsEmailConfirmation) {
          setNotice("Look in your email inbox and select the link to confirm your email. Then come back to this page.");
          return;
        }
      } else {
        const result = await login(email, password);
        if (!result.ok) {
          setError(result.error ?? "Something went wrong. Your tasks are safe on this device. Try again.");
          return;
        }
      }

      router.push("/app");
    } finally {
      setSubmitting(false);
    }
  };

  const handleGoogleSignIn = async () => {
    setError(null);
    setNotice(null);
    const result = await loginWithGoogle();
    if (!result.ok) {
      setError(result.error ?? "Log in with Google did not work. Try again.");
    }
  };

  return (
    <div className="relative flex min-h-dvh flex-col bg-[var(--bg-canvas)] px-4 py-6 text-[var(--text-primary)] sm:px-6">
      {/* Top minimal bar */}
      <header className="mx-auto flex w-full max-w-5xl items-center justify-between">
        <Link
          href="/app"
          className="btn-tactile inline-flex items-center gap-2 rounded-full border border-[var(--border-hairline)] bg-[var(--bg-surface)]/80 px-3.5 py-2 text-xs font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
        >
          <ArrowLeft className="size-3.5" />
          <span>Back to the app</span>
        </Link>

        <button
          type="button"
          onClick={(e) => {
            const rect = e.currentTarget.getBoundingClientRect();
            toggleTheme({
              x: e.clientX || rect.left + rect.width / 2,
              y: e.clientY || rect.top + rect.height / 2,
            });
          }}
          className="btn-tactile flex size-9 items-center justify-center rounded-full border border-[var(--border-hairline)] bg-[var(--bg-surface)]/80 text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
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
      </header>

      {/* Centered Auth Card */}
      <main className="flex flex-1 items-center justify-center py-10">
        <div className="w-full max-w-md">
          <LiquidGlass variant="panel" className="p-6 sm:p-8">
            <div className="mb-6">
              <UntangleLogo size="md" wordmark="Untangle" animateOnMount />
            </div>

            <h1 className="font-display font-medium text-3xl tracking-tight text-[var(--text-primary)]">
              {isForgot
                ? "Reset your password"
                : isSignup
                ? "Create your account"
                : "Log in"}
            </h1>
            <p className="mt-1.5 text-sm text-[var(--text-secondary)]">
              {isForgot
                ? "Type your email. We send you a link to set a new password."
                : isSignup
                ? "Save your top tasks, projects and energy level on all your devices."
                : "Log in to see your tasks and continue."}
            </p>

            {user && (
              <div className="mt-5 rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-subtle)]/70 p-3.5 text-xs">
                <p className="font-medium text-[var(--text-primary)]">
                  You are logged in as {user.name} ({user.email})
                </p>
                <div className="mt-2.5 flex items-center gap-3">
                  <Link
                    href="/app"
                    className="font-medium text-[var(--accent-terracotta)] hover:underline"
                  >
                    Go to the Today tab →
                  </Link>
                  <button
                    type="button"
                    onClick={logout}
                    className="text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:underline"
                  >
                    Log out
                  </button>
                </div>
              </div>
            )}

            {!isForgot && (
              <div className="mt-6">
                <button
                  type="button"
                  onClick={handleGoogleSignIn}
                  className="btn-tactile flex w-full items-center justify-center gap-2 rounded-full border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-4 py-2.5 text-sm font-medium text-[var(--text-primary)] hover:bg-[var(--bg-subtle)]"
                >
                  <span>Log in with Google</span>
                </button>

                <div className="my-4 flex items-center gap-3">
                  <div className="h-px flex-1 bg-[var(--border-hairline)]" />
                  <span className="text-xs text-[var(--text-secondary)]">or use your email</span>
                  <div className="h-px flex-1 bg-[var(--border-hairline)]" />
                </div>
              </div>
            )}

            <form onSubmit={handleSubmit} className={isForgot ? "mt-6 space-y-4" : "space-y-4"} noValidate>
              {isSignup && !isForgot && (
                <div>
                  <label
                    htmlFor="auth-name"
                    className="mb-1.5 block text-xs font-medium text-[var(--text-secondary)]"
                  >
                    First name
                  </label>
                  <input
                    id="auth-name"
                    type="text"
                    autoComplete="name"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Your name"
                    className="h-10 w-full rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-4 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-secondary)]/60 focus:border-[var(--text-primary)] focus:outline-none"
                    required
                  />
                </div>
              )}

              <div>
                <label
                  htmlFor="auth-email"
                  className="mb-1.5 block text-xs font-medium text-[var(--text-secondary)]"
                >
                  Email
                </label>
                <input
                  id="auth-email"
                  type="email"
                  autoComplete="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com"
                  className="h-10 w-full rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-4 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-secondary)]/60 focus:border-[var(--text-primary)] focus:outline-none"
                  required
                />
              </div>

              {!isForgot && (
                <div>
                  <div className="mb-1.5 flex items-center justify-between">
                    <label
                      htmlFor="auth-password"
                      className="block text-xs font-medium text-[var(--text-secondary)]"
                    >
                      Password
                    </label>
                    {!isSignup && (
                      <button
                        type="button"
                        onClick={() => {
                          setIsForgot(true);
                          setError(null);
                          setNotice(null);
                        }}
                        className="text-xs text-[var(--text-secondary)] underline-offset-4 hover:text-[var(--text-primary)] hover:underline"
                      >
                        Forgot password?
                      </button>
                    )}
                  </div>
                  <div className="relative">
                    <input
                      id="auth-password"
                      type={showPassword ? "text" : "password"}
                      autoComplete={isSignup ? "new-password" : "current-password"}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder={isSignup ? "Use 6 or more characters" : "Type your password"}
                      className="h-10 w-full rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] pl-4 pr-10 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-secondary)]/60 focus:border-[var(--text-primary)] focus:outline-none"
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
              )}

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
                <span>
                  {submitting
                    ? isForgot
                      ? "Sending link..."
                      : isSignup
                      ? "Creating account..."
                      : "Logging in..."
                    : isForgot
                    ? "Send reset link"
                    : isSignup
                    ? "Create account"
                    : "Log in"}
                </span>
                <ArrowRight className="size-4" />
              </button>
            </form>

            <div className="mt-6 border-t border-[var(--border-hairline)] pt-5 text-center text-xs text-[var(--text-secondary)]">
              {isForgot ? (
                <button
                  type="button"
                  onClick={() => {
                    setIsForgot(false);
                    setError(null);
                    setNotice(null);
                  }}
                  className="font-medium text-[var(--text-primary)] underline-offset-4 hover:underline"
                >
                  ← Back to log in
                </button>
              ) : isSignup ? (
                <>
                  Already have an account?{" "}
                  <Link
                    href="/login"
                    className="font-medium text-[var(--text-primary)] underline-offset-4 hover:underline"
                  >
                    Log in
                  </Link>
                </>
              ) : (
                <>
                  New to Untangle?{" "}
                  <Link
                    href="/signup"
                    className="font-medium text-[var(--text-primary)] underline-offset-4 hover:underline"
                  >
                    Sign up
                  </Link>
                </>
              )}
            </div>
          </LiquidGlass>
        </div>
      </main>
    </div>
  );
}
