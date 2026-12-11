"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Check, ChevronDown } from "lucide-react";
import { LiquidGlass } from "@/components/LiquidGlass";

export interface SelectOption<T extends string> {
  value: T;
  label: string;
  dotClass?: string;
}

interface CustomSelectProps<T extends string> {
  value: T;
  onChange: (value: T) => void;
  options: SelectOption<T>[];
  ariaLabel: string;
  placement?: "top" | "bottom";
  size?: "sm" | "md";
  className?: string;
}

interface MenuCoords {
  top: number;
  left: number;
  width: number;
}

export function CustomSelect<T extends string>({
  value,
  onChange,
  options,
  ariaLabel,
  placement = "bottom",
  size = "sm",
  className = "",
}: CustomSelectProps<T>) {
  const [open, setOpen] = useState(false);
  const [coords, setCoords] = useState<MenuCoords | null>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);

  const selectedOption = options.find((o) => o.value === value) || options[0];

  const updateCoords = useCallback(() => {
    const btn = buttonRef.current;
    if (!btn) return;
    const rect = btn.getBoundingClientRect();
    setCoords({
      top: placement === "top" ? rect.top - 6 : rect.bottom + 6,
      left: rect.left,
      width: rect.width,
    });
  }, [placement]);

  useEffect(() => {
    if (!open) return;

    const onPointerDown = (e: MouseEvent) => {
      const target = e.target as Node;
      const inTrigger = containerRef.current?.contains(target);
      const inMenu = menuRef.current?.contains(target);
      if (!inTrigger && !inMenu) {
        setOpen(false);
      }
    };

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setOpen(false);
      } else if (e.key === "ArrowDown" || e.key === "ArrowUp") {
        e.preventDefault();
        const idx = options.findIndex((o) => o.value === value);
        const nextIdx =
          e.key === "ArrowDown"
            ? (idx + 1) % options.length
            : (idx - 1 + options.length) % options.length;
        onChange(options[nextIdx].value);
      }
    };

    window.addEventListener("resize", updateCoords);
    window.addEventListener("scroll", updateCoords, true);
    document.addEventListener("mousedown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);

    return () => {
      window.removeEventListener("resize", updateCoords);
      window.removeEventListener("scroll", updateCoords, true);
      document.removeEventListener("mousedown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [open, options, value, onChange, updateCoords]);

  const handleToggle = () => {
    if (!open) {
      updateCoords();
      setOpen(true);
    } else {
      setOpen(false);
    }
  };

  return (
    <div ref={containerRef} className={`relative inline-block ${className}`}>
      <button
        ref={buttonRef}
        type="button"
        onClick={handleToggle}
        aria-label={ariaLabel}
        aria-haspopup="listbox"
        aria-expanded={open}
        className={`btn-tactile hit-44 inline-flex w-full items-center justify-between gap-2 rounded-full border border-[var(--border-hairline)] bg-[var(--bg-surface)] font-medium text-[var(--text-primary)] hover:bg-[var(--bg-subtle)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--text-primary)] ${
          size === "md" ? "h-10 px-4 text-sm" : "h-8 px-3 text-xs"
        }`}
      >
        <span className="flex items-center gap-1.5">
          {selectedOption?.dotClass && (
            <span className={`size-2 rounded-full ${selectedOption.dotClass}`} />
          )}
          <span>{selectedOption?.label}</span>
        </span>
        <ChevronDown
          className={`size-3 text-[var(--text-secondary)] transition-transform duration-150 ${
            open ? "rotate-180" : ""
          }`}
        />
      </button>

      {open &&
        coords &&
        typeof document !== "undefined" &&
        createPortal(
          <div
            ref={menuRef}
            style={{
              position: "fixed",
              top: coords.top,
              left: coords.left,
              minWidth: coords.width,
              width: "max-content",
              transform: placement === "top" ? "translateY(-100%)" : undefined,
            }}
            className="z-[100]"
          >
            <LiquidGlass variant="menu" className="animate-panel-in p-1.5">
              <ul role="listbox" aria-label={ariaLabel} className="space-y-0.5">
                {options.map((opt) => {
                  const isSelected = opt.value === value;
                  return (
                    <li key={opt.value} role="option" aria-selected={isSelected}>
                      <button
                        type="button"
                        onClick={() => {
                          onChange(opt.value);
                          setOpen(false);
                        }}
                        className={`flex w-full items-center justify-between gap-2.5 rounded-full px-3 py-1.5 text-left text-xs transition-colors ${
                          isSelected
                            ? "bg-[var(--text-primary)] text-[var(--bg-canvas)] font-medium"
                            : "text-[var(--text-primary)] hover:bg-[var(--bg-subtle)]/80"
                        }`}
                      >
                        <span className="flex items-center gap-2">
                          {opt.dotClass && (
                            <span className={`size-2 rounded-full ${opt.dotClass}`} />
                          )}
                          <span>{opt.label}</span>
                        </span>
                        {isSelected && <Check className="size-3 shrink-0" />}
                      </button>
                    </li>
                  );
                })}
              </ul>
            </LiquidGlass>
          </div>,
          document.body
        )}
    </div>
  );
}
