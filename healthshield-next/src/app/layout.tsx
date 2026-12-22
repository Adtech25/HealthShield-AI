import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "HealthShield AI — Conversational Health Insurance Advisor",
  description:
    "Next.js + Gemini 2.5 Flash real-time health insurance intake agent with live auto-filling profile, 10-plan comparator, Policy X-Ray, Bill Simulator, Cashless Hospitals & Sec 80D calculator.",
  icons: {
    icon: "/favicon.svg",
    apple: "/favicon.svg"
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
      <body className="antialiased">{children}</body>
    </html>
  );
}
