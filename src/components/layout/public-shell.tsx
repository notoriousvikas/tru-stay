"use client";

import { usePathname } from "next/navigation";
import { Navbar } from "./navbar";
import { Footer } from "./footer";
import { FloatingAIDrawer } from "@/components/ai/floating-ai-drawer";
import { FloatingCompareTray } from "@/components/property/floating-compare-tray";
import { WelcomeTourModal } from "@/components/onboarding/welcome-tour-modal";

export function PublicShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const isHome = pathname === "/";

  return (
    <div className="flex min-h-screen flex-col bg-[#f5f2e9]">
      {!isHome && <Navbar variant="solid" />}
      <main className="flex-1">{children}</main>
      <Footer />
      <FloatingCompareTray />
      <FloatingAIDrawer />
      <WelcomeTourModal />
    </div>
  );
}
