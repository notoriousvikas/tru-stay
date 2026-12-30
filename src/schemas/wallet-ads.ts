import { z } from "zod";

export const AD_PACKAGES = [
  {
    id: "boost_3d" as const,
    name: "3-Day Quick Boost",
    durationDays: 3,
    costINR: 299,
    placement: "both" as const,
    tagline: "Fast weekend inquiries",
    perks: ["Pinned at top of search", "Sponsored badge", "Live impressions & clicks"],
  },
  {
    id: "boost_7d" as const,
    name: "7-Day Priority Spot",
    durationDays: 7,
    costINR: 599,
    placement: "both" as const,
    tagline: "Most popular for 1BHK/2BHK",
    popular: true,
    perks: ["Top of search & Featured Homes", "Sponsored highlight ribbon", "Custom promo tagline"],
  },
  {
    id: "boost_14d" as const,
    name: "14-Day Growth Pack",
    durationDays: 14,
    costINR: 999,
    placement: "both" as const,
    tagline: "Best cost per day",
    perks: ["2 weeks top placement", "Homepage + Search spotlight", "Priority CTR tracking"],
  },
  {
    id: "boost_30d" as const,
    name: "30-Day Top Banner",
    durationDays: 30,
    costINR: 1799,
    placement: "both" as const,
    tagline: "Maximum visibility",
    perks: ["Full month pinned on top", "Custom promo headline", "Pause & resume anytime"],
  },
];

export type AdPackageDef = (typeof AD_PACKAGES)[number];

export function getAdPackage(id: string): AdPackageDef | undefined {
  return AD_PACKAGES.find((p) => p.id === id);
}

export const walletTopupSchema = z.object({
  action: z.literal("topup"),
  amountINR: z.number().min(100, "Minimum top-up is ₹100").max(100000, "Maximum single top-up is ₹1,00,000"),
  paymentMethod: z.enum(["upi_demo", "card_demo", "netbanking_demo"]).default("upi_demo"),
});

export const walletWithdrawSchema = z.object({
  action: z.literal("withdraw"),
  amountINR: z.number().min(100, "Minimum withdrawal is ₹100").max(100000),
  bankLabel: z.string().trim().min(3, "Enter UPI ID or bank account label").max(80),
});

export const walletMutationSchema = z.discriminatedUnion("action", [
  walletTopupSchema,
  walletWithdrawSchema,
]);

export const createAdSchema = z.object({
  propertyId: z.string().min(1, "Select an approved listing"),
  packageId: z.enum(["boost_3d", "boost_7d", "boost_14d", "boost_30d"]),
  headline: z.string().trim().max(80).optional(),
  placement: z.enum(["search_top", "home_featured", "both"]).default("both"),
});

export const updateAdSchema = z.object({
  action: z.enum(["pause", "resume", "end"]),
});

export const trackAdSchema = z.object({
  event: z.enum(["impression", "click"]),
});
