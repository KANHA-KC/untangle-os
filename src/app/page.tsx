import type { Metadata } from "next";
import { LandingPage } from "@/components/LandingPage";

export const metadata: Metadata = {
  title: "Untangle OS — Calm, Energy-Aware Daily Workspace for Students & Young Adults",
  description:
    "Turn scattered classes, internships, and money stress into 2–3 clear life tracks in 60 seconds. No red overdue badges, no broken streaks.",
  alternates: {
    canonical: "/",
  },
};

export default function HomePage() {
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "SoftwareApplication",
    name: "Untangle OS",
    applicationCategory: "ProductivityApplication",
    operatingSystem: "Web",
    description:
      "Calm, energy-aware daily workspace for college students and early-career adults (ages 18–25).",
    offers: {
      "@type": "Offer",
      price: "0",
      priceCurrency: "USD",
    },
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />
      <LandingPage />
    </>
  );
}
