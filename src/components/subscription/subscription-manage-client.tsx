"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { Crown, Lock, MessageSquare, Sparkles } from "lucide-react";
import { useAppContext } from "@/components/providers/auth-context";
import { ConfirmDialog } from "@/components/dashboard/status-badge";
import { Badge, Card, Skeleton } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { formatINR, formatTimestamp } from "@/lib/utils";
import { toast } from "sonner";

interface OrderRow {
  id: string;
  plan: string;
  billingCycle: string;
  amountINR: number;
  paymentMethod: string;
  paymentRef: string;
  status: string;
  expiresAt: string;
  createdAt: string;
}

export function SubscriptionManageClient() {
  const { user, loadingUser, refreshUser } = useAppContext();
  const [orders, setOrders] = useState<OrderRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [busy, setBusy] = useState(false);

  async function load() {
    setLoading(true);
    const res = await fetch("/api/subscriptions", { cache: "no-store" });
    if (res.ok) {
      const d = await res.json();
      setOrders(d.orders ?? []);
    }
    setLoading(false);
  }

  useEffect(() => {
    if (loadingUser) return;
    if (!user) {
      setLoading(false);
      return;
    }
    void load();
  }, [user, loadingUser]);

  async function handleCancel() {
    setBusy(true);
    try {
      const res = await fetch("/api/subscriptions/cancel", { method: "POST" });
      const d = await res.json();
      if (res.ok) {
        await refreshUser();
        toast.info(d.message || "Subscription cancelled.");
        setConfirmOpen(false);
        await load();
      } else {
        toast.error(d.error || "Could not cancel subscription.");
      }
    } finally {
      setBusy(false);
    }
  }

  if (!loadingUser && !user) {
    return (
      <Card className="p-8 text-center space-y-3">
        <p className="text-sm text-[#5c665f]">Sign in to manage your TrueStay subscription.</p>
        <Button asChild size="sm"><Link href="/login">Sign in</Link></Button>
      </Card>
    );
  }

  const isActive = Boolean(user?.hasActiveSubscription);

  return (
    <div className="space-y-6 w-full max-w-5xl">
      <div>
        <h1 className="font-display text-2xl font-bold text-[#102c26]">Subscription & Billing</h1>
        <p className="text-sm text-[#5c665f]">Manage your plan to unlock direct Renter ↔ Owner chat and Pro tools.</p>
      </div>

      <Card className={`p-6 space-y-4 ${isActive ? "border-2 border-[#102c26] bg-[#f0f4ef]" : "bg-white"}`}>
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              {isActive ? <Crown className="h-5 w-5 text-[#102c26]" /> : <Lock className="h-5 w-5 text-[#c88b52]" />}
              <h2 className="font-display text-xl font-bold text-[#102c26] capitalize">
                {isActive ? user?.subscription?.plan.replace("_", " ") : "Free Explorer"}
              </h2>
              <Badge variant={isActive ? "success" : "amber"}>
                {isActive ? "Active" : "Chat Locked"}
              </Badge>
            </div>
            <p className="text-xs text-[#5c665f]">
              {isActive && user?.subscription?.expiresAt
                ? `Valid until ${formatTimestamp(user.subscription.expiresAt)} • Ref: ${user.subscription.lastPaymentRef ?? "—"} (Demo)`
                : "Upgrade to unlock direct Renter ↔ Owner messaging, unlimited saved homes, and full tools."}
            </p>
          </div>
          <div className="flex gap-2">
            {isActive ? (
              <>
                <Button asChild size="sm">
                  <Link href={user?.role === "owner" ? "/owner/messages" : "/renter/messages"}>
                    <MessageSquare className="h-3.5 w-3.5" /> Open Messages
                  </Link>
                </Button>
                <Button size="sm" variant="outline" onClick={() => setConfirmOpen(true)}>
                  Cancel Plan
                </Button>
              </>
            ) : (
              <Button asChild size="sm">
                <Link href="/pricing">
                  <Sparkles className="h-3.5 w-3.5" /> Upgrade Plan
                </Link>
              </Button>
            )}
          </div>
        </div>
      </Card>

      <div className="space-y-3">
        <h2 className="font-display text-lg font-bold text-[#102c26]">Order History (Demo Receipts)</h2>
        {loading ? (
          <Skeleton className="h-36 w-full" />
        ) : orders.length === 0 ? (
          <Card className="p-6 text-sm text-[#5c665f]">No subscription orders yet.</Card>
        ) : (
          <Card className="overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-xs text-left">
                <thead className="bg-[#ebe6d8] uppercase tracking-wide text-[#5c665f]">
                  <tr>
                    <th className="px-4 py-3">Date</th>
                    <th className="px-4 py-3">Plan</th>
                    <th className="px-4 py-3">Ref</th>
                    <th className="px-4 py-3 text-right">Amount</th>
                    <th className="px-4 py-3">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#dfd8c7]">
                  {orders.map((o) => (
                    <tr key={o.id}>
                      <td className="px-4 py-2.5 text-[#5c665f]">{formatTimestamp(o.createdAt)}</td>
                      <td className="px-4 py-2.5 font-semibold capitalize">{o.plan.replace("_", " ")} ({o.billingCycle})</td>
                      <td className="px-4 py-2.5 font-mono text-[#102c26]">{o.paymentRef}</td>
                      <td className="px-4 py-2.5 text-right tabular-nums font-bold">{formatINR(o.amountINR)}</td>
                      <td className="px-4 py-2.5"><Badge variant="muted">Paid (Demo)</Badge></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Card>
        )}
      </div>

      <ConfirmDialog
        open={confirmOpen}
        onOpenChange={setConfirmOpen}
        title="Cancel your subscription?"
        description="Cancelling immediately locks Renter ↔ Owner chat again and reverts your account to Free Explorer."
        confirmLabel="Yes, Cancel Plan"
        destructive
        loading={busy}
        onConfirm={handleCancel}
      />
    </div>
  );
}
