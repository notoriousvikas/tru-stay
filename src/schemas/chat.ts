import { z } from "zod";

export const checkoutSchema = z.object({
  plan: z.enum(["plus", "pro", "owner_pro"]),
  billingCycle: z.enum(["monthly", "yearly"]).default("monthly"),
  paymentMethod: z.enum(["upi_demo", "card_demo", "netbanking_demo"]).default("upi_demo"),
});

export const createThreadSchema = z.object({
  propertyId: z.string().min(1).max(64),
  initialMessage: z.string().trim().min(2, "Write a short message").max(1000).optional(),
});

export const sendMessageSchema = z.object({
  body: z.string().trim().min(1, "Message cannot be empty").max(1500, "Message is too long (max 1500 chars)"),
});
