import type { Metadata, Viewport } from "next";
import { Suspense } from "react";
import { Toaster } from "sonner";
import { MotionConfig } from "framer-motion";
import { AppProvider } from "@/components/providers/auth-context";
import { TopLoader } from "@/components/layout/top-loader";
import "./globals.css";

const appUrl = (process.env.NEXT_PUBLIC_APP_URL || "https://truestay.vercel.app").replace(/\/$/, "");

export const viewport: Viewport = {
  themeColor: "#102c26",
  width: "device-width",
  initialScale: 1,
};

export const metadata: Metadata = {
  metadataBase: new URL(appUrl),
  title: {
    default: "tru-stay. — Find your home. Know your real cost.",
    template: "%s | tru-stay Bengaluru",
  },
  description:
    "AI-powered rental discovery for Bengaluru. Compare homes by True Monthly Cost — rent, commute cost, maintenance, and daily travel time.",
  openGraph: {
    type: "website",
    locale: "en_IN",
    url: appUrl,
    siteName: "tru-stay",
    title: "tru-stay. — Find your home. Know your real cost.",
    description:
      "Compare Bengaluru rentals by real monthly outgo: rent, commute fare, maintenance, and travel hours — powered by tru-stay AI.",
    images: [{ url: "/images/hero/cta-architecture-night.jpg", width: 1200, height: 630, alt: "tru-stay Bengaluru" }],
  },
  twitter: {
    card: "summary_large_image",
    title: "tru-stay. — Find your home. Know your real cost.",
    description: "Discover Bengaluru rental homes based on rent, commute cost, and daily travel time.",
  },
  robots: {
    index: true,
    follow: true,
  },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className="min-h-screen flex flex-col bg-[#f5f2e9] text-[#202824]">
        <MotionConfig reducedMotion="user">
          <AppProvider>
            <Suspense fallback={null}>
              <TopLoader />
            </Suspense>
            {children}
            <Toaster position="bottom-right" richColors closeButton />
          </AppProvider>
        </MotionConfig>
      </body>
    </html>
  );
}
