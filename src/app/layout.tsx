import type { Metadata, Viewport } from "next";
import { Plus_Jakarta_Sans } from "next/font/google";
import { Providers } from "@/components/Providers";
import { PwaInstallBanner } from "@/components/PwaInstallBanner";
import "./globals.css";

const plusJakarta = Plus_Jakarta_Sans({
  variable: "--font-sans",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
});

const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL || "https://untangleos.app";

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: "Untangle your daily life",
    template: "%s — Untangle",
  },
  description:
    "Offload mental clutter, pick 2–3 clear life tracks, and build sustainable daily momentum without burnout.",
  openGraph: {
    type: "website",
    siteName: "Untangle",
    title: "Untangle your daily life",
    description:
      "Turn scattered classes, internships, and money stress into 2–3 clear life tracks in 60 seconds. No red overdue badges, no broken streaks.",
    url: "/",
  },
  twitter: {
    card: "summary_large_image",
    title: "Untangle your daily life",
    description:
      "Turn scattered classes, internships, and money stress into 2–3 clear life tracks in 60 seconds.",
  },
  robots: {
    index: true,
    follow: true,
  },
  icons: {
    icon: [{ url: "/icon.svg", type: "image/svg+xml" }],
    apple: "/apple-icon",
  },
  appleWebApp: {
    capable: true,
    statusBarStyle: "default",
    title: "Untangle",
  },
};

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#F3F5F2" },
    { media: "(prefers-color-scheme: dark)", color: "#161514" },
  ],
  viewportFit: "cover",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      data-palette="volt"
      className={`${plusJakarta.variable} h-full antialiased`}
      suppressHydrationWarning
    >
      <head>
        {/* Apply this device's saved theme and palette before first paint, so the page never flashes the other one */}
        <script
          dangerouslySetInnerHTML={{
            __html: `try{var t=localStorage.getItem("untangle_os_theme_v1");if(t!=="light"&&t!=="dark"){var s=JSON.parse(localStorage.getItem("untangle_os_state_v2")||"null");t=s&&s.settings&&s.settings.theme==="dark"?"dark":"light"}document.documentElement.setAttribute("data-theme",t);var p=localStorage.getItem("untangle_os_palette_v1");if(["volt","butter","glacier","matcha","apricot"].indexOf(p)<0){var q=JSON.parse(localStorage.getItem("untangle_os_state_v2")||"null");p=q&&q.settings&&q.settings.uiDesigner&&q.settings.uiDesigner.paletteId;if(["volt","butter","glacier","matcha","apricot"].indexOf(p)<0)p="volt"}document.documentElement.setAttribute("data-palette",p);var u=(JSON.parse(localStorage.getItem("untangle_os_state_v2")||"null")||{}).settings;u=u&&u.uiDesigner;if(u){if(typeof u.highlightId==="string")document.documentElement.setAttribute("data-highlight",u.highlightId);if(typeof u.headingFont==="string")document.documentElement.setAttribute("data-heading-font",u.headingFont)}}catch(e){}`,
          }}
        />
      </head>
      <body className="min-h-dvh flex flex-col bg-[var(--bg-canvas)] text-[var(--text-primary)] font-sans">
        <Providers>{children}</Providers>
        <PwaInstallBanner />
      </body>
    </html>
  );
}
