import type { Metadata } from "next";
import { AuthView } from "@/components/views/AuthView";

export const metadata: Metadata = {
  title: "Sign up — Untangle OS",
  description: "Create your Untangle OS account.",
};

export default function SignupPage() {
  return <AuthView mode="signup" />;
}
