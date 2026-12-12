"use client";

import React, { useEffect, useRef } from "react";
import { liquidGlass, LiquidGlassOptions } from "@/lib/liquid-glass";

interface LiquidGlassProps extends React.HTMLAttributes<HTMLDivElement> {
  options?: LiquidGlassOptions;
  variant?: "panel" | "pill" | "card" | "menu";
}

export function LiquidGlass({
  children,
  className = "",
  options,
  variant = "panel",
  ...rest
}: LiquidGlassProps) {
  const ref = useRef<HTMLDivElement>(null);

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (variant !== "card" || e.pointerType !== "mouse") return;
    const el = ref.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    el.style.setProperty("--lg-x", `${e.clientX - rect.left}px`);
    el.style.setProperty("--lg-y", `${e.clientY - rect.top}px`);
  };

  useEffect(() => {
    const el = ref.current;
    if (!el) return;

    // Tuned presets from the liquid-glass skill: pill navs, subtle cards, default panels
    const defaults: LiquidGlassOptions =
      variant === "pill"
        ? { scale: -85, chroma: 4.5, border: 0.09, blur: 2, saturate: 1.6, fallbackBlur: 12 }
        : variant === "card"
        ? { scale: -60, chroma: 4, border: 0.07, blur: 3, saturate: 1.5, fallbackBlur: 16 }
        : variant === "menu"
        ? { scale: -75, chroma: 4, border: 0.08, blur: 10, radius: 18, fallbackBlur: 20 }
        : { scale: -112, chroma: 6, border: 0.07, blur: 3, saturate: 1.5, fallbackBlur: 18 };

    const instance = liquidGlass(el, { ...defaults, ...options });
    return () => instance.destroy();
  }, [variant, options]);

  const dressingClass =
    variant === "pill"
      ? "liquid-glass-pill"
      : variant === "card"
      ? "liquid-glass-card"
      : variant === "menu"
      ? "liquid-glass-menu"
      : "liquid-glass-panel";

  return (
    <div
      ref={ref}
      onPointerMove={handlePointerMove}
      className={`${dressingClass} ${className}`}
      {...rest}
    >
      {children}
    </div>
  );
}
