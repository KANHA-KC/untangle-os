"use client";

import React, { useEffect, useRef, useState } from "react";
import { Calendar, ChevronLeft, ChevronRight } from "lucide-react";
import { LiquidGlass } from "@/components/LiquidGlass";

interface CustomDatePickerProps {
  value: string; // YYYY-MM-DD
  onChange: (isoDate: string) => void;
  maxDate?: string; // YYYY-MM-DD
  placeholder?: string;
  ariaLabel?: string;
  align?: "left" | "right";
}

const WEEKDAYS = ["Mo", "Tu", "We", "Th", "Fr", "Sa", "Su"];

export function formatIsoToDdMmYyyy(iso: string): string {
  if (!iso || !/^\d{4}-\d{2}-\d{2}$/.test(iso)) return "";
  const [y, m, d] = iso.split("-");
  return `${d}/${m}/${y}`;
}

function toIso(year: number, monthIndex: number, day: number): string {
  const m = String(monthIndex + 1).padStart(2, "0");
  const d = String(day).padStart(2, "0");
  return `${year}-${m}-${d}`;
}

export function CustomDatePicker({
  value,
  onChange,
  maxDate,
  placeholder = "DD/MM/YYYY",
  ariaLabel = "Select date",
  align = "right",
}: CustomDatePickerProps) {
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);

  const initialDate =
    value && /^\d{4}-\d{2}-\d{2}$/.test(value)
      ? new Date(`${value}T00:00:00`)
      : new Date();

  const [viewYear, setViewYear] = useState(initialDate.getFullYear());
  const [viewMonth, setViewMonth] = useState(initialDate.getMonth());

  useEffect(() => {
    if (!open) return;
    const onPointerDown = (e: PointerEvent) => {
      if (rootRef.current && !rootRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    window.addEventListener("pointerdown", onPointerDown);
    window.addEventListener("keydown", onKeyDown);
    return () => {
      window.removeEventListener("pointerdown", onPointerDown);
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [open]);

  const firstDayOfMonth = new Date(viewYear, viewMonth, 1);
  // Monday = 0 .. Sunday = 6
  const leadingSpacers = (firstDayOfMonth.getDay() + 6) % 7;
  const daysInMonth = new Date(viewYear, viewMonth + 1, 0).getDate();

  const today = new Date();
  const todayIso = toIso(today.getFullYear(), today.getMonth(), today.getDate());

  const monthLabel = firstDayOfMonth.toLocaleDateString("en-US", {
    month: "long",
    year: "numeric",
  });

  const handlePrevMonth = () => {
    if (viewMonth === 0) {
      setViewMonth(11);
      setViewYear((y) => y - 1);
    } else {
      setViewMonth((m) => m - 1);
    }
  };

  const handleNextMonth = () => {
    if (viewMonth === 11) {
      setViewMonth(0);
      setViewYear((y) => y + 1);
    } else {
      setViewMonth((m) => m + 1);
    }
  };

  return (
    <div ref={rootRef} className="relative inline-block">
      <LiquidGlass variant="pill" className="inline-flex">
        <button
          type="button"
          onClick={() => {
            if (!open && value && /^\d{4}-\d{2}-\d{2}$/.test(value)) {
              const d = new Date(`${value}T00:00:00`);
              setViewYear(d.getFullYear());
              setViewMonth(d.getMonth());
            }
            setOpen((o) => !o);
          }}
          aria-label={ariaLabel}
          aria-expanded={open}
          className="btn-tactile inline-flex h-8 items-center gap-2 rounded-full px-3.5 text-xs font-medium text-[var(--text-primary)] tabular-nums"
        >
          <Calendar className="size-3.5 text-[var(--accent-terracotta)]" />
          <span>{value ? formatIsoToDdMmYyyy(value) : placeholder}</span>
        </button>
      </LiquidGlass>

      {open && (
        <div
          className={`absolute top-full z-50 mt-2 w-64 ${
            align === "right" ? "right-0" : "left-0"
          }`}
        >
          <LiquidGlass variant="menu" className="animate-panel-in p-3.5">
            {/* Month Header */}
            <div className="mb-2.5 flex items-center justify-between">
              <button
                type="button"
                onClick={handlePrevMonth}
                aria-label="Previous month"
                className="btn-tactile flex size-7 items-center justify-center rounded-full text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)] hover:text-[var(--text-primary)]"
              >
                <ChevronLeft className="size-3.5" />
              </button>
              <span className="text-xs font-semibold text-[var(--text-primary)]">
                {monthLabel}
              </span>
              <button
                type="button"
                onClick={handleNextMonth}
                aria-label="Next month"
                className="btn-tactile flex size-7 items-center justify-center rounded-full text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)] hover:text-[var(--text-primary)]"
              >
                <ChevronRight className="size-3.5" />
              </button>
            </div>

            {/* Weekday Header */}
            <div className="mb-1 grid grid-cols-7 text-center text-[10px] font-medium text-[var(--text-secondary)]">
              {WEEKDAYS.map((w) => (
                <div key={w} className="py-1">
                  {w}
                </div>
              ))}
            </div>

            {/* Days Grid */}
            <div className="grid grid-cols-7 gap-0.5 text-center">
              {Array.from({ length: leadingSpacers }).map((_, idx) => (
                <div key={`sp-${idx}`} className="size-7" />
              ))}
              {Array.from({ length: daysInMonth }, (_, i) => i + 1).map((d) => {
                const iso = toIso(viewYear, viewMonth, d);
                const disabled = Boolean(maxDate && iso > maxDate);
                const selected = iso === value;
                const isToday = iso === todayIso;
                return (
                  <button
                    key={iso}
                    type="button"
                    disabled={disabled}
                    onClick={() => {
                      onChange(iso);
                      setOpen(false);
                    }}
                    className={`btn-tactile flex size-7 items-center justify-center rounded-full text-[11px] tabular-nums transition-colors ${
                      selected
                        ? "bg-[var(--text-primary)] font-semibold text-[var(--bg-canvas)]"
                        : isToday
                        ? "border border-[var(--accent-terracotta)] font-semibold text-[var(--accent-terracotta)] hover:bg-[var(--bg-subtle)]"
                        : "text-[var(--text-primary)] hover:bg-[var(--bg-subtle)]"
                    } disabled:cursor-not-allowed disabled:opacity-30`}
                  >
                    {d}
                  </button>
                );
              })}
            </div>

            {/* Footer: Today quick-jump */}
            <div className="mt-2.5 flex items-center justify-between border-t border-[var(--border-hairline)] pt-2">
              <span className="text-[10px] text-[var(--text-secondary)]">DD/MM/YYYY</span>
              <button
                type="button"
                onClick={() => {
                  onChange(todayIso);
                  setOpen(false);
                }}
                className="text-[11px] font-medium text-[var(--accent-terracotta)] hover:underline"
              >
                Today
              </button>
            </div>
          </LiquidGlass>
        </div>
      )}
    </div>
  );
}
