import type { SubscriptionPlanId, SubscriptionStatus } from "@/models/User";

export interface SubscriptionPlanDef {
  id: SubscriptionPlanId;
  name: string;
  audience: "renter" | "owner" | "both";
  priceMonthly: number;
  priceYearly: number;
  badge?: string;
  tagline: string;
  features: string[];
  unlocksChat: boolean;
  maxSavedHomes: number;
  maxCompareHomes: number;
  aiDailyLimit: number;
}

export const SUBSCRIPTION_PLANS: SubscriptionPlanDef[] = [
  {
    id: "free",
    name: "Free Explorer",
    audience: "both",
    priceMonthly: 0,
    priceYearly: 0,
    tagline: "Explore Bengaluru homes and calculate True Monthly Cost.",
    features: [
      "Browse all approved Bengaluru listings",
      "True Monthly Cost & commute estimator",
      "Save up to 3 homes",
      "Compare up to 2 properties",
      "No direct Renter ↔ Owner chat",
    ],
    unlocksChat: false,
    maxSavedHomes: 3,
    maxCompareHomes: 2,
    aiDailyLimit: 3,
  },
  {
    id: "plus",
    name: "TrueStay Plus",
    audience: "renter",
    priceMonthly: 299,
    priceYearly: 2990,
    badge: "Most Popular",
    tagline: "Direct owner chat and full decision tools for serious renters.",
    features: [
      "Unlock direct Renter ↔ Owner messaging",
      "Unlimited saved homes & saved search presets",
      "Compare up to 4 homes side by side",
      "Full TrueStay AI assistant & mode scenarios",
      "Full commute & fuel assumption controls",
    ],
    unlocksChat: true,
    maxSavedHomes: 999,
    maxCompareHomes: 4,
    aiDailyLimit: 100,
  },
  {
    id: "pro",
    name: "TrueStay Pro",
    audience: "renter",
    priceMonthly: 499,
    priceYearly: 2499,
    badge: "Best Annual Value",
    tagline: "Priority renter inquiries plus all analytics features.",
    features: [
      "Everything in TrueStay Plus",
      "Priority badge on messages sent to owners",
      "Best Value Areas full insights & comparisons",
      "Unlimited TrueStay AI multi-agent chats",
      "Early access to newly approved listings",
    ],
    unlocksChat: true,
    maxSavedHomes: 999,
    maxCompareHomes: 4,
    aiDailyLimit: 500,
  },
  {
    id: "owner_pro",
    name: "Owner Connect",
    audience: "owner",
    priceMonthly: 499,
    priceYearly: 4990,
    badge: "For Property Owners",
    tagline: "Connect directly with verified, subscribed renters.",
    features: [
      "Unlock replying & chatting with interested renters",
      "See full incoming inquiry messages & unread alerts",
      "Priority listing review queue tag",
      "Full listing view & save analytics",
      "Manage unlimited approved listings",
    ],
    unlocksChat: true,
    maxSavedHomes: 999,
    maxCompareHomes: 4,
    aiDailyLimit: 100,
  },
];

export function getPlanById(id: SubscriptionPlanId): SubscriptionPlanDef {
  return SUBSCRIPTION_PLANS.find((p) => p.id === id) ?? SUBSCRIPTION_PLANS[0]!;
}

export interface SubscriptionSnapshot {
  plan: SubscriptionPlanId;
  status: SubscriptionStatus;
  billingCycle?: "monthly" | "yearly";
  startedAt?: string | Date | null;
  expiresAt?: string | Date | null;
  lastPaymentRef?: string;
  isDemoPayment?: boolean;
}

/**
 * Single server-side source of truth for whether a user currently holds
 * an active paid subscription that unlocks Renter <-> Owner messaging & Pro tools.
 */
export function hasActivePaidSubscription(sub?: SubscriptionSnapshot | null): boolean {
  if (!sub) return false;
  if (sub.plan === "free") return false;
  if (sub.status !== "active") return false;
  if (!sub.expiresAt) return false;
  const expiry = new Date(sub.expiresAt).getTime();
  if (!Number.isFinite(expiry)) return false;
  return expiry > Date.now();
}

export function getPlanAmountINR(
  planId: Exclude<SubscriptionPlanId, "free">,
  cycle: "monthly" | "yearly"
): number {
  const plan = getPlanById(planId);
  return cycle === "yearly" ? plan.priceYearly : plan.priceMonthly;
}
