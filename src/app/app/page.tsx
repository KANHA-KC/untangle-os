import type { Metadata } from "next";
import { UntangleWorkspace } from "@/components/UntangleWorkspace";

export const metadata: Metadata = {
  title: "Workspace",
  description: "Your calm, energy-aware daily workspace in Untangle OS.",
  robots: {
    index: false,
    follow: false,
  },
};

export default function AppPage() {
  return <UntangleWorkspace />;
}
