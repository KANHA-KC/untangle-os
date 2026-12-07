"use client";

import React from "react";
import { UntangleProvider } from "@/context/UntangleContext";

export function Providers({ children }: { children: React.ReactNode }) {
  return <UntangleProvider>{children}</UntangleProvider>;
}
