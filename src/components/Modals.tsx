"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import { Compass, FileText, Layers, RotateCcw, Search, SunMedium, Telescope, X } from "lucide-react";
import { useUntangle } from "@/context/UntangleContext";
import { LiquidGlass } from "@/components/LiquidGlass";

export function GlobalModalsAndShortcuts() {
  const {
    state,
    isCommandOpen,
    setIsCommandOpen,
    isQuickDumpOpen,
    setIsQuickDumpOpen,
    isFreshStartOpen,
    setIsFreshStartOpen,
    setActiveTab,
    cycleEnergyMode,
    addDumpNote,
    addTask,
    performFreshStart,
  } = useUntangle();

  const [cmdQuery, setCmdQuery] = useState("");
  const [dumpText, setDumpText] = useState("");
  const cmdInputRef = useRef<HTMLInputElement>(null);

  const closeCommand = useCallback(() => {
    cmdInputRef.current?.blur();
    setIsCommandOpen(false);
  }, [setIsCommandOpen]);

  const q = cmdQuery.trim().toLowerCase();
  const matchingTasks = q
    ? state.tasks.filter((t) => t.title.toLowerCase().includes(q)).slice(0, 4)
    : [];
  const matchingTracks = q
    ? state.tracks.filter((tr) => tr.title.toLowerCase().includes(q)).slice(0, 3)
    : [];
  const matchingNotes = q
    ? state.dumpNotes
        .filter(
          (n) =>
            n.title.toLowerCase().includes(q) || n.content.toLowerCase().includes(q)
        )
        .slice(0, 3)
    : [];

  // Keyboard-first shortcuts: Cmd/Ctrl+K, Cmd/Ctrl+D, E
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const isTyping =
        target &&
        (target.tagName === "INPUT" ||
          target.tagName === "TEXTAREA" ||
          target.isContentEditable);

      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        if (isCommandOpen) {
          closeCommand();
        } else {
          setIsCommandOpen(true);
        }
        return;
      }

      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "d") {
        e.preventDefault();
        setIsQuickDumpOpen(!isQuickDumpOpen);
        return;
      }

      if (!isTyping && e.key.toLowerCase() === "e" && !e.metaKey && !e.ctrlKey) {
        cycleEnergyMode();
      }

      if (e.key === "Escape") {
        closeCommand();
        setIsQuickDumpOpen(false);
        setIsFreshStartOpen(false);
      }
    };

    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [
    isCommandOpen,
    isQuickDumpOpen,
    closeCommand,
    setIsCommandOpen,
    setIsQuickDumpOpen,
    setIsFreshStartOpen,
    cycleEnergyMode,
  ]);

  const handleQuickDumpSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!dumpText.trim()) return;
    addDumpNote("Quick note", dumpText, "unsorted");
    setDumpText("");
    setIsQuickDumpOpen(false);
  };

  const handleCommandAction = (e: React.FormEvent) => {
    e.preventDefault();
    if (!cmdQuery.trim()) return;
    addTask(cmdQuery, { isAnchor: false, timeBlock: "afternoon" });
    setCmdQuery("");
    closeCommand();
  };

  return (
    <>
      {/* Command Palette (Cmd/Ctrl + K) — Zero animation per frequency gate */}
      {isCommandOpen && (
        <div
          className="fixed inset-0 z-50 flex items-start justify-center bg-black/18 pt-24 px-4"
          onClick={closeCommand}
        >
          <LiquidGlass
            variant="panel"
            className="w-full max-w-lg p-4"
            onClick={(e) => e.stopPropagation()}
            role="dialog"
            aria-label="Search and commands"
          >
            <form
              onSubmit={handleCommandAction}
              autoComplete="off"
              className="flex items-center gap-2.5 border-b border-[var(--border-hairline)] pb-3"
            >
              <Search className="size-4 text-[var(--text-secondary)]" />
              <input
                ref={cmdInputRef}
                autoFocus
                type="search"
                name="untangle-command-search"
                autoComplete="off"
                autoCorrect="off"
                autoCapitalize="off"
                spellCheck={false}
                data-lpignore="true"
                data-1p-ignore="true"
                data-form-type="other"
                value={cmdQuery}
                onChange={(e) => setCmdQuery(e.target.value)}
                placeholder="Search tasks, projects and notes. Press Enter to add a task to Today."
                className="flex-1 bg-transparent text-sm focus:outline-none"
              />
              <button
                type="button"
                onClick={closeCommand}
                aria-label="Close search"
                className="rounded-full p-1 text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)]"
              >
                <X className="size-4" />
              </button>
            </form>

            {q && (
              <div className="mt-3 max-h-56 space-y-2 overflow-y-auto border-b border-[var(--border-hairline)] pb-3 text-xs">
                {matchingTasks.length === 0 &&
                matchingTracks.length === 0 &&
                matchingNotes.length === 0 ? (
                  <p className="px-2 py-1 text-[var(--text-secondary)]">
                    No results. Press <kbd className="rounded bg-[var(--bg-subtle)] px-1">Enter</kbd> to add “{cmdQuery}” as a task in Today.
                  </p>
                ) : (
                  <>
                    {matchingTasks.map((t) => (
                      <button
                        key={t.id}
                        type="button"
                        onClick={() => {
                          setActiveTab("today");
                          setIsCommandOpen(false);
                        }}
                        className="flex w-full items-center justify-between rounded-xl px-2.5 py-1.5 text-left hover:bg-[var(--bg-subtle)]"
                      >
                        <span className="truncate font-medium">{t.title}</span>
                        <span className="shrink-0 text-xs text-[var(--text-secondary)]">
                          Today
                        </span>
                      </button>
                    ))}
                    {matchingTracks.map((tr) => (
                      <button
                        key={tr.id}
                        type="button"
                        onClick={() => {
                          setActiveTab("path");
                          setIsCommandOpen(false);
                        }}
                        className="flex w-full items-center justify-between rounded-xl px-2.5 py-1.5 text-left hover:bg-[var(--bg-subtle)]"
                      >
                        <span className="truncate font-medium">{tr.title}</span>
                        <span className="shrink-0 text-xs text-[var(--text-secondary)]">
                          Path
                        </span>
                      </button>
                    ))}
                    {matchingNotes.map((n) => (
                      <button
                        key={n.id}
                        type="button"
                        onClick={() => {
                          setActiveTab("dump");
                          setIsCommandOpen(false);
                        }}
                        className="flex w-full items-center justify-between rounded-xl px-2.5 py-1.5 text-left hover:bg-[var(--bg-subtle)]"
                      >
                        <span className="truncate font-medium">{n.title}</span>
                        <span className="shrink-0 text-xs text-[var(--text-secondary)]">
                          Dump
                        </span>
                      </button>
                    ))}
                  </>
                )}
              </div>
            )}

            <div className="mt-3 grid grid-cols-2 gap-1.5 text-xs">
              <button
                type="button"
                onClick={() => {
                  setActiveTab("today");
                  setIsCommandOpen(false);
                }}
                className="flex items-center gap-2 rounded-xl px-3 py-2 hover:bg-[var(--bg-subtle)]"
              >
                <SunMedium className="size-3.5" />
                <span>Go to the Today tab</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setActiveTab("path");
                  setIsCommandOpen(false);
                }}
                className="flex items-center gap-2 rounded-xl px-3 py-2 hover:bg-[var(--bg-subtle)]"
              >
                <Compass className="size-3.5" />
                <span>Go to the Path tab</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setActiveTab("vision");
                  setIsCommandOpen(false);
                }}
                className="flex items-center gap-2 rounded-xl px-3 py-2 hover:bg-[var(--bg-subtle)]"
              >
                <Telescope className="size-3.5" />
                <span>Go to the Vision board</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setActiveTab("dump");
                  setIsCommandOpen(false);
                }}
                className="flex items-center gap-2 rounded-xl px-3 py-2 hover:bg-[var(--bg-subtle)]"
              >
                <FileText className="size-3.5" />
                <span>Go to the Dump tab</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setActiveTab("packs");
                  setIsCommandOpen(false);
                }}
                className="flex items-center gap-2 rounded-xl px-3 py-2 hover:bg-[var(--bg-subtle)]"
              >
                <Layers className="size-3.5" />
                <span>Go to the Packs tab</span>
              </button>
            </div>
          </LiquidGlass>
        </div>
      )}

      {/* Instant Quick Dump Modal (Cmd/Ctrl + D) — Zero animation per frequency gate */}
      {isQuickDumpOpen && (
        <div
          className="fixed inset-0 z-50 flex items-start justify-center bg-black/18 pt-24 px-4"
          onClick={() => setIsQuickDumpOpen(false)}
        >
          <LiquidGlass
            variant="panel"
            className="w-full max-w-lg p-5"
            onClick={(e) => e.stopPropagation()}
            role="dialog"
            aria-label="Write a quick note"
          >
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-semibold">Write a quick note</h2>
              <button
                type="button"
                onClick={() => setIsQuickDumpOpen(false)}
                aria-label="Close quick note"
                className="rounded-full p-1 text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)]"
              >
                <X className="size-4" />
              </button>
            </div>
            <form onSubmit={handleQuickDumpSubmit} className="mt-3 space-y-3">
              <textarea
                autoFocus
                rows={4}
                value={dumpText}
                onChange={(e) => setDumpText(e.target.value)}
                placeholder="Type your note. You can sort it later in the Dump tab."
                className="w-full rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)] p-3.5 text-sm focus:border-[var(--text-primary)] focus:outline-none"
              />
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setIsQuickDumpOpen(false)}
                  className="rounded-full px-4 py-1.5 text-xs text-[var(--text-secondary)]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="btn-tactile rounded-full bg-[var(--accent-terracotta)] px-4 py-1.5 text-xs font-medium text-[var(--on-terracotta)]"
                >
                  Save to Dump tab
                </button>
              </div>
            </form>
          </LiquidGlass>
        </div>
      )}

      {/* Fresh Start AlertDialog */}
      {isFreshStartOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/18 px-4"
          onClick={() => setIsFreshStartOpen(false)}
        >
          <LiquidGlass
            variant="panel"
            className="animate-panel-in w-full max-w-md p-6"
            onClick={(e) => e.stopPropagation()}
            role="alertdialog"
            aria-labelledby="fresh-start-title"
          >
            <div className="flex items-center gap-2 text-[var(--accent-terracotta)]">
              <RotateCcw className="size-4" />
              <h2 id="fresh-start-title" className="text-base font-semibold text-[var(--text-primary)]">
                Start again with an empty Today?
              </h2>
            </div>
            <p className="mt-2 text-sm text-[var(--text-secondary)] text-pretty">
              We move all tasks that are not done into 1 note in the Dump tab. The note shows the date. You do not lose any tasks. Then Today is empty.
            </p>
            <div className="mt-5 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setIsFreshStartOpen(false)}
                className="rounded-full px-4 py-2 text-xs text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)]"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={performFreshStart}
                className="btn-tactile rounded-full bg-[var(--accent-terracotta)] px-4 py-2 text-xs font-medium text-[var(--on-terracotta)]"
              >
                Start again
              </button>
            </div>
          </LiquidGlass>
        </div>
      )}
    </>
  );
}
