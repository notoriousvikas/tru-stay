"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { motion } from "framer-motion";
import {
  Activity,
  ArrowUpRight,
  BarChart3,
  Bookmark,
  Building2,
  ChevronRight,
  ClipboardCheck,
  Crown,
  Home,
  LayoutDashboard,
  LifeBuoy,
  LogOut,
  Megaphone,
  MessageSquare,
  PlusCircle,
  Receipt,
  Search,
  Settings,
  Sparkles,
  Users,
  Wallet,
} from "lucide-react";
import { BrandLogo } from "@/components/layout/navbar";
import { useAppContext } from "@/components/providers/auth-context";
import { cn } from "@/lib/utils";
import type { UserRole } from "@/lib/constants";

const ICONS = {
  dashboard: LayoutDashboard,
  saved: Bookmark,
  searches: Search,
  prefs: Settings,
  ai: Sparkles,
  listings: Building2,
  add: PlusCircle,
  review: ClipboardCheck,
  users: Users,
  benchmark: BarChart3,
  logs: Activity,
  home: Home,
  messages: MessageSquare,
  subscription: Crown,
  payments: Wallet,
  receipt: Receipt,
  help: LifeBuoy,
  ads: Megaphone,
};

export interface NavItem {
  href: string;
  label: string;
  icon: keyof typeof ICONS;
  section?: string;
}

