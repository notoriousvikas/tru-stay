"use client";

import Link from "next/link";
import { SmartLink } from "@/components/ui/smart-link";
import { usePathname, useRouter } from "next/navigation";
import { useState } from "react";
import {
  ArrowUpRight,
  GitCompareArrows,
  LayoutDashboard,
  Menu,
  Sparkles,
  X,
} from "lucide-react";
import { useAppContext } from "@/components/providers/auth-context";
import { UserMenu } from "@/components/layout/user-menu";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export function BrandLogo({
  className,
  inverted = false,
}: {
  className?: string;
  inverted?: boolean;
}) {
  return (
    <Link
      href="/"
      className={cn(
        "inline-flex items-baseline font-display text-[1.45rem] font-extrabold tracking-[-0.045em] leading-none shrink-0 transition-opacity hover:opacity-85",
        inverted ? "text-[#f5f2e9]" : "text-[#102c26]",
        className
      )}
      aria-label="tru-stay home"
    >
      <span>tru</span>
      <span className={inverted ? "text-[#d8f36a]" : "text-[#c88b52]"}>-</span>
      <span>stay</span>
      <span
        className={cn(
          "ml-[1px] inline-block h-1.5 w-1.5 rounded-full",
          inverted ? "bg-[#d8f36a]" : "bg-[#102c26]"
        )}
      />
    </Link>
  );
}

