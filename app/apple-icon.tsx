import { ImageResponse } from "next/og";

export const size = { width: 180, height: 180 };
export const contentType = "image/png";

export default function AppleIcon() {
  return new ImageResponse(
    <div style={{ width: "100%", height: "100%", display: "flex", alignItems: "center", justifyContent: "center", background: "#ffffff" }}>
      <svg viewBox="0 0 48 48" width="138" height="138">
        <path fill="#2563eb" d="M18 3h21a7 7 0 0 1 7 7v12a7 7 0 0 1-7 7h-2v7l-9-7H18a7 7 0 0 1-7-7V10a7 7 0 0 1 7-7Z" />
        <path fill="#ffffff" d="M22 10h3v3h-3zm7 0h3v3h-3zm7 0h3v3h-3z" />
        <path fill="#111827" stroke="#ffffff" strokeWidth="2" strokeLinejoin="round" d="M9 15h21a8 8 0 0 1 8 8v10a8 8 0 0 1-8 8H20l-10 7v-7H9a8 8 0 0 1-8-8V23a8 8 0 0 1 8-8Z" />
        <path fill="#ffffff" d="M11 26h4v4h-4zm8 0h4v4h-4zm8 0h4v4h-4z" />
      </svg>
    </div>,
    size
  );
}
