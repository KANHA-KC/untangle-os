import type { Metadata } from "next";
import { AuthView } from "@/components/views/AuthView";

export const metadata: Metadata = {
  title: "Sign up — Untangle",
  description: "Create your Untangle account.",
};

export default function SignupPage() {
  return <AuthView mode="signup" />;
}
