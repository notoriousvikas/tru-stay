"use client";

import Link from "next/link";
import { ArrowUpRight, LayoutDashboard, Megaphone, Sparkles, Wallet } from "lucide-react";
import { useAppContext } from "@/components/providers/auth-context";

export function ClosingCtaContent() {
  const { user, loadingUser } = useAppContext();

  if (loadingUser || !user) {
    return (
      <div className="relative z-10 px-6 py-16 max-w-2xl space-y-6">
        <h2
          className="font-display font-extrabold text-white tracking-tight leading-[1.05]"
          style={{ fontSize: "clamp(2.1rem, 4.8vw, 3.8rem)" }}
        >
          Your next home, with no <span className="text-[#d8f36a]">hidden costs.</span>
        </h2>
        <p className="text-sm sm:text-base text-[#dce5df] max-w-lg mx-auto">
          Start comparing verified Bengaluru homes by real monthly spending and daily commute hours.
        </p>
        <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
          <Link
            href="/search"
            className="inline-flex items-center gap-2 rounded-full bg-[#d8f36a] px-7 py-3.5 text-sm font-bold text-[#102c26] hover:bg-[#cbe952] transition-colors"
          >
            Explore Homes
            <ArrowUpRight className="h-4 w-4" />
          </Link>
          <Link
            href="/register"
            className="inline-flex items-center gap-2 rounded-full border border-white/30 bg-white/10 backdrop-blur-md px-7 py-3.5 text-sm font-semibold text-white hover:bg-white/20 transition-colors"
          >
            Create Free Account
          </Link>
        </div>
      </div>
    );
  }

  const firstName = user.name.trim().split(/\s+/)[0] || "there";

  if (user.role === "owner") {
    return (
      <div className="relative z-10 px-6 py-16 max-w-2xl space-y-6">
        <h2
          className="font-display font-extrabold text-white tracking-tight leading-[1.05]"
          style={{ fontSize: "clamp(2.1rem, 4.8vw, 3.8rem)" }}
        >
          Fill your home faster, <span className="text-[#d8f36a]">{firstName}.</span>
        </h2>
        <p className="text-sm sm:text-base text-[#dce5df] max-w-lg mx-auto">
          Top up your Owner Wallet and pin your approved listings at the top of search results with Sponsored Ads.
        </p>
        <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
          <Link
            href="/owner/ads"
            className="inline-flex items-center gap-2 rounded-full bg-[#d8f36a] px-7 py-3.5 text-sm font-bold text-[#102c26] hover:bg-[#cbe952] transition-colors"
          >
            <Megaphone className="h-4 w-4" />
            Launch Sponsored Ad
          </Link>
          <Link
            href="/owner/wallet"
            className="inline-flex items-center gap-2 rounded-full border border-white/30 bg-white/10 backdrop-blur-md px-7 py-3.5 text-sm font-semibold text-white hover:bg-white/20 transition-colors"
          >
            <Wallet className="h-4 w-4 text-[#d8f36a]" />
            Open Owner Wallet
          </Link>
        </div>
      </div>
    );
  }

  if (user.role === "admin") {
    return (
      <div className="relative z-10 px-6 py-16 max-w-2xl space-y-6">
        <h2
          className="font-display font-extrabold text-white tracking-tight leading-[1.05]"
          style={{ fontSize: "clamp(2.1rem, 4.8vw, 3.8rem)" }}
        >
          Back to your <span className="text-[#d8f36a]">console.</span>
        </h2>
        <p className="text-sm sm:text-base text-[#dce5df] max-w-lg mx-auto">
          Manage approvals, review Help Desk tickets, moderate Sponsored Ads, and inspect rent payment logs.
        </p>
        <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
          <Link
            href="/admin"
            className="inline-flex items-center gap-2 rounded-full bg-[#d8f36a] px-7 py-3.5 text-sm font-bold text-[#102c26] hover:bg-[#cbe952] transition-colors"
          >
            <LayoutDashboard className="h-4 w-4" />
            Open Admin Console
          </Link>
          <Link
            href="/admin/help"
            className="inline-flex items-center gap-2 rounded-full border border-white/30 bg-white/10 backdrop-blur-md px-7 py-3.5 text-sm font-semibold text-white hover:bg-white/20 transition-colors"
          >
            Support Queue
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="relative z-10 px-6 py-16 max-w-2xl space-y-6">
      <h2
        className="font-display font-extrabold text-white tracking-tight leading-[1.05]"
        style={{ fontSize: "clamp(2.1rem, 4.8vw, 3.8rem)" }}
      >
        Ready to move in, <span className="text-[#d8f36a]">{firstName}?</span>
      </h2>
      <p className="text-sm sm:text-base text-[#dce5df] max-w-lg mx-auto">
        Open your Renter Hub to compare saved homes, pay monthly rent, or get personalized guidance from tru-stay AI.
      </p>
      <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
        <Link
          href="/renter"
          className="inline-flex items-center gap-2 rounded-full bg-[#d8f36a] px-7 py-3.5 text-sm font-bold text-[#102c26] hover:bg-[#cbe952] transition-colors"
        >
          <LayoutDashboard className="h-4 w-4" />
          Open Renter Hub
        </Link>
        <Link
          href="/renter/ai"
          className="inline-flex items-center gap-2 rounded-full border border-white/30 bg-white/10 backdrop-blur-md px-7 py-3.5 text-sm font-semibold text-white hover:bg-white/20 transition-colors"
        >
          <Sparkles className="h-4 w-4 text-[#d8f36a]" />
          Ask tru-stay AI
        </Link>
      </div>
    </div>
  );
}
