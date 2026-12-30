"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import * as Dialog from "@radix-ui/react-dialog";
import { motion } from "framer-motion";
import { Check, CreditCard, Lock, MessageSquare, ShieldCheck, Smartphone, Sparkles, Building2 } from "lucide-react";
import { StaggerGrid, StaggerItem } from "@/components/motion/scroll-effects";
import { TiltCard3D } from "@/components/motion/tilt-3d";
import { SUBSCRIPTION_PLANS, type SubscriptionPlanDef } from "@/lib/subscription/plans";
import { SubscriptionWelcomeModal } from "@/components/subscription/welcome-celebration-modal";
import { useAppContext } from "@/components/providers/auth-context";
import { Badge, Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { formatINR } from "@/lib/utils";
import { toast } from "sonner";

export function PricingClient() {
  const router = useRouter();
  const { user, refreshUser } = useAppContext();
  const [cycle, setCycle] = useState<"monthly" | "yearly">("monthly");
  const [checkoutPlan, setCheckoutPlan] = useState<SubscriptionPlanDef | null>(null);
  const [paymentMethod, setPaymentMethod] = useState<"upi_demo" | "card_demo" | "netbanking_demo">("upi_demo");
  const [busy, setBusy] = useState(false);
  const [welcomeData, setWelcomeData] = useState<{
    planName: string;
    paymentRef?: string;
    expiresAt?: string;
  } | null>(null);

  const currentPlan = user?.hasActiveSubscription ? user.subscription?.plan : "free";

  function openCheckout(plan: SubscriptionPlanDef) {
    if (!user) {
      toast.info("Please sign in first to purchase a subscription.");
      router.push("/login");
      return;
    }
    if (plan.audience === "owner" && user.role === "renter") {
      toast.warning("Owner Connect is for Property Owner accounts. Pick tru-stay Plus or Pro.");
      return;
    }
    if (plan.audience === "renter" && user.role === "owner") {
      toast.warning("As a Property Owner, please choose Owner Connect.");
      return;
    }
    setCheckoutPlan(plan);
  }

  async function confirmDemoPayment() {
    if (!checkoutPlan || checkoutPlan.id === "free") return;
    setBusy(true);
    try {
      const res = await fetch("/api/subscriptions/checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          plan: checkoutPlan.id,
          billingCycle: cycle,
          paymentMethod,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        toast.error(data.error || "Checkout failed.");
        return;
      }
      await refreshUser();
      const activatedName = checkoutPlan.name;
      setCheckoutPlan(null);
      setWelcomeData({
        planName: activatedName,
        paymentRef: data.order?.paymentRef,
        expiresAt: data.order?.expiresAt,
      });
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 space-y-8">
      <div className="text-center max-w-2xl mx-auto space-y-3">
        <Badge variant="default" className="px-3 py-1">
          <Lock className="h-3.5 w-3.5" />
          Unlock Direct Renter ↔ Owner Chat & Pro Tools
        </Badge>
        <h1 className="font-display text-3xl sm:text-4xl font-extrabold text-[#102c26] tracking-tight">
          Simple, transparent plans for Bengaluru renters & owners
        </h1>
        <p className="text-sm sm:text-base text-[#5c665f]">
          Direct messaging stays locked until you hold an active subscription — keeping spam away and inquiries serious.
        </p>

        {/* Gliding Billing toggle */}
        <div className="inline-flex items-center rounded-full border border-[#d5cdba] bg-white p-1 mt-2 shadow-xs">
          {(["monthly", "yearly"] as const).map((opt) => (
            <button
              key={opt}
              type="button"
              onClick={() => setCycle(opt)}
              className={`relative rounded-full px-5 py-1.5 text-sm font-semibold cursor-pointer transition-colors flex items-center gap-1.5 ${
                cycle === opt ? "text-white" : "text-[#5c665f] hover:text-[#102c26]"
              }`}
            >
              {cycle === opt && (
                <motion.span
                  layoutId="billing-pill"
                  transition={{ type: "spring", stiffness: 360, damping: 30 }}
                  className="absolute inset-0 rounded-full bg-[#102c26]"
                />
              )}
              <span className="relative z-10 capitalize">{opt}</span>
              {opt === "yearly" && (
                <span className="relative z-10 rounded-full bg-[#d8f36a] text-[#102c26] px-2 py-0.5 text-[10px] font-bold">
                  Save up to 58%
                </span>
              )}
            </button>
          ))}
        </div>
      </div>

      {/* Pricing Cards with Staggered Reveal */}
      <StaggerGrid className="grid gap-5 md:grid-cols-2 lg:grid-cols-4 items-stretch">
        {SUBSCRIPTION_PLANS.map((plan) => {
          const price = cycle === "yearly" ? plan.priceYearly : plan.priceMonthly;
          const isCurrent = currentPlan === plan.id;
          const isHighlighted = plan.id === "plus";

          return (
            <StaggerItem key={plan.id} className="flex">
            <TiltCard3D maxTilt={4.5} className="w-full rounded-2xl">
            <Card
              className={`w-full h-full p-6 flex flex-col justify-between gap-5 relative transition-shadow duration-300 hover:shadow-[0_20px_44px_rgba(16,44,38,0.12)] ${
                isHighlighted ? "border-2 border-[#102c26] bg-[#f0f4ef] shadow-md" : "bg-white"
              }`}
            >
              <div className="space-y-4">
                <div className="space-y-2">
                  <div className="min-h-[24px] flex items-center">
                    {plan.badge ? (
                      <Badge variant={plan.id === "plus" ? "success" : plan.id === "owner_pro" ? "amber" : "navy"} className="text-[10px]">
                        {plan.badge}
                      </Badge>
                    ) : (
                      <Badge variant="muted" className="text-[10px]">Starter</Badge>
                    )}
                  </div>
                  <div>
                    <h2 className="font-display text-lg font-bold text-[#102c26] leading-tight">{plan.name}</h2>
                    <span className="text-[11px] font-semibold uppercase tracking-wide text-[#5c665f]">
                      {plan.audience === "owner" ? "Owner Plan" : plan.audience === "renter" ? "Renter Plan" : "Everyone"}
                    </span>
                  </div>
                </div>

                <div>
                  <div className="flex items-baseline gap-1">
                    <span className="font-display text-3xl font-extrabold text-[#102c26] tabular-nums">
                      {price === 0 ? "₹0" : formatINR(price)}
                    </span>
                    <span className="text-xs text-[#5c665f]">
                      /{cycle === "yearly" ? "year" : "month"}
                    </span>
                  </div>
                  <p className="mt-1.5 text-xs text-[#5c665f] leading-relaxed">{plan.tagline}</p>
                </div>

                <ul className="space-y-2 text-xs text-[#334155]">
                  {plan.features.map((f) => (
                    <li key={f} className="flex items-start gap-2">
                      {f.toLowerCase().startsWith("no direct") ? (
                        <Lock className="h-3.5 w-3.5 text-[#b91c1c] shrink-0 mt-0.5" />
                      ) : (
                        <Check className="h-3.5 w-3.5 text-[#102c26] shrink-0 mt-0.5" />
                      )}
                      <span>{f}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="pt-2">
                {plan.id === "free" ? (
                  <Button asChild variant="outline" className="w-full">
                    <Link href="/search">{isCurrent ? "Current Plan" : "Continue Free"}</Link>
                  </Button>
                ) : isCurrent ? (
                  <Button asChild variant="secondary" className="w-full">
                    <Link href={user?.role === "owner" ? "/owner/subscription" : "/renter/subscription"}>
                      Active • Manage Plan
                    </Link>
                  </Button>
                ) : (
                  <Button
                    variant={isHighlighted ? "default" : plan.id === "owner_pro" ? "navy" : "outline"}
                    className="w-full"
                    onClick={() => openCheckout(plan)}
                  >
                    <Sparkles className="h-3.5 w-3.5" />
                    Choose {plan.name.replace("tru-stay ", "")}
                  </Button>
                )}
              </div>
            </Card>
            </TiltCard3D>
            </StaggerItem>
          );
        })}
      </StaggerGrid>

      {/* Transparency banner */}
      <Card className="p-4 bg-[#fef3c7]/40 border-[#f5d08a] max-w-4xl mx-auto flex items-start gap-3 text-xs text-[#92400e]">
        <ShieldCheck className="h-5 w-5 shrink-0 mt-0.5" />
        <div>
          <strong>Academic Demo Checkout Notice:</strong> Payments on this college mini-project are simulated in MongoDB
          Atlas (no real card or UPI transaction is charged). Real payment gateway keys (Razorpay / Stripe) can be wired
          into <code>/api/subscriptions/checkout</code> for production deployment.
        </div>
      </Card>

      {/* Demo Checkout Modal */}
      <Dialog.Root open={Boolean(checkoutPlan)} onOpenChange={(open) => !open && setCheckoutPlan(null)}>
        <Dialog.Portal>
          <Dialog.Overlay className="fixed inset-0 z-50 bg-[#102c26]/50 backdrop-blur-[1px]" />
          <Dialog.Content className="fixed left-1/2 top-1/2 z-50 w-[92vw] max-w-md -translate-x-1/2 -translate-y-1/2 rounded-2xl border border-[#dfd8c7] bg-white p-6 shadow-2xl space-y-5">
            <div>
              <Badge variant="amber" className="mb-2">Simulated Demo Checkout</Badge>
              <Dialog.Title className="font-display text-xl font-bold text-[#102c26]">
                Activate {checkoutPlan?.name}
              </Dialog.Title>
              <Dialog.Description className="text-xs text-[#5c665f] mt-1">
                No real money will be charged. Your account subscription status will be stored in MongoDB Atlas.
              </Dialog.Description>
            </div>

            <div className="rounded-xl bg-[#f5f2e9] border border-[#dfd8c7] p-4 flex items-center justify-between">
              <div>
                <div className="font-semibold text-sm text-[#102c26]">{checkoutPlan?.name}</div>
                <div className="text-xs text-[#5c665f] capitalize">{cycle} billing • Unlocks Chat</div>
              </div>
              <div className="font-display text-2xl font-extrabold text-[#102c26] tabular-nums">
                {checkoutPlan
                  ? formatINR(cycle === "yearly" ? checkoutPlan.priceYearly : checkoutPlan.priceMonthly)
                  : "₹0"}
              </div>
            </div>

            <div className="space-y-2">
              <div className="text-xs font-semibold uppercase tracking-wide text-[#5c665f]">Select Demo Payment Method</div>
              {[
                { id: "upi_demo" as const, label: "UPI (PhonePe / GPay Demo)", icon: Smartphone },
                { id: "card_demo" as const, label: "Credit / Debit Card (Demo)", icon: CreditCard },
                { id: "netbanking_demo" as const, label: "NetBanking (Demo)", icon: Building2 },
              ].map((m) => {
                const Icon = m.icon;
                return (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => setPaymentMethod(m.id)}
                    className={`w-full flex items-center gap-3 rounded-lg border px-3 py-2.5 text-sm cursor-pointer transition-colors ${
                      paymentMethod === m.id
                        ? "border-[#102c26] bg-[#e6eee9]/60 text-[#1a4037] font-medium"
                        : "border-[#dfd8c7] bg-white text-[#334155] hover:bg-[#f5f2e9]"
                    }`}
                  >
                    <Icon className="h-4 w-4 shrink-0" />
                    {m.label}
                  </button>
                );
              })}
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <Button variant="outline" size="sm" onClick={() => setCheckoutPlan(null)} disabled={busy}>
                Cancel
              </Button>
              <Button size="sm" onClick={confirmDemoPayment} disabled={busy}>
                <MessageSquare className="h-3.5 w-3.5" />
                {busy ? "Activating..." : "Complete Demo Payment"}
              </Button>
            </div>
          </Dialog.Content>
        </Dialog.Portal>
      </Dialog.Root>

      {/* Celebratory Welcome Overlay after Activation */}
      <SubscriptionWelcomeModal
        open={Boolean(welcomeData)}
        planName={welcomeData?.planName || "tru-stay Plus"}
        paymentRef={welcomeData?.paymentRef}
        expiresAt={welcomeData?.expiresAt}
        isOwner={user?.role === "owner"}
        onStartChat={() => {
          setWelcomeData(null);
          router.push(user?.role === "owner" ? "/owner/messages" : "/renter/messages");
        }}
        onExplore={() => {
          setWelcomeData(null);
          router.push("/search");
        }}
      />
    </div>
  );
}
