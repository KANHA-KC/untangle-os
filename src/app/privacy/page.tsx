import type { Metadata } from "next";
import { LegalDocumentShell, type LegalSection } from "@/components/LegalDocumentShell";

export const metadata: Metadata = {
  title: "Privacy Policy — Untangle",
  description:
    "How Untangle stores and syncs your workspace in Supabase, handles guest trial sessions, calendar feeds, and user privacy.",
};

const PRIVACY_SECTIONS: LegalSection[] = [
  {
    id: "overview",
    title: "1. Privacy-conscious cloud workspace",
    paragraphs: [
      "Untangle is a cloud-backed workspace powered by Supabase so your tasks, focus anchors, habits, and Life Packs stay synced across your devices. If you try the workspace as a guest before creating an account, your preview session is held temporarily in your browser until you sign up or clear your session.",
      "We do not run third-party advertising trackers, behavioral profiling networks, or data broker integrations.",
    ],
  },
  {
    id: "data-collected",
    title: "2. Information we collect and process",
    paragraphs: [
      "Depending on how you use Untangle, we process only the information needed for the features you turn on:",
    ],
    bullets: [
      "Account & workspace data (signed in): If you create an account or sign in with email or Google OAuth, we store your email address, user ID, tasks, focus anchors, notes dump, active-day records, calendar feed URLs, theme choices, and Life Pack entries in your private Supabase workspace.",
      "Guest trial session (before sign-up): If you test Untangle without an account, your trial workspace state is temporarily stored in your browser so you can explore without a login wall.",
      "Pilot / Beta waitlist: If you submit the waitlist form, we store your email address, selected use case, pricing preference, and an internal referral code.",
      "Calendar .ics feeds: When you connect a read-only .ics calendar link, our server fetches and parses event dates on request so they appear in your monthly calendar view without storing external account passwords.",
      "First-party telemetry: Minimal page and feature interaction events (such as workspace setup or pack toggles) used solely to improve reliability and usability.",
    ],
  },
  {
    id: "how-used",
    title: "3. How we use your information",
    paragraphs: [
      "We use the data above strictly to operate Untangle, keep your workspace synced across devices, send pilot updates you signed up for, and fix product issues.",
      "We never sell, rent, or trade your personal information, tasks, notes, or Life Pack records to third parties.",
    ],
  },
  {
    id: "infrastructure",
    title: "4. Service providers and storage",
    paragraphs: [
      "Untangle uses Supabase for authentication and row-level-secured PostgreSQL database storage, along with standard web hosting infrastructure to serve the application.",
      "All network requests between your browser and our servers use HTTPS encryption in transit.",
    ],
  },
  {
    id: "retention-rights",
    title: "5. Retention, deletion, and your choices",
    paragraphs: [
      "Account workspace data and waitlist entries are kept while your account or beta registration remains active. Temporary guest trial data in your browser remains until you sign up, reset your workspace, or clear your browser storage.",
      "You can request access, export, correction, or complete deletion of any account or waitlist data at any time by writing to privacy@untangleos.app. For full EU/UK data rights details, see our GDPR page.",
    ],
  },
];

export default function PrivacyPolicyPage() {
  return (
    <LegalDocumentShell
      breadcrumbLabel="Privacy Policy"
      title="Your desk belongs to you."
      subtitle="Clear, plain-language documentation of how Untangle stores and syncs your workspace, handles guest trial sessions, and protects your data."
      lastUpdated="December 12, 2026"
      sections={PRIVACY_SECTIONS}
    />
  );
}
