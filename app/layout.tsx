import type { Metadata, Viewport } from "next";
import { Nunito } from "next/font/google";
import type { ReactNode } from "react";
import { getServerEnvironment } from "@/lib/config/server";
import "./globals.css";

const environment = getServerEnvironment();
const productName = environment.PRODUCT_NAME;
const appUrl = environment.APP_URL;
const description = "Open a permanent public discussion for any TikTok video, Instagram post, or Reel.";

const nunito = Nunito({
  subsets: ["latin"],
  display: "swap",
  variable: "--font-nunito"
});

export const metadata: Metadata = {
  metadataBase: new URL(appUrl),
  title: {
    default: `${productName} — the conversation can continue`,
    template: `%s — ${productName}`
  },
  description,
  applicationName: productName,
  keywords: ["TikTok comments", "Instagram comments", "TikTok discussion", "Instagram discussion", "social video discussion"],
  alternates: { canonical: "/" },
  openGraph: {
    type: "website",
    locale: "en_US",
    url: "/",
    siteName: productName,
    title: `${productName} — the conversation can continue`,
    description
  },
  twitter: { card: "summary_large_image", title: productName, description },
  robots: {
    index: true,
    follow: true,
    googleBot: { index: true, follow: true, "max-image-preview": "large", "max-snippet": -1, "max-video-preview": -1 }
  },
  category: "technology"
};

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#ffffff" },
    { media: "(prefers-color-scheme: dark)", color: "#0b0e14" }
  ],
  colorScheme: "light dark"
};

export default function RootLayout({ children }: Readonly<{ children: ReactNode }>) {
  return (
    <html lang="en" className={nunito.variable} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: `(function(){try{var t=localStorage.getItem('independent-comments-theme');if(t!=='light'&&t!=='dark')t=matchMedia('(prefers-color-scheme: dark)').matches?'dark':'light';document.documentElement.dataset.theme=t;document.documentElement.style.colorScheme=t}catch(e){}})()` }} />
      </head>
      <body>
        <a className="skip-link" href="#main-content">Skip to content</a>
        {children}
      </body>
    </html>
  );
}
