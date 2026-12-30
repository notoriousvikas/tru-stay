"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import * as DropdownMenu from "@radix-ui/react-dropdown-menu";
import {
  Bookmark,
  ChevronDown,
  Crown,
  LayoutDashboard,
  LifeBuoy,
  Lock,
  LogOut,
  Megaphone,
  MessageSquare,
  Sparkles,
  Wallet,
} from "lucide-react";
import { useAppContext } from "@/components/providers/auth-context";
import { Badge } from "@/components/ui/card";
import { cn } from "@/lib/utils";

export function UserMenu({ variant = "solid" }: { variant?: "hero" | "solid" }) {
  const router = useRouter();
  const { user, logout } = useAppContext();
  if (!user) return null;

  const firstName = user.name.trim().split(/\s+/)[0] || "Account";
  const initials = user.name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() || "")
    .join("") || "U";

  const dashboardHref =
    user.role === "admin" ? "/admin" : user.role === "owner" ? "/owner" : "/renter";
  const messagesHref = user.role === "owner" ? "/owner/messages" : "/renter/messages";
  const paymentsHref =
    user.role === "admin" ? "/admin/payments" : user.role === "owner" ? "/owner/payments" : "/renter/payments";
  const helpHref =
    user.role === "admin" ? "/admin/help" : user.role === "owner" ? "/owner/help" : "/renter/help";
  const subHref = user.role === "owner" ? "/owner/subscription" : "/renter/subscription";

  const hasSub = Boolean(user.hasActiveSubscription);
  const planBadgeText =
    user.role === "admin"
      ? "ADMIN"
      : hasSub
        ? (user.subscription?.plan || "plus").replace("_", " ").toUpperCase()
        : "FREE";

  async function handleLogout() {
    await logout();
    router.push("/");
  }

  return (
    <DropdownMenu.Root>
      <DropdownMenu.Trigger asChild>
        <button
          type="button"
          className={cn(
            "inline-flex items-center gap-2 rounded-full pl-1.5 pr-3 py-1 text-xs font-bold transition-all cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#d8f36a]",
            variant === "hero"
              ? "border border-white/30 bg-[#102c26]/70 backdrop-blur-md text-white hover:bg-[#102c26]/90 shadow-lg"
              : "border border-[#d5cdba] bg-white text-[#102c26] hover:border-[#102c26]/50 shadow-xs"
          )}
          aria-label="Open account menu"
        >
          <span className="flex h-7 w-7 items-center justify-center rounded-full bg-[#d8f36a] text-[#102c26] text-[11px] font-extrabold shrink-0">
            {initials}
          </span>
          <span className="max-w-[100px] truncate">{firstName}</span>
          <span
            className={cn(
              "rounded-full px-1.5 py-0.5 text-[9px] font-extrabold tracking-wider",
              hasSub || user.role === "admin"
                ? "bg-[#d8f36a] text-[#102c26]"
                : variant === "hero"
                  ? "bg-white/15 text-white/85"
                  : "bg-[#ebe6d8] text-[#5c665f]"
            )}
          >
            {planBadgeText}
          </span>
          <ChevronDown className="h-3.5 w-3.5 opacity-75 shrink-0" />
        </button>
      </DropdownMenu.Trigger>

      <DropdownMenu.Portal>
        <DropdownMenu.Content
          align="end"
          sideOffset={8}
          className="z-50 w-64 rounded-2xl border border-white/75 bg-white/88 backdrop-blur-md p-2 shadow-[0_20px_50px_rgba(16,44,38,0.16),inset_0_1px_0_rgba(255,255,255,0.9)]"
        >
          {/* User identity header */}
          <div className="px-3 py-2.5 border-b border-[#ebe6d8] space-y-1">
            <div className="flex items-center justify-between gap-2">
              <span className="font-display text-sm font-bold text-[#102c26] truncate">{user.name}</span>
              <Badge variant={hasSub || user.role === "admin" ? "lime" : "muted"} className="text-[10px]">
                {planBadgeText}
              </Badge>
            </div>
            <div className="text-[11px] text-[#5c665f] truncate">{user.email}</div>
            <div className="text-[10px] font-semibold uppercase tracking-wide text-[#5c665f] capitalize">
              {user.role} Account {hasSub ? "· Chat Unlocked" : user.role !== "admin" ? "· Chat Locked" : ""}
            </div>
          </div>

          <div className="py-1.5 space-y-0.5">
            <DropdownMenu.Item asChild>
              <Link
                href={dashboardHref}
                className="flex items-center gap-2.5 rounded-xl px-3 py-2 text-xs font-semibold text-[#102c26] hover:bg-[#f5f2e9] outline-none cursor-pointer"
              >
                <LayoutDashboard className="h-4 w-4 text-[#102c26]" />
                <span className="capitalize">{user.role} Dashboard</span>
              </Link>
            </DropdownMenu.Item>

            {user.role !== "admin" && (
              <DropdownMenu.Item asChild>
                <Link
                  href={messagesHref}
                  className="flex items-center justify-between gap-2 rounded-xl px-3 py-2 text-xs font-semibold text-[#102c26] hover:bg-[#f5f2e9] outline-none cursor-pointer"
                >
                  <span className="flex items-center gap-2.5">
                    <MessageSquare className="h-4 w-4 text-[#102c26]" />
                    Messages
                  </span>
                  {!hasSub && <Lock className="h-3.5 w-3.5 text-[#c88b52]" />}
                </Link>
              </DropdownMenu.Item>
            )}

            {user.role === "renter" && (
              <DropdownMenu.Item asChild>
                <Link
                  href="/renter/saved"
                  className="flex items-center gap-2.5 rounded-xl px-3 py-2 text-xs font-semibold text-[#102c26] hover:bg-[#f5f2e9] outline-none cursor-pointer"
                >
                  <Bookmark className="h-4 w-4 text-[#102c26]" />
                  Saved Homes
                </Link>
              </DropdownMenu.Item>
            )}

            <DropdownMenu.Item asChild>
              <Link
                href={paymentsHref}
                className="flex items-center gap-2.5 rounded-xl px-3 py-2 text-xs font-semibold text-[#102c26] hover:bg-[#f5f2e9] outline-none cursor-pointer"
              >
                <Wallet className="h-4 w-4 text-[#102c26]" />
                {user.role === "owner" ? "Rent Collection" : user.role === "admin" ? "Rent Ledger" : "Rent Payments"}
              </Link>
            </DropdownMenu.Item>

            {user.role === "owner" && (
              <>
                <DropdownMenu.Item asChild>
                  <Link
                    href="/owner/wallet"
                    className="flex items-center gap-2.5 rounded-xl px-3 py-2 text-xs font-semibold text-[#102c26] hover:bg-[#f5f2e9] outline-none cursor-pointer"
                  >
                    <Wallet className="h-4 w-4 text-[#c88b52]" />
                    Owner Wallet
                  </Link>
                </DropdownMenu.Item>
                <DropdownMenu.Item asChild>
                  <Link
                    href="/owner/ads"
                    className="flex items-center gap-2.5 rounded-xl px-3 py-2 text-xs font-semibold text-[#102c26] hover:bg-[#f5f2e9] outline-none cursor-pointer"
                  >
                    <Megaphone className="h-4 w-4 text-[#c88b52]" />
                    Sponsored Ads
                  </Link>
                </DropdownMenu.Item>
              </>
            )}

            <DropdownMenu.Item asChild>
              <Link
                href={helpHref}
                className="flex items-center gap-2.5 rounded-xl px-3 py-2 text-xs font-semibold text-[#102c26] hover:bg-[#f5f2e9] outline-none cursor-pointer"
              >
                <LifeBuoy className="h-4 w-4 text-[#102c26]" />
                Help Desk
              </Link>
            </DropdownMenu.Item>

            <DropdownMenu.Item asChild>
              <Link
                href="/renter/ai"
                className="flex items-center gap-2.5 rounded-xl px-3 py-2 text-xs font-semibold text-[#102c26] hover:bg-[#f5f2e9] outline-none cursor-pointer"
              >
                <Sparkles className="h-4 w-4 text-[#102c26]" />
                tru-stay AI Assistant
              </Link>
            </DropdownMenu.Item>

            {user.role !== "admin" && (
              <DropdownMenu.Item asChild>
                <Link
                  href={hasSub ? subHref : "/pricing"}
                  className={cn(
                    "flex items-center gap-2.5 rounded-xl px-3 py-2 text-xs font-bold outline-none cursor-pointer",
                    hasSub
                      ? "text-[#102c26] hover:bg-[#f5f2e9]"
                      : "bg-[#e6eee9] text-[#102c26] hover:bg-[#d8f36a]"
                  )}
                >
                  <Crown className="h-4 w-4 text-[#102c26]" />
                  {hasSub ? "Manage Subscription" : "Upgrade to Unlock Chat"}
                </Link>
              </DropdownMenu.Item>
            )}
          </div>

          <div className="pt-1.5 border-t border-[#ebe6d8]">
            <DropdownMenu.Item
              onSelect={() => {
                void handleLogout();
              }}
              className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-xs font-semibold text-[#b42318] hover:bg-[#fef3f2] outline-none cursor-pointer"
            >
              <LogOut className="h-4 w-4" />
              Sign out
            </DropdownMenu.Item>
          </div>
        </DropdownMenu.Content>
      </DropdownMenu.Portal>
    </DropdownMenu.Root>
  );
}
