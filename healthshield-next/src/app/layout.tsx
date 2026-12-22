import type { Metadata, Viewport } from "next";
import { AnalyticsScripts } from "@/components/AnalyticsScripts";
import "./globals.css";

const SITE_URL = "https://health-shield-ai-theta.vercel.app";

export const viewport: Viewport = {
  themeColor: "#0D6B57",
  width: "device-width",
  initialScale: 1
};

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: "HealthShield AI — Dedicated Health Insurance Advisor",
  description:
    "Compare 10 top Indian health insurance plans, scan existing policy PDFs with Gemini AI, simulate hospital bills, optimize senior parents cover, locate PIN-code cashless hospitals & save Sec 80D tax.",
  manifest: "/manifest.json",
  icons: {
    icon: [
      { url: "/favicon.svg", type: "image/svg+xml" },
      { url: "/icon-192.png", sizes: "192x192", type: "image/png" },
      { url: "/icon-512.png", sizes: "512x512", type: "image/png" }
    ],
    apple: [{ url: "/apple-touch-icon.png", sizes: "180x180", type: "image/png" }]
  },
  openGraph: {
    type: "website",
    url: SITE_URL,
    siteName: "HealthShield AI",
    title: "HealthShield AI — Compare 10 Health Plans & Spot Hidden Claim Traps",
    description:
      "AI Policy PDF X-Ray, Hospital Bill Payout Simulator, Parents Split Optimizer, PIN Cashless Hospital Finder, Voice Auto-Fill & Sec 80D Calculator.",
    images: [
      {
        url: "/og",
        width: 1200,
        height: 630,
        alt: "HealthShield AI — Dedicated Indian Health Insurance Advisor"
      }
    ]
  },
  twitter: {
    card: "summary_large_image",
    title: "HealthShield AI — Smart Indian Health Insurance Advisor",
    description:
      "Compare 10 top insurers, audit policy PDFs with Gemini 2.5 Flash, simulate ₹12L hospital bills & save up to ₹1L under Sec 80D.",
    images: ["/og"]
  }
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          href="https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@400;500;600;700;800&family=IBM+Plex+Mono:wght@400;500;600&display=swap"
          rel="stylesheet"
        />
      </head>
      <body className="antialiased">
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: JSON.stringify({
              "@context": "https://schema.org",
              "@type": "WebApplication",
              name: "HealthShield AI",
              url: SITE_URL,
              applicationCategory: "FinanceApplication",
              operatingSystem: "Any",
              inLanguage: ["en-IN", "hi-IN"],
              offers: { "@type": "Offer", price: "0", priceCurrency: "INR" },
              description:
                "Compare 10 top Indian health insurance plans with FY 2024-25 IRDAI ratios, AI PDF Policy X-Ray, Hospital Bill Payout Simulator, Super Top-Up Combo Calculator, PIN Cashless Finder & Sec 80D calculator."
            })
          }}
        />
        {children}
        <AnalyticsScripts />
      </body>
    </html>
  );
}
