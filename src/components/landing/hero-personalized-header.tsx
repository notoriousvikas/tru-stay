"use client";

import Link from "next/link";
import {
  ArrowUpRight,
  Bookmark,
  ClipboardCheck,
  Headphones,
  LayoutDashboard,
  Megaphone,
  MessageSquare,
  PlusCircle,
  Receipt,
  Wallet,
} from "lucide-react";
import { useAppContext } from "@/components/providers/auth-context";
import { HeroAuthBadge } from "@/components/landing/hero-auth-badge";

export function HeroPersonalizedHeader() {
  const { user, loadingUser } = useAppContext();

  if (loadingUser || !user) {
    return (
      <>
        <HeroAuthBadge />
        <h1
          className="mt-4 sm:mt-5 font-display font-extrabold tracking-[-0.035em] text-white leading-[0.98]"
          style={{ fontSize: "clamp(2.25rem, 6.8vw, 6rem)" }}
        >
          Find a home.
          <br />
          Know the real <span className="text-[#d8f36a]">cost.</span>
        </h1>
        <p className="mt-5 max-w-xl text-sm sm:text-lg text-[#e7efe9] leading-relaxed font-medium">
          Discover rental homes based on rent, commute time and your actual monthly expenses.
        </p>
      </>
    );
  }

  const firstName = user.name.trim().split(/\s+/)[0] || "there";

  const copy =
    user.role === "owner"
      ? {
          line1: `Welcome back, ${firstName}.`,
          line2Before: "Grow your rental ",
          accent: "income.",
          sub: "Manage listings, collect rent into your Owner Wallet, and pin Sponsored Ads right on top.",
          actions: [
            { href: "/owner", label: "Owner Hub", icon: LayoutDashboard, primary: true },
            { href: "/owner/listings/new", label: "Add Listing", icon: PlusCircle },
            { href: "/owner/wallet", label: "Owner Wallet", icon: Wallet },
            { href: "/owner/ads", label: "Sponsored Ads", icon: Megaphone },
            { href: "/owner/payments", label: "Rent Collection", icon: Receipt },
            { href: "/owner/help", label: "Help Desk", icon: Headphones },
          ],
        }
      : user.role === "admin"
        ? {
            line1: `Command center, ${firstName}.`,
            line2Before: "Moderate True",
            accent: "Stay.",
            sub: "Review pending listings, oversee Sponsored Ads, resolve Help Desk tickets, and audit rent ledgers.",
            actions: [
              { href: "/admin", label: "Admin Console", icon: LayoutDashboard, primary: true },
              { href: "/admin/listings", label: "Review Queue", icon: ClipboardCheck },
              { href: "/admin/ads", label: "Sponsored Ads", icon: Megaphone },
              { href: "/admin/payments", label: "Rent Ledger", icon: Receipt },
              { href: "/admin/help", label: "Help Desk", icon: Headphones },
            ],
          }
        : {
            line1: `Welcome back, ${firstName}.`,
            line2Before: "Pick your next ",
            accent: "home.",
            sub: "Continue your Bengaluru search, pay rent with HRA receipts, chat with owners, or ask tru-stay AI.",
            actions: [
              { href: "/renter", label: "Renter Hub", icon: LayoutDashboard, primary: true },
              { href: "/renter/saved", label: "Saved Homes", icon: Bookmark },
              { href: "/renter/payments", label: "Pay Rent", icon: Wallet },
              { href: "/renter/messages", label: "Messages", icon: MessageSquare },
              { href: "/renter/help", label: "Help Desk", icon: Headphones },
            ],
          };

  return (
    <>
      <HeroAuthBadge />
      <h1
        className="mt-4 sm:mt-5 font-display font-extrabold tracking-[-0.035em] text-white leading-[1.0]"
        style={{ fontSize: "clamp(2.1rem, 5.8vw, 4.9rem)" }}
      >
        {copy.line1}
        <br />
        {copy.line2Before}
        <span className="text-[#d8f36a]">{copy.accent}</span>
      </h1>
      <p className="mt-4 max-w-xl text-sm sm:text-lg text-[#e7efe9] leading-relaxed font-medium">
        {copy.sub}
      </p>

      {/* Personalized Role Quick-Action Dock */}
      <div className="mt-5 flex flex-wrap items-center justify-center gap-2 max-w-3xl">
        {copy.actions.map((action) => {
          const Icon = action.icon;
          return (
            <Link
              key={action.href}
              href={action.href}
              className={
                action.primary
                  ? "inline-flex items-center gap-1.5 rounded-full bg-[#d8f36a] px-4 py-2 text-xs font-extrabold text-[#102c26] shadow-lg hover:bg-[#cbe952] transition-all"
                  : "inline-flex items-center gap-1.5 rounded-full border border-white/25 bg-[#102c26]/55 backdrop-blur-md px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#102c26]/85 hover:border-[#d8f36a]/60 transition-all"
              }
            >
              <Icon className="h-3.5 w-3.5" />
              {action.label}
              {action.primary && <ArrowUpRight className="h-3.5 w-3.5" />}
            </Link>
          );
        })}
      </div>
    </>
  );
}
