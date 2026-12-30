import { describe, expect, it } from "vitest";
import { getPlanAmountINR, hasActivePaidSubscription } from "@/lib/subscription/plans";
import { checkoutSchema, createThreadSchema, sendMessageSchema } from "@/schemas/chat";

describe("Subscription Gating & Chat Validation", () => {
  it("denies chat access for missing, free, cancelled, or expired subscriptions", () => {
    expect(hasActivePaidSubscription(null)).toBe(false);
    expect(hasActivePaidSubscription(undefined)).toBe(false);
    expect(hasActivePaidSubscription({ plan: "free", status: "active", expiresAt: new Date(Date.now() + 86_400_000) })).toBe(false);
    expect(hasActivePaidSubscription({ plan: "plus", status: "cancelled", expiresAt: new Date(Date.now() + 86_400_000) })).toBe(false);
    expect(hasActivePaidSubscription({ plan: "plus", status: "inactive", expiresAt: new Date(Date.now() + 86_400_000) })).toBe(false);
    expect(hasActivePaidSubscription({ plan: "plus", status: "active", expiresAt: new Date(Date.now() - 1000) })).toBe(false);
    expect(hasActivePaidSubscription({ plan: "pro", status: "active", expiresAt: null })).toBe(false);
  });

  it("allows chat access only for active non-free non-expired subscriptions", () => {
    const future = new Date(Date.now() + 30 * 86_400_000);
    expect(hasActivePaidSubscription({ plan: "plus", status: "active", expiresAt: future })).toBe(true);
    expect(hasActivePaidSubscription({ plan: "pro", status: "active", expiresAt: future })).toBe(true);
    expect(hasActivePaidSubscription({ plan: "owner_pro", status: "active", expiresAt: future })).toBe(true);
  });

  it("computes accurate plan pricing for monthly and yearly cycles", () => {
    expect(getPlanAmountINR("plus", "monthly")).toBe(299);
    expect(getPlanAmountINR("plus", "yearly")).toBe(2990);
    expect(getPlanAmountINR("pro", "yearly")).toBe(2499);
    expect(getPlanAmountINR("owner_pro", "monthly")).toBe(499);
  });

  it("validates checkout, thread creation, and message payloads strictly", () => {
    expect(checkoutSchema.safeParse({ plan: "free", billingCycle: "monthly" }).success).toBe(false);
    expect(checkoutSchema.safeParse({ plan: "plus", billingCycle: "monthly", paymentMethod: "upi_demo" }).success).toBe(true);
    expect(createThreadSchema.safeParse({ propertyId: "" }).success).toBe(false);
    expect(sendMessageSchema.safeParse({ body: "   " }).success).toBe(false);
    expect(sendMessageSchema.safeParse({ body: "Hi, is Saturday 11am okay for a visit?" }).success).toBe(true);
  });
});
