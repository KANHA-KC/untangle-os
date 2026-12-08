import type { Metadata } from "next";
import { ResetPasswordView } from "@/components/views/ResetPasswordView";

export const metadata: Metadata = {
  title: "Reset password — Untangle",
  description: "Choose a new password for your Untangle workspace.",
};

export default function ResetPasswordPage() {
  return <ResetPasswordView />;
}
