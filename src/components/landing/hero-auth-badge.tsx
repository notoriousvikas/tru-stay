"use client";

import Link from "next/link";
import { ArrowUpRight, CheckCircle2, Lock } from "lucide-react";
import { useAppContext } from "@/components/providers/auth-context";

export function HeroAuthBadge() {
  const { user, loadingUser } = useAppContext();

  if (loadingUser || !user) {
    return (
      <span className="inline-flex items-center gap-2 rounded-full border border-white/25 bg-[#102c26]/50 backdrop-blur-md px-4 py-1.5 text-[11px] font-semibold uppercase tracking-[0.14em] text-[#f5f2e9]">
        <span className="h-2 w-2 rounded-full bg-[#d8f36a]" />
        Bengaluru True Cost Home Finder
      </span>
    );
  }

  const firstName = user.name.trim().split(/\s+/)[0] || user.name;
  const dashboardHref =
    user.role === "admin" ? "/admin" : user.role === "owner" ? "/owner" : "/renter";
  const hasSub = Boolean(user.hasActiveSubscription);

  return (
    <div className="inline-flex flex-wrap items-center justify-center gap-2 rounded-full border border-[#d8f36a]/45 bg-[#102c26]/75 backdrop-blur-md pl-3.5 pr-1.5 py-1 text-xs text-white shadow-lg">
      <span className="inline-flex items-center gap-1.5 font-semibold">
        <CheckCircle2 className="h-3.5 w-3.5 text-[#d8f36a]" />
        Signed in as <strong className="text-[#d8f36a]">{firstName}</strong>
      </span>
      <span className="text-white/30">·</span>
      <span className="capitalize text-white/85">{user.role}</span>
      {user.role !== "admin" && (
        <>
          <span className="text-white/30">·</span>
          <span className="inline-flex items-center gap-1 font-semibold">
            {hasSub ? (
              <span className="text-[#d8f36a]">
                {(user.subscription?.plan || "plus").replace("_", " ").toUpperCase()} Active
              </span>
            ) : (
              <Link href="/pricing" className="inline-flex items-center gap-1 text-[#f7ebde] underline hover:text-[#d8f36a]">
                <Lock className="h-3 w-3" /> Free (Upgrade)
              </Link>
            )}
          </span>
        </>
      )}
      <Link
        href={dashboardHref}
        className="ml-1 inline-flex items-center gap-1 rounded-full bg-[#d8f36a] px-3 py-1 text-[11px] font-bold text-[#102c26] hover:bg-[#cbe952] transition-colors"
      >
        Dashboard
        <ArrowUpRight className="h-3 w-3" />
      </Link>
    </div>
  );
}
