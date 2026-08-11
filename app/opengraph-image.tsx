import { ImageResponse } from "next/og";

export const alt = "Independent Comments — the conversation can continue";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default function OpenGraphImage() {
  return new ImageResponse(
    <div style={{ width: "100%", height: "100%", display: "flex", flexDirection: "column", justifyContent: "space-between", padding: "64px 72px", color: "#111827", backgroundColor: "#ffffff", backgroundImage: "linear-gradient(rgba(37,99,235,.08) 1px, transparent 1px), linear-gradient(90deg, rgba(37,99,235,.08) 1px, transparent 1px)", backgroundSize: "48px 48px", fontFamily: "sans-serif" }}>
      <div style={{ display: "flex", alignItems: "center", gap: 24, fontSize: 30, fontWeight: 800 }}>
        <svg viewBox="0 0 48 48" width="64" height="64">
          <path fill="#2563eb" d="M18 3h21a7 7 0 0 1 7 7v12a7 7 0 0 1-7 7h-2v7l-9-7H18a7 7 0 0 1-7-7V10a7 7 0 0 1 7-7Z" />
          <path fill="#ffffff" d="M22 10h3v3h-3zm7 0h3v3h-3zm7 0h3v3h-3z" />
          <path fill="#111827" stroke="#ffffff" strokeWidth="2" strokeLinejoin="round" d="M9 15h21a8 8 0 0 1 8 8v10a8 8 0 0 1-8 8H20l-10 7v-7H9a8 8 0 0 1-8-8V23a8 8 0 0 1 8-8Z" />
          <path fill="#ffffff" d="M11 26h4v4h-4zm8 0h4v4h-4zm8 0h4v4h-4z" />
        </svg>
        Independent Comments
      </div>
      <div style={{ display: "flex", flexDirection: "column", maxWidth: 1000 }}>
        <div style={{ color: "#2563eb", fontSize: 24, fontWeight: 800, marginBottom: 22 }}>THE POST IS THEIRS.</div>
        <div style={{ display: "flex", flexDirection: "column", fontSize: 78, fontWeight: 900, letterSpacing: -4.5, lineHeight: 1.02 }}>
          <span>The conversation</span><span>is yours.</span>
        </div>
      </div>
      <div style={{ display: "flex", justifyContent: "space-between", fontSize: 22, color: "#667085" }}>
        <span>Permanent public discussions for social video</span><span>TikTok · Instagram</span>
      </div>
    </div>,
    size
  );
}