export function DashboardShell({
  role,
  navItems,
  children,
}: {
  role: UserRole;
  navItems: NavItem[];
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const { user, logout } = useAppContext();

  async function handleLogout() {
    await logout();
    router.push("/");
  }

  // Group nav items cleanly by optional section while preserving order
  const sections: Array<{ title: string | null; items: NavItem[] }> = [];
  for (const item of navItems) {
    const key = item.section ?? null;
    const existing = sections.find((s) => s.title === key);
    if (existing) existing.items.push(item);
    else sections.push({ title: key, items: [item] });
  }

  const initials =
    user?.name
      ?.trim()
      .split(/\s+/)
      .slice(0, 2)
      .map((p) => p[0]?.toUpperCase() || "")
      .join("") || role[0]!.toUpperCase();

  const hasSub = Boolean(user?.hasActiveSubscription);
  const planLabel =
    role === "admin"
      ? "ADMIN"
      : hasSub
        ? (user?.subscription?.plan || "plus").replace("_", " ").toUpperCase()
        : "FREE";

  const roleAccent =
    role === "admin"
      ? "bg-[#d8f36a] text-[#102c26]"
      : role === "owner"
        ? "bg-[#c88b52] text-white"
        : "bg-white/15 text-[#d8f36a]";

  const isActive = (item: NavItem) =>
    pathname === item.href || (item.href !== `/${role}` && pathname.startsWith(item.href));

  return (
    <div className="min-h-screen w-full bg-[#f5f2e9]">
      {/* Premium Deep Forest Sidebar — fixed edge-to-edge full height */}
      <aside className="hidden md:flex md:fixed md:inset-y-0 md:left-0 md:z-30 w-64 lg:w-[272px] flex-col bg-gradient-to-b from-[#0d241f] via-[#102c26] to-[#081915] text-[#f5f2e9] border-r border-white/10 overflow-hidden shadow-[8px_0_32px_rgba(8,25,21,0.18)]">
        {/* Ambient top glow */}
        <div className="pointer-events-none absolute -top-20 -left-16 h-48 w-48 rounded-full bg-[#d8f36a]/12 blur-3xl" />

        {/* Brand Header */}
        <div className="relative z-10 h-14 shrink-0 flex items-center justify-between px-5 border-b border-white/[0.08]">
          <div className="flex flex-col leading-none">
            <BrandLogo inverted className="text-[1.35rem]" />
            <span className="mt-1 text-[9px] font-bold uppercase tracking-[0.2em] text-[#8fa599]">
              Bengaluru Console
            </span>
          </div>
          <span className="inline-flex items-center gap-1.5 rounded-full border border-white/12 bg-white/[0.06] px-2.5 py-1 text-[9px] font-bold uppercase tracking-wider text-[#d8f36a]">
            <span className="h-1.5 w-1.5 rounded-full bg-[#d8f36a] animate-pulse" />
            {role}
          </span>
        </div>

        {/* User Profile Card */}
        {user && (
          <div className="relative z-10 shrink-0 px-3 pt-2.5 pb-1.5">
            <div className="rounded-2xl border border-white/10 bg-white/[0.06] backdrop-blur-sm p-2.5 flex items-center gap-2.5 shadow-inner">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-[#d8f36a] to-[#a9cf3a] text-[#102c26] font-display text-sm font-extrabold shadow-sm">
                {initials}
              </div>
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-1.5">
                  <span className="text-[13px] font-bold text-white truncate">{user.name}</span>
                </div>
                <div className="text-[11px] text-[#9cb0a5] truncate">{user.email}</div>
                <div className="mt-1 flex items-center gap-1.5">
                  <span className={cn("rounded-full px-2 py-0.5 text-[9px] font-extrabold tracking-wider", roleAccent)}>
                    {planLabel}
                  </span>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Grouped Navigation with Gliding Active Pill */}
        <nav className="relative z-10 flex-1 overflow-y-auto no-scrollbar px-3 py-1.5 space-y-2.5">
          {sections.map((section, sIdx) => (
            <div key={section.title ?? `group-${sIdx}`} className="space-y-0.5">
              {section.title && (
                <div className="px-3 pb-0.5 text-[10px] font-bold uppercase tracking-[0.16em] text-[#7c9487]">
                  {section.title}
                </div>
              )}
              {section.items.map((item) => {
                const Icon = ICONS[item.icon];
                const active = isActive(item);
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    className={cn(
                      "group relative flex items-center gap-2.5 rounded-xl px-2.5 py-2 text-[13px] font-semibold transition-colors",
                      active ? "text-[#102c26]" : "text-[#cdd9d2] hover:text-white"
                    )}
                  >
                    {active && (
                      <motion.span
                        layoutId={`sidebar-active-pill-${role}`}
                        transition={{ type: "spring", stiffness: 420, damping: 32 }}
                        className="absolute inset-0 rounded-xl bg-gradient-to-r from-[#d8f36a] to-[#cde95a] shadow-[0_6px_18px_rgba(216,243,106,0.22)]"
                      />
                    )}
                    {!active && (
                      <span className="absolute inset-0 rounded-xl bg-white/0 transition-colors group-hover:bg-white/[0.07]" />
                    )}
                    <span
                      className={cn(
                        "relative z-10 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg transition-colors",
                        active
                          ? "bg-[#102c26]/12 text-[#102c26]"
                          : "bg-white/[0.06] text-[#9fb5a9] group-hover:bg-white/12 group-hover:text-[#d8f36a]"
                      )}
                    >
                      <Icon className="h-3.5 w-3.5" />
                    </span>
                    <span className="relative z-10 flex-1 truncate">{item.label}</span>
                    {active && <ChevronRight className="relative z-10 h-3.5 w-3.5 opacity-70 shrink-0" />}
                  </Link>
                );
              })}
            </div>
          ))}

          {/* Compact Upgrade / Boost CTA inside scroll area */}
          {role !== "admin" && !hasSub && (
            <Link
              href="/pricing"
              className="group block rounded-2xl border border-[#d8f36a]/30 bg-gradient-to-br from-[#d8f36a]/14 to-[#c88b52]/10 p-3.5 hover:border-[#d8f36a]/60 transition-all"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 text-[11px] font-extrabold text-[#d8f36a]">
                  <Crown className="h-3.5 w-3.5" />
                  {role === "owner" ? "Owner Connect" : "Unlock Direct Chat"}
                </span>
                <ArrowUpRight className="h-3.5 w-3.5 text-[#d8f36a] transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
              </div>
              <p className="mt-1 text-[10px] leading-snug text-[#c7d3cc]">
                {role === "owner"
                  ? "Message verified renters directly and boost listings."
                  : "Chat directly with verified landlords before leasing."}
              </p>
            </Link>
          )}
        </nav>

        {/* Bottom Utility Dock */}
        <div className="relative z-10 shrink-0 px-3 py-2.5 border-t border-white/[0.08] space-y-1 bg-[#091b17]/80 backdrop-blur-sm">
          <Link
            href="/search"
            className="group flex items-center justify-between rounded-xl border border-white/10 bg-white/[0.06] px-3 py-2 text-xs font-semibold text-[#eef3f0] hover:bg-white/[0.12] hover:border-white/20 transition-all"
          >
            <span className="flex items-center gap-2.5 truncate">
              <Home className="h-3.5 w-3.5 text-[#d8f36a] shrink-0" />
              <span className="truncate">Explore Marketplace</span>
            </span>
            <ArrowUpRight className="h-3.5 w-3.5 text-[#9cb0a5] group-hover:text-white shrink-0" />
          </Link>
          {user && (
            <button
              type="button"
              onClick={handleLogout}
              className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-xs font-semibold text-[#9cb0a5] hover:text-[#fef3f2] hover:bg-[#b42318]/20 transition-colors cursor-pointer"
            >
              <LogOut className="h-3.5 w-3.5 shrink-0" />
              <span className="truncate">Sign out</span>
            </button>
          )}
        </div>
      </aside>

      {/* Main workspace */}
      <div className="flex flex-col min-h-screen min-w-0 overflow-x-hidden md:pl-64 lg:pl-[272px]">
        {/* Mobile Header */}
        <header className="md:hidden sticky top-0 z-30 flex items-center justify-between h-14 px-4 bg-[#102c26]/95 backdrop-blur-md text-white border-b border-white/10 shadow-sm">
          <BrandLogo inverted className="text-[1.25rem]" />
          <div className="flex items-center gap-2">
            <span className={cn("rounded-full px-2 py-0.5 text-[10px] font-extrabold uppercase tracking-wider", roleAccent)}>
              {role}
            </span>
            <Link
              href="/search"
              className="rounded-full bg-white/10 px-2.5 py-1 text-[11px] font-semibold text-[#d8f36a] hover:bg-white/20"
            >
              Explore
            </Link>
            {user && (
              <button
                type="button"
                onClick={handleLogout}
                aria-label="Sign out"
                className="flex h-8 w-8 items-center justify-center rounded-full bg-white/10 text-white hover:bg-white/20 cursor-pointer"
              >
                <LogOut className="h-3.5 w-3.5" />
              </button>
            )}
          </div>
        </header>

        {/* Mobile Pill Tab Bar */}
        <div className="md:hidden flex gap-1.5 overflow-x-auto no-scrollbar px-3 py-2.5 border-b border-[#dfd8c7] bg-white/95 backdrop-blur-xs sticky top-14 z-20">
          {navItems.map((item) => {
            const Icon = ICONS[item.icon];
            const active = isActive(item);
            return (
              <Link
                key={item.href}
                href={item.href}
                className={cn(
                  "inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-3 py-1.5 text-xs font-bold transition-all shrink-0",
                  active
                    ? "bg-[#102c26] text-[#d8f36a] shadow-xs"
                    : "bg-[#f5f2e9] text-[#3a443e] hover:bg-[#ebe6d8]"
                )}
              >
                <Icon className="h-3 w-3 shrink-0" />
                {item.label}
              </Link>
            );
          })}
        </div>

        <main className="flex-1 w-full min-w-0 max-w-6xl mx-auto p-4 sm:p-6 lg:p-8">{children}</main>
      </div>
    </div>
  );
}
