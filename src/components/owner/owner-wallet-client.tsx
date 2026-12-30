"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import * as Dialog from "@radix-ui/react-dialog";
import { motion } from "framer-motion";
import {
  AlertCircle,
  ArrowDownLeft,
  ArrowUpRight,
  CreditCard,
  Landmark,
  Megaphone,
  Plus,
  Smartphone,
  TrendingUp,
  Wallet,
  X,
} from "lucide-react";
import { Card, Badge, Skeleton } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input, Label } from "@/components/ui/input";
import { formatINR, formatTimestamp } from "@/lib/utils";
import { toast } from "sonner";

interface WalletTx {
  id: string;
  type: "topup" | "rent_credit" | "ad_spend" | "ad_refund" | "withdrawal";
  direction: "credit" | "debit";
  amountINR: number;
  balanceAfterINR: number;
  description: string;
  reference: string;
  paymentMethod: string | null;
  isDemo: boolean;
  createdAt: string;
}

interface Summary {
  totalCredits: number;
  totalAdSpend: number;
  totalWithdrawals: number;
  rentCredits: number;
}

const TX_TABS = [
  { id: "all", label: "All" },
  { id: "credit", label: "Credits" },
  { id: "ad_spend", label: "Ad Spend" },
  { id: "withdrawal", label: "Withdrawals" },
] as const;

const QUICK_AMOUNTS = [500, 1000, 2500, 5000];

const TOPUP_METHODS = [
  { id: "upi_demo", label: "UPI", icon: Smartphone },
  { id: "card_demo", label: "Card", icon: CreditCard },
  { id: "netbanking_demo", label: "NetBanking", icon: Landmark },
] as const;

