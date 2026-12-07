import { ImageResponse } from "next/og";
import { MONOGRAM_DOT, MONOGRAM_LEAD_PATH, MONOGRAM_THREAD_PATH } from "@/lib/untangleGeometry";

export const size = {
  width: 180,
  height: 180,
};

export const contentType = "image/png";

export default function AppleIcon() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          backgroundColor: "#F4F7FA",
          borderRadius: "40px",
          border: "4px solid #DDE5EE",
        }}
      >
        <svg
          width="132"
          height="102"
          viewBox="0 0 36 28"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
        >
          <path d={MONOGRAM_LEAD_PATH} stroke="#D97757" strokeWidth="2.2" strokeLinecap="round" />
          <path
            d={MONOGRAM_THREAD_PATH}
            stroke="#1C1B1A"
            strokeWidth="2.3"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <circle cx={MONOGRAM_DOT.cx} cy={MONOGRAM_DOT.cy} r={MONOGRAM_DOT.r} fill="#D97757" />
        </svg>
      </div>
    ),
    { ...size }
  );
}
