"use client";

import React from "react";
import { UntangleProvider } from "@/context/UntangleContext";
import { SoundFeedbackBridge } from "@/components/SoundFeedbackBridge";

export function Providers({ children }: { children: React.ReactNode }) {
  return (
    <UntangleProvider>
      <SoundFeedbackBridge />
      {children}
    </UntangleProvider>
  );
}
