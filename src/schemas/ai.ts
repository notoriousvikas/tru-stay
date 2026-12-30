import { z } from "zod";
import { furnishingSchema, transportModeSchema } from "./auth";

export const aiChatRequestSchema = z.object({
  message: z.string().trim().min(2, "Enter a message").max(1000, "Message is too long"),
  conversationId: z.string().trim().max(64).optional(),
  history: z
    .array(
      z.object({
        role: z.enum(["user", "assistant"]),
        content: z.string().max(600),
      })
    )
    .max(6)
    .optional(),
  contextPropertyIds: z.array(z.string().trim().max(64)).max(4).optional(),
  anchorPlaceId: z.string().trim().max(200).optional(),
  mode: transportModeSchema.optional(),
  commutingDaysPerMonth: z.number().int().min(1).max(31).optional(),
  confirmAction: z
    .object({
      type: z.enum(["save_search", "update_preferences"]),
      payload: z.record(z.string(), z.unknown()),
    })
    .optional(),
});

export const aiExtractedIntentSchema = z.object({
  intent: z.enum(["search", "compare", "explain", "scenario", "alternatives", "clarify"]).default("search"),
  anchorQuery: z.string().max(120).nullable().optional(),
  locality: z.string().max(80).nullable().optional(),
  maxBudget: z.number().finite().min(3000).max(300000).nullable().optional(),
  budgetIncludesTravel: z.boolean().default(true),
  bhk: z.array(z.number().int().min(1).max(4)).max(4).optional(),
  furnishing: z.array(furnishingSchema).max(3).optional(),
  amenities: z.array(z.string().max(40)).max(10).optional(),
  maxCommuteMinutes: z.number().finite().min(5).max(180).nullable().optional(),
  mode: transportModeSchema.nullable().optional(),
  compareMode: transportModeSchema.nullable().optional(),
  commutingDaysPerMonth: z.number().int().min(1).max(31).nullable().optional(),
  wantsAlternatives: z.boolean().default(false),
  clarifyingQuestion: z.string().max(240).nullable().optional(),
  summary: z.string().max(200).optional(),
});

export const aiRecommendationSchema = z.object({
  headline: z.string().max(180),
  explanation: z.string().max(2000),
  highlights: z
    .array(
      z.object({
        propertyId: z.string(),
        reason: z.string().max(300),
      })
    )
    .max(5),
  tradeOffs: z.array(z.string().max(300)).max(4).default([]),
  followUpSuggestion: z.string().max(200).optional(),
});

export const benchmarkRunSchema = z.object({
  notes: z.string().trim().max(300).optional(),
  humanRatings: z
    .array(
      z.object({
        scenarioId: z.string().min(1).max(60),
        rating: z.number().int().min(1).max(5),
        comment: z.string().max(240).optional(),
      })
    )
    .optional(),
});

export const adminUserActionSchema = z.object({
  isActive: z.boolean(),
});

export * from "./auth";
export * from "./property";
export * from "./search";
