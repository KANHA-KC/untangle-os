import type { Metadata } from "next";
import { AuthView } from "@/components/views/AuthView";

export const metadata: Metadata = {
  title: "Log in — Untangle OS",
  description: "Sign in to your Untangle OS workspace.",
};

export default function LoginPage() {
  return <AuthView mode="login" />;
}
