import { ImageResponse } from "next/og";
import {
  WORDMARK_DOT,
  WORDMARK_LEAD_PATH,
  WORDMARK_T_CROSS_PATH,
  WORDMARK_THREAD_PATH,
} from "@/lib/untangleGeometry";

export const alt = "Untangle OS — Calm, Energy-Aware Daily Workspace";
export const size = {
  width: 1200,
  height: 630,
};
export const contentType = "image/png";

export default function OpenGraphImage() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          backgroundColor: "#F4F7FA",
          padding: "64px 72px",
          color: "#1C1B1A",
          fontFamily: "sans-serif",
        }}
      >
        {/* Top thread wordmark logo */}
        <div style={{ display: "flex", alignItems: "center", gap: "14px" }}>
          <svg width="210" height="52" viewBox="0 0 156 38" fill="none">
            <path d={WORDMARK_LEAD_PATH} stroke="#D97757" strokeWidth="2.1" strokeLinecap="round" />
            <path
              d={WORDMARK_THREAD_PATH}
              stroke="#1C1B1A"
              strokeWidth="2.15"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            <path d={WORDMARK_T_CROSS_PATH} stroke="#D97757" strokeWidth="1.9" strokeLinecap="round" />
            <circle cx={WORDMARK_DOT.cx} cy={WORDMARK_DOT.cy} r={WORDMARK_DOT.r} fill="#D97757" />
          </svg>
          <span
            style={{
              fontSize: "16px",
              fontWeight: 600,
              color: "#6E6A65",
              backgroundColor: "#FFFFFF",
              border: "1.5px solid #DDE5EE",
              borderRadius: "9999px",
              padding: "4px 12px",
            }}
          >
            OS
          </span>
        </div>

        {/* Centerpiece: Bundled Thread -> 3 Calm Tracks */}
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            backgroundColor: "#FFFFFF",
            border: "2px solid #DDE5EE",
            borderRadius: "28px",
            padding: "44px 52px",
          }}
        >
          <div style={{ display: "flex", flexDirection: "column", maxWidth: "560px", gap: "16px" }}>
            <span
              style={{
                fontSize: "15px",
                fontWeight: 600,
                letterSpacing: "0.08em",
                textTransform: "uppercase",
                color: "#D97757",
              }}
            >
              Calm, Energy-Aware Daily Workspace
            </span>
            <span style={{ fontSize: "48px", fontWeight: 500, lineHeight: 1.12, letterSpacing: "-0.025em" }}>
              Turn scattered clutter into 2–3 clear life tracks.
            </span>
            <span style={{ fontSize: "20px", color: "#6E6A65", lineHeight: 1.45 }}>
              Zero red overdue badges. Zero broken streaks. Built for real human energy.
            </span>
          </div>

          <svg width="380" height="170" viewBox="0 0 380 170" fill="none">
            {/* Tangled bundle */}
            <path
              d="M 30 86 C 30 34, 108 26, 114 82 C 120 138, 44 140, 48 82 C 52 36, 134 42, 138 86 C 142 126, 70 130, 82 72 C 92 40, 146 66, 174 86"
              stroke="#D97757"
              strokeWidth="4"
              strokeLinecap="round"
            />
            <path
              d="M 46 60 C 78 24, 142 44, 128 102 C 114 148, 38 122, 62 68"
              stroke="#6E6A65"
              strokeOpacity="0.45"
              strokeWidth="3"
              strokeLinecap="round"
            />
            <path
              d="M 28 98 C 34 26, 142 18, 152 86 C 160 128, 92 146, 54 114"
              stroke="#E5B869"
              strokeOpacity="0.7"
              strokeWidth="2.8"
              strokeLinecap="round"
            />
            {/* Calm parallel tracks */}
            <path
              d="M 174 86 C 210 86, 224 44, 260 44 L 350 44"
              stroke="#D97757"
              strokeWidth="3.5"
              strokeLinecap="round"
            />
            <path
              d="M 174 86 L 350 86"
              stroke="#1C1B1A"
              strokeWidth="3.5"
              strokeLinecap="round"
            />
            <path
              d="M 174 86 C 210 86, 224 128, 260 128 L 350 128"
              stroke="#7A9E7E"
              strokeWidth="3.5"
              strokeLinecap="round"
            />
            <circle cx="350" cy="44" r="6" fill="#D97757" />
            <circle cx="350" cy="86" r="6" fill="#1C1B1A" />
            <circle cx="350" cy="128" r="6" fill="#7A9E7E" />
          </svg>
        </div>

        {/* Footer */}
        <div style={{ display: "flex", justifyContent: "space-between", fontSize: "18px", color: "#6E6A65" }}>
          <span>untangleos.app</span>
          <span>60-Second Brain Dump · 7-Day Stacked Stones</span>
        </div>
      </div>
    ),
    { ...size }
  );
}