export function OwnerWalletClient({ isAdmin = false }: { isAdmin?: boolean }) {
  const [loading, setLoading] = useState(true);
  const [balanceINR, setBalanceINR] = useState(0);
  const [summary, setSummary] = useState<Summary>({
    totalCredits: 0,
    totalAdSpend: 0,
    totalWithdrawals: 0,
    rentCredits: 0,
  });
  const [transactions, setTransactions] = useState<WalletTx[]>([]);
  const [tab, setTab] = useState("all");

  // Top-up modal
  const [topupOpen, setTopupOpen] = useState(false);
  const [topupAmount, setTopupAmount] = useState("1000");
  const [topupMethod, setTopupMethod] = useState<"upi_demo" | "card_demo" | "netbanking_demo">("upi_demo");

  // Withdraw modal
  const [withdrawOpen, setWithdrawOpen] = useState(false);
  const [withdrawAmount, setWithdrawAmount] = useState("500");
  const [bankLabel, setBankLabel] = useState("owner@upi");
  const [submitting, setSubmitting] = useState(false);

  async function loadWallet() {
    setLoading(true);
    try {
      const res = await fetch("/api/wallet");
      const data = await res.json();
      if (res.ok) {
        setBalanceINR(Number(data.balanceINR || 0));
        setSummary(data.summary || { totalCredits: 0, totalAdSpend: 0, totalWithdrawals: 0, rentCredits: 0 });
        setTransactions(data.transactions || []);
      }
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void loadWallet();
  }, []);

  const filtered = useMemo(() => {
    return transactions.filter((t) => {
      if (tab === "all") return true;
      if (tab === "credit") return t.direction === "credit";
      return t.type === tab;
    });
  }, [transactions, tab]);

  async function handleTopup(e: React.FormEvent) {
    e.preventDefault();
    const amount = Number(topupAmount);
    if (!Number.isFinite(amount) || amount < 100) {
      toast.error("Minimum top-up is ₹100.");
      return;
    }
    setSubmitting(true);
    try {
      const res = await fetch("/api/wallet", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "topup", amountINR: amount, paymentMethod: topupMethod }),
      });
      const data = await res.json();
      if (!res.ok) {
        toast.error(data.error || "Top-up failed.");
        return;
      }
      toast.success(data.message);
      setTopupOpen(false);
      await loadWallet();
    } finally {
      setSubmitting(false);
    }
  }

  async function handleWithdraw(e: React.FormEvent) {
    e.preventDefault();
    const amount = Number(withdrawAmount);
    if (!Number.isFinite(amount) || amount < 100) {
      toast.error("Minimum withdrawal is ₹100.");
      return;
    }
    setSubmitting(true);
    try {
      const res = await fetch("/api/wallet", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "withdraw", amountINR: amount, bankLabel }),
      });
      const data = await res.json();
      if (!res.ok) {
        toast.error(data.error || "Withdrawal failed.");
        return;
      }
      toast.success(data.message);
      setWithdrawOpen(false);
      await loadWallet();
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-1.5 rounded-full bg-[#e6eee9] px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-[#102c26] mb-2">
            <Wallet className="h-3.5 w-3.5" />
            Owner Wallet & Payouts
          </div>
          <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-[#102c26]">
            Owner Wallet
          </h1>
          <p className="text-sm text-[#5c665f] mt-1">
            Add funds to run Sponsored Ads, receive tenant rent credits automatically, and track every rupee.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button asChild variant="outline" size="sm" className="rounded-full">
            <Link href={isAdmin ? "/admin/ads" : "/owner/ads"}>
              <Megaphone className="h-4 w-4" />
              Promote Listings
            </Link>
          </Button>
          {!isAdmin && (
            <Button variant="lime" size="sm" className="rounded-full shadow-sm" onClick={() => setTopupOpen(true)}>
              <Plus className="h-4 w-4" />
              Add Funds
            </Button>
          )}
        </div>
      </div>

      {/* Honest Demo Notice */}
      <div className="flex items-start gap-2.5 rounded-2xl border border-[#e5c9a8] bg-[#f7ebde]/70 px-4 py-3 text-xs text-[#6f4219]">
        <AlertCircle className="h-4 w-4 shrink-0 mt-0.5 text-[#c88b52]" />
        <span>
          <strong>Simulated Demo Wallet:</strong> Top-ups and withdrawals are simulated inside this academic project — no real bank accounts or cards are charged.
        </span>
      </div>

      {/* Hero Wallet Balance Card + Stats */}
      <div className="grid gap-4 lg:grid-cols-12">
        <Card className="lg:col-span-5 p-6 bg-gradient-to-br from-[#102c26] via-[#13362f] to-[#0b1f1a] text-white border-[#102c26] flex flex-col justify-between gap-6">
          <div className="flex items-start justify-between">
            <div>
              <div className="text-xs font-semibold uppercase tracking-widest text-[#9cb0a5]">
                Available Balance
              </div>
              <div className="mt-2 font-display text-4xl font-extrabold text-[#d8f36a] tabular-nums">
                {loading ? "—" : formatINR(balanceINR)}
              </div>
            </div>
            <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-white/10 text-[#d8f36a]">
              <Wallet className="h-5 w-5" />
            </div>
          </div>

          <div className="flex flex-wrap gap-2">
            {!isAdmin && (
              <>
                <Button variant="lime" size="sm" className="flex-1 rounded-full" onClick={() => setTopupOpen(true)}>
                  <Plus className="h-4 w-4" />
                  Top Up Wallet
                </Button>
                <Button
                  variant="glass"
                  size="sm"
                  className="flex-1 rounded-full"
                  onClick={() => setWithdrawOpen(true)}
                  disabled={balanceINR < 100}
                >
                  <ArrowUpRight className="h-4 w-4" />
                  Withdraw
                </Button>
              </>
            )}
          </div>
        </Card>

        <div className="lg:col-span-7 grid grid-cols-2 sm:grid-cols-3 gap-3">
          <Card className="p-4 flex flex-col justify-between">
            <div className="flex items-center justify-between text-xs font-semibold text-[#5c665f]">
              <span>Rent Credits</span>
              <ArrowDownLeft className="h-4 w-4 text-[#166534]" />
            </div>
            <div className="mt-3 font-display text-2xl font-extrabold text-[#102c26] tabular-nums">
              {formatINR(summary.rentCredits)}
            </div>
            <div className="text-[11px] text-[#5c665f] mt-1">Auto-credited from online rent</div>
          </Card>

          <Card className="p-4 flex flex-col justify-between">
            <div className="flex items-center justify-between text-xs font-semibold text-[#5c665f]">
              <span>Ad Spend</span>
              <Megaphone className="h-4 w-4 text-[#c88b52]" />
            </div>
            <div className="mt-3 font-display text-2xl font-extrabold text-[#102c26] tabular-nums">
              {formatINR(summary.totalAdSpend)}
            </div>
            <div className="text-[11px] text-[#5c665f] mt-1">Sponsored top placements</div>
          </Card>

          <Card className="p-4 flex flex-col justify-between col-span-2 sm:col-span-1">
            <div className="flex items-center justify-between text-xs font-semibold text-[#5c665f]">
              <span>Total Withdrawals</span>
              <TrendingUp className="h-4 w-4 text-[#102c26]" />
            </div>
            <div className="mt-3 font-display text-2xl font-extrabold text-[#102c26] tabular-nums">
              {formatINR(summary.totalWithdrawals)}
            </div>
            <div className="text-[11px] text-[#5c665f] mt-1">Demo payouts sent</div>
          </Card>
        </div>
      </div>

      {/* Filter Pill Bar */}
      <div className="flex items-center gap-1 overflow-x-auto rounded-full border border-[#dfd8c7] bg-white p-1.5 w-fit shadow-[0_4px_16px_rgba(16,44,38,0.05)]">
        {TX_TABS.map((t) => {
          const active = tab === t.id;
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id)}
              className={`relative rounded-full px-4 py-1.5 text-xs font-bold whitespace-nowrap transition-colors cursor-pointer ${
                active ? "text-[#d8f36a]" : "text-[#4a544d] hover:text-[#102c26]"
              }`}
            >
              {active && (
                <motion.span
                  layoutId="wallet-tx-pill"
                  transition={{ type: "spring", stiffness: 420, damping: 32 }}
                  className="absolute inset-0 rounded-full bg-[#102c26]"
                />
              )}
              <span className="relative z-10">{t.label}</span>
            </button>
          );
        })}
      </div>

      {/* Transaction Ledger */}
      {loading ? (
        <div className="space-y-2.5">
          <Skeleton className="h-16 w-full" />
          <Skeleton className="h-16 w-full" />
        </div>
      ) : filtered.length === 0 ? (
        <Card className="p-10 text-center space-y-3 border-dashed">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-[#e6eee9] text-[#102c26]">
            <Wallet className="h-6 w-6" />
          </div>
          <h3 className="font-display text-lg font-bold text-[#102c26]">No wallet transactions yet</h3>
          <p className="text-sm text-[#5c665f] max-w-md mx-auto">
            Top up your wallet in demo mode to launch Sponsored Ads, or wait for renters to pay rent online.
          </p>
          {!isAdmin && (
            <Button variant="lime" size="sm" className="rounded-full" onClick={() => setTopupOpen(true)}>
              <Plus className="h-4 w-4" />
              Add ₹1,000 Demo Funds
            </Button>
          )}
        </Card>
      ) : (
        <Card className="divide-y divide-[#ebe6d8] overflow-hidden">
          {filtered.map((tx) => {
            const isCredit = tx.direction === "credit";
            return (
              <div key={tx.id} className="flex items-center justify-between gap-4 p-4 hover:bg-[#fbf9f4] transition-colors">
                <div className="flex items-center gap-3 min-w-0">
                  <div
                    className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl ${
                      isCredit ? "bg-[#ecfdf3] text-[#166534]" : "bg-[#f7ebde] text-[#8c5420]"
                    }`}
                  >
                    {isCredit ? <ArrowDownLeft className="h-4 w-4" /> : <ArrowUpRight className="h-4 w-4" />}
                  </div>
                  <div className="min-w-0">
                    <div className="text-sm font-bold text-[#102c26] truncate">{tx.description}</div>
                    <div className="flex flex-wrap items-center gap-2 text-[11px] text-[#5c665f] mt-0.5">
                      <span className="font-mono">{tx.reference}</span>
                      <span>· {formatTimestamp(tx.createdAt)}</span>
                      <Badge variant="outline" className="text-[10px] capitalize">
                        {tx.type.replace("_", " ")}
                      </Badge>
                    </div>
                  </div>
                </div>
                <div className="text-right shrink-0">
                  <div
                    className={`font-display text-base font-extrabold tabular-nums ${
                      isCredit ? "text-[#166534]" : "text-[#102c26]"
                    }`}
                  >
                    {isCredit ? "+" : "-"}
                    {formatINR(tx.amountINR)}
                  </div>
                  <div className="text-[11px] text-[#5c665f] tabular-nums">
                    Bal: {formatINR(tx.balanceAfterINR)}
                  </div>
                </div>
              </div>
            );
          })}
        </Card>
      )}

      {/* Top Up Modal */}
      <Dialog.Root open={topupOpen} onOpenChange={setTopupOpen}>
        <Dialog.Portal>
          <Dialog.Overlay className="fixed inset-0 z-50 bg-[#102c26]/55 backdrop-blur-xs" />
          <Dialog.Content className="fixed left-1/2 top-1/2 z-50 w-[92vw] max-w-md -translate-x-1/2 -translate-y-1/2 rounded-3xl border border-[#dfd8c7] bg-white p-6 shadow-2xl">
            <div className="flex items-start justify-between mb-4">
              <div>
                <Dialog.Title className="font-display text-xl font-extrabold text-[#102c26]">
                  Top Up Owner Wallet
                </Dialog.Title>
                <Dialog.Description className="text-xs text-[#5c665f]">
                  Simulated Demo Payment — credits instantly with zero real charge.
                </Dialog.Description>
              </div>
              <Dialog.Close asChild>
                <button type="button" className="flex h-8 w-8 items-center justify-center rounded-full bg-[#f5f2e9] text-[#102c26] cursor-pointer">
                  <X className="h-4 w-4" />
                </button>
              </Dialog.Close>
            </div>

            <form onSubmit={handleTopup} className="space-y-4">
              <div className="grid grid-cols-4 gap-2">
                {QUICK_AMOUNTS.map((amt) => (
                  <button
                    key={amt}
                    type="button"
                    onClick={() => setTopupAmount(String(amt))}
                    className={`rounded-full py-2 text-xs font-bold border transition-all cursor-pointer ${
                      Number(topupAmount) === amt
                        ? "bg-[#102c26] text-[#d8f36a] border-[#102c26]"
                        : "bg-[#f5f2e9] text-[#102c26] border-transparent hover:border-[#102c26]/30"
                    }`}
                  >
                    ₹{amt.toLocaleString("en-IN")}
                  </button>
                ))}
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="topup-amt">Custom Amount (₹)</Label>
                <Input
                  id="topup-amt"
                  type="number"
                  min={100}
                  max={100000}
                  value={topupAmount}
                  onChange={(e) => setTopupAmount(e.target.value)}
                  required
                />
              </div>

              <div className="grid grid-cols-3 gap-2">
                {TOPUP_METHODS.map((pm) => {
                  const Icon = pm.icon;
                  const active = topupMethod === pm.id;
                  return (
                    <button
                      key={pm.id}
                      type="button"
                      onClick={() => setTopupMethod(pm.id)}
                      className={`rounded-2xl border p-2.5 text-left transition-all cursor-pointer ${
                        active ? "bg-[#102c26] text-white border-[#102c26]" : "bg-white text-[#102c26] border-[#dfd8c7]"
                      }`}
                    >
                      <Icon className={`h-4 w-4 mb-1 ${active ? "text-[#d8f36a]" : "text-[#102c26]"}`} />
                      <div className="text-xs font-bold">{pm.label}</div>
                    </button>
                  );
                })}
              </div>

              <Button type="submit" variant="lime" className="w-full rounded-full" disabled={submitting}>
                {submitting ? "Adding Funds…" : `Add ${formatINR(Number(topupAmount) || 0)} (Demo)`}
              </Button>
            </form>
          </Dialog.Content>
        </Dialog.Portal>
      </Dialog.Root>

      {/* Withdraw Modal */}
      <Dialog.Root open={withdrawOpen} onOpenChange={setWithdrawOpen}>
        <Dialog.Portal>
          <Dialog.Overlay className="fixed inset-0 z-50 bg-[#102c26]/55 backdrop-blur-xs" />
          <Dialog.Content className="fixed left-1/2 top-1/2 z-50 w-[92vw] max-w-md -translate-x-1/2 -translate-y-1/2 rounded-3xl border border-[#dfd8c7] bg-white p-6 shadow-2xl">
            <div className="flex items-start justify-between mb-4">
              <div>
                <Dialog.Title className="font-display text-xl font-extrabold text-[#102c26]">
                  Withdraw to Bank / UPI
                </Dialog.Title>
                <Dialog.Description className="text-xs text-[#5c665f]">
                  Available: <strong>{formatINR(balanceINR)}</strong> (Simulated Demo Payout)
                </Dialog.Description>
              </div>
              <Dialog.Close asChild>
                <button type="button" className="flex h-8 w-8 items-center justify-center rounded-full bg-[#f5f2e9] text-[#102c26] cursor-pointer">
                  <X className="h-4 w-4" />
                </button>
              </Dialog.Close>
            </div>

            <form onSubmit={handleWithdraw} className="space-y-4">
              <div className="space-y-1.5">
                <Label htmlFor="wdr-amt">Withdrawal Amount (₹)</Label>
                <Input
                  id="wdr-amt"
                  type="number"
                  min={100}
                  max={balanceINR}
                  value={withdrawAmount}
                  onChange={(e) => setWithdrawAmount(e.target.value)}
                  required
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="wdr-bank">UPI ID or Bank Label</Label>
                <Input
                  id="wdr-bank"
                  value={bankLabel}
                  onChange={(e) => setBankLabel(e.target.value)}
                  placeholder="e.g., name@okhdfcbank"
                  required
                />
              </div>
              <Button type="submit" className="w-full rounded-full" disabled={submitting}>
                {submitting ? "Initiating…" : `Withdraw ${formatINR(Number(withdrawAmount) || 0)}`}
              </Button>
            </form>
          </Dialog.Content>
        </Dialog.Portal>
      </Dialog.Root>
    </div>
  );
}
