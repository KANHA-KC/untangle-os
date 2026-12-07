import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Untangle OS — Calm Daily Workspace",
    short_name: "Untangle OS",
    description:
      "Offload mental clutter, pick 2–3 clear life tracks, and build sustainable daily momentum without burnout.",
    start_url: "/app",
    scope: "/",
    display: "standalone",
    orientation: "any",
    background_color: "#FDFBF6",
    theme_color: "#FDFBF6",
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