export function Navbar({ variant = "solid" }: { variant?: "solid" | "hero" }) {
  const pathname = usePathname();
  const router = useRouter();
  const { user, logout, compareIds } = useAppContext();
  const [open, setOpen] = useState(false);

  const dashboardHref =
    user?.role === "admin" ? "/admin" : user?.role === "owner" ? "/owner" : "/renter";

  const navItems: Array<{ href: string; label: string; prefetchApiUrl?: string }> = [
    { href: "/search", label: "Explore Homes", prefetchApiUrl: "/api/properties?limit=12" },
    { href: "/#how-it-works", label: "How It Works" },
    {
      href: "/areas",
      label: "Areas",
      prefetchApiUrl: "/api/areas?anchorPlaceId=demo_itpl_whitefield&mode=metro",
    },
    { href: "/compare", label: `Compare${compareIds.length > 0 ? ` (${compareIds.length})` : ""}` },
    { href: "/pricing", label: "Pricing", prefetchApiUrl: "/api/subscriptions" },
  ];

  async function handleLogout() {
    await logout();
    router.push("/");
  }

  if (variant === "hero") {
    return (
      <header className="relative z-30 w-full px-3 pt-3 sm:px-5 sm:pt-4">
        <div className="flex items-center justify-between gap-3">
          {/* Left translucent pill nav */}
          <nav className="hidden lg:flex items-center gap-1.5" aria-label="Primary">
            {navItems.slice(0, 4).map((item) => (
              <SmartLink
                key={item.href}
                href={item.href}
                prefetchApiUrl={item.prefetchApiUrl}
                className="rounded-full border border-white/25 bg-[#102c26]/40 backdrop-blur-md px-3.5 py-2 text-xs font-medium text-white/95 hover:bg-[#102c26]/75 hover:border-white/40 transition-all"
              >
                {item.label}
              </SmartLink>
            ))}
          </nav>

          {/* Signature Center Notched Ivory Brand Badge (inspired by reference) */}
          <div className="mx-auto lg:mx-0 flex items-center justify-center rounded-full bg-[#f5f2e9] px-5 py-2 shadow-lg border border-white/60">
            <BrandLogo />
          </div>

          {/* Right actions */}
          <div className="hidden lg:flex items-center gap-2">
            <Link
              href="/pricing"
              className="rounded-full border border-white/25 bg-[#102c26]/40 backdrop-blur-md px-3.5 py-2 text-xs font-medium text-white/95 hover:bg-[#102c26]/75 transition-all"
            >
              Pricing
            </Link>
            {user ? (
              <UserMenu variant="hero" />
            ) : (
              <>
                <Link
                  href="/login"
                  className="rounded-full border border-white/25 bg-[#102c26]/40 backdrop-blur-md px-4 py-2 text-xs font-semibold text-white hover:bg-[#102c26]/75 transition-all"
                >
                  Login
                </Link>
                <Link
                  href="/register"
                  className="inline-flex items-center gap-2 rounded-full bg-[#102c26] border border-white/15 pl-4 pr-1.5 py-1.5 text-xs font-semibold text-white hover:bg-[#1a4037] transition-all shadow-lg"
                >
                  Get Started
                  <span className="flex h-6 w-6 items-center justify-center rounded-full bg-[#d8f36a] text-[#102c26]">
                    <ArrowUpRight className="h-3.5 w-3.5" />
                  </span>
                </Link>
              </>
            )}
          </div>

          {/* Mobile menu button */}
          <button
            type="button"
            onClick={() => setOpen((v) => !v)}
            className="lg:hidden flex h-10 w-10 items-center justify-center rounded-full border border-white/30 bg-[#102c26]/55 backdrop-blur-md text-white"
            aria-label="Open menu"
          >
            {open ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>

        {open && (
          <div className="lg:hidden mt-3 rounded-2xl border border-white/20 bg-[#102c26]/95 backdrop-blur-xl p-4 space-y-2 shadow-2xl">
            {navItems.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setOpen(false)}
                className="block rounded-xl px-3.5 py-2.5 text-sm font-medium text-white hover:bg-white/10"
              >
                {item.label}
              </Link>
            ))}
            <div className="pt-2 border-t border-white/15 flex flex-col gap-2">
              {user ? (
                <>
                  <div className="px-3 py-2 rounded-xl bg-white/10 text-xs text-white flex items-center justify-between">
                    <span className="font-semibold truncate">{user.name}</span>
                    <span className="rounded-full bg-[#d8f36a] text-[#102c26] px-2 py-0.5 text-[10px] font-bold uppercase">
                      {user.hasActiveSubscription ? (user.subscription?.plan || "plus").replace("_", " ") : user.role}
                    </span>
                  </div>
                  <Button asChild variant="lime" size="sm" className="w-full">
                    <Link href={dashboardHref} onClick={() => setOpen(false)}>
                      <LayoutDashboard className="h-4 w-4" />
                      <span className="capitalize">{user.role} Dashboard</span>
                    </Link>
                  </Button>
                  <Button variant="glass" size="sm" onClick={handleLogout} className="w-full">
                    Sign out
                  </Button>
                </>
              ) : (
                <div className="grid grid-cols-2 gap-2">
                  <Button asChild variant="glass" size="sm">
                    <Link href="/login" onClick={() => setOpen(false)}>Login</Link>
                  </Button>
                  <Button asChild variant="lime" size="sm">
                    <Link href="/register" onClick={() => setOpen(false)}>Get Started</Link>
                  </Button>
                </div>
              )}
            </div>
          </div>
        )}
      </header>
    );
  }

  return (
    <header className="sticky top-0 z-40 border-b border-[#e3dccb] bg-[#f5f2e9]/92 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 gap-4">
        <BrandLogo />

        <nav className="hidden md:flex items-center gap-1" aria-label="Main navigation">
          {navItems.map((item) => {
            const active =
              item.href !== "/#how-it-works" &&
              (pathname === item.href || (item.href !== "/" && pathname.startsWith(item.href)));
            return (
              <SmartLink
                key={item.href}
                href={item.href}
                prefetchApiUrl={item.prefetchApiUrl}
                className={cn(
                  "rounded-full px-3.5 py-1.5 text-sm font-medium transition-colors",
                  active
                    ? "bg-[#102c26] text-[#f5f2e9]"
                    : "text-[#3a443e] hover:bg-[#ebe6d8] hover:text-[#102c26]"
                )}
              >
                {item.label}
              </SmartLink>
            );
          })}
          <Link
            href="/renter/ai"
            className={cn(
              "inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-sm font-medium transition-colors",
              pathname.startsWith("/renter/ai")
                ? "bg-[#d8f36a] text-[#102c26]"
                : "text-[#102c26] hover:bg-[#d8f36a]/50"
            )}
          >
            <Sparkles className="h-3.5 w-3.5" />
            AI Assistant
          </Link>
        </nav>

        <div className="hidden md:flex items-center gap-2">
          {compareIds.length >= 2 && (
            <Button asChild size="sm" variant="secondary">
              <Link href={`/compare?ids=${compareIds.join(",")}`}>
                <GitCompareArrows className="h-3.5 w-3.5" />
                {compareIds.length}
              </Link>
            </Button>
          )}
          {user ? (
            <UserMenu variant="solid" />
          ) : (
            <>
              <Button asChild size="sm" variant="ghost">
                <Link href="/login">Login</Link>
              </Button>
              <Button asChild size="sm" variant="lime">
                <Link href="/register">
                  Get Started
                  <ArrowUpRight className="h-3.5 w-3.5" />
                </Link>
              </Button>
            </>
          )}
        </div>

        <button
          type="button"
          className="md:hidden inline-flex h-9 w-9 items-center justify-center rounded-full border border-[#d5cdba] bg-white text-[#102c26]"
          onClick={() => setOpen((v) => !v)}
          aria-label="Toggle navigation menu"
        >
          {open ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
      </div>

      {open && (
        <div className="md:hidden border-t border-[#e3dccb] bg-white px-4 py-3 space-y-2">
          {navItems.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              onClick={() => setOpen(false)}
              className="block rounded-xl px-3 py-2 text-sm font-medium text-[#102c26] hover:bg-[#f5f2e9]"
            >
              {item.label}
            </Link>
          ))}
          <Link
            href="/renter/ai"
            onClick={() => setOpen(false)}
            className="flex items-center gap-2 rounded-xl px-3 py-2 text-sm font-semibold text-[#102c26] bg-[#d8f36a]/50"
          >
            <Sparkles className="h-4 w-4" /> TrueStay AI Assistant
          </Link>
          <div className="pt-2 border-t border-[#e3dccb] space-y-2">
            {user ? (
              <>
                <div className="px-3 py-2 rounded-xl bg-[#f5f2e9] text-xs text-[#102c26] flex items-center justify-between">
                  <span className="font-bold truncate">{user.name}</span>
                  <span className="rounded-full bg-[#102c26] text-[#d8f36a] px-2 py-0.5 text-[10px] font-bold uppercase">
                    {user.hasActiveSubscription ? (user.subscription?.plan || "plus").replace("_", " ") : user.role}
                  </span>
                </div>
                <div className="flex gap-2">
                  <Button asChild size="sm" className="flex-1">
                    <Link href={dashboardHref} onClick={() => setOpen(false)}>Dashboard</Link>
                  </Button>
                  <Button size="sm" variant="outline" onClick={handleLogout}>Sign out</Button>
                </div>
              </>
            ) : (
              <div className="flex gap-2">
                <Button asChild size="sm" variant="outline" className="flex-1">
                  <Link href="/login" onClick={() => setOpen(false)}>Login</Link>
                </Button>
                <Button asChild size="sm" variant="lime" className="flex-1">
                  <Link href="/register" onClick={() => setOpen(false)}>Get Started</Link>
                </Button>
              </div>
            )}
          </div>
        </div>
      )}
    </header>
  );
}
