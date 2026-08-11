import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Independent Comments",
    short_name: "Comments",
    description: "Permanent public discussions for TikTok and Instagram posts.",
    start_url: "/",
    display: "standalone",
    background_color: "#ffffff",
    theme_color: "#2563eb",
    icons: [{ src: "/icon.png", sizes: "512x512", type: "image/png" }]
  };
}
