import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Untangle — Calm Daily Workspace",
    short_name: "Untangle",
    description:
      "Offload mental clutter, pick 2–3 clear life tracks, and build sustainable daily momentum without burnout.",
    start_url: "/app",
    scope: "/",
    display: "standalone",
    orientation: "any",
    background_color: "#F3F5F2",
    theme_color: "#F3F5F2",
    categories: ["productivity", "lifestyle", "education"],
    icons: [
      {
        src: "/icon.svg",
        sizes: "any",
        type: "image/svg+xml",
        purpose: "any",
      },
      {
        src: "/apple-icon",
        sizes: "180x180",
        type: "image/png",
      },
    ],
  };
}
