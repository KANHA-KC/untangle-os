import type { Metadata } from "next";
import { LegalDocumentShell, type LegalSection } from "@/components/LegalDocumentShell";

export const metadata: Metadata = {
  title: "GDPR Compliance — Untangle",
  description:
    "Information on Untangle's lawful bases, data minimization, and your rights under the General Data Protection Regulation (GDPR).",
};

const GDPR_SECTIONS: LegalSection[] = [
  {
    id: "commitment",
    title: "1. Our GDPR commitment",
    paragraphs: [
      "If you are located in the European Economic Area (EEA), the United Kingdom, or Switzerland, you have strong privacy rights under the General Data Protection Regulation (GDPR) and equivalent UK/Swiss data protection laws.",
      "Untangle applies data minimization by default: you can use the core workspace in guest mode with data kept locally in your browser without creating an account.",
    ],
  },
  {
    id: "lawful-bases",
    title: "2. Lawful bases for processing",
    paragraphs: [
      "When Untangle processes personal data on our servers, we rely on the following lawful bases under Article 6 of the GDPR:",
    ],
    bullets: [
      "Performance of a contract (Art. 6(1)(b)): Authenticating your account and syncing your workspace across devices when you sign up or log in.",
      "Consent (Art. 6(1)(a)): Recording your email when you join the Founding Beta waitlist or connect an optional external .ics calendar feed.",
      "Legitimate interests (Art. 6(1)(f)): Keeping the application secure, preventing abuse, and collecting minimal first-party diagnostics to fix bugs.",
    ],
  },
  {
    id: "your-rights",
    title: "3. Your rights under the GDPR",
    paragraphs: [
      "Subject to applicable law, you can exercise any of the following rights at any time:",
    ],
    bullets: [
      "Right of access (Art. 15): Request a copy of the personal data we hold about you.",
      "Right to rectification (Art. 16): Correct inaccurate profile or account information.",
      "Right to erasure (Art. 17): Request permanent deletion of your account, synced workspace, and waitlist record at any time (or clear temporary guest trial data in your browser).",
      "Right to restrict processing (Art. 18) and Right to object (Art. 21): Ask us to pause or stop specific processing activities.",
      "Right to data portability (Art. 20): Request your synced workspace data in a structured, machine-readable JSON format.",
      "Right to withdraw consent and complain: Withdraw waitlist consent at any time, or lodge a complaint with your local Data Protection Authority.",
    ],
  },
  {
    id: "transfers",
    title: "4. Sub-processors and international transfers",
    paragraphs: [
      "We limit sub-processors to essential infrastructure required to run authentication, database sync, and hosting (including Supabase for authentication and encrypted database storage).",
      "Where data is processed outside the EEA or UK, transfers rely on recognized safeguards such as Standard Contractual Clauses (SCCs) or equivalent adequacy mechanisms provided by our infrastructure partners.",
    ],
  },
  {
    id: "contact",
    title: "5. How to submit a GDPR request",
    paragraphs: [
      "To request data access, portability, correction, or deletion, email privacy@untangleos.app from the email address associated with your Untangle account or waitlist entry.",
      "We respond to verified requests within 30 days as required under Article 12 of the GDPR.",
    ],
  },
];

export default function GdprPage() {
  return (
    <LegalDocumentShell
      breadcrumbLabel="GDPR"
      title="Data rights & transparency."
      subtitle="How Untangle complies with the EU/UK General Data Protection Regulation (GDPR), our lawful bases, and how to exercise your privacy rights."
      lastUpdated="December 12, 2026"
      sections={GDPR_SECTIONS}
    />
  );
}
