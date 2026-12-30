import { z } from "zod";
import { furnishingSchema } from "./auth";

export const propertyImageSchema = z.object({
  url: z
    .string()
    .trim()
    .min(1)
    .max(500)
    .refine(
      (val) => val.startsWith("/") || val.startsWith("https://") || val.startsWith("http://"),
      "Image URL must be a relative path or valid HTTP(S) URL"
    ),
  alt: z.string().trim().min(1).max(160),
  credit: z.string().trim().max(120).optional(),
});

export const propertyInputSchema = z.object({
  title: z.string().trim().min(5, "Title must be at least 5 characters").max(120),
  description: z.string().trim().min(20, "Description must be at least 20 characters").max(2000),
  address: z.string().trim().min(5, "Address is required").max(260),
  locality: z.string().trim().min(2, "Locality is required").max(80),
  coordinates: z.object({
    lat: z.number().finite().min(12.6, "Latitude must be within Bengaluru region").max(13.3),
    lng: z.number().finite().min(77.3, "Longitude must be within Bengaluru region").max(78.0),
  }),
  bhk: z.number().int().min(1).max(4),
  areaSqFt: z.number().finite().min(180).max(8000).default(750),
  rent: z.number().finite().min(3000).max(250000),
  maintenance: z.number().finite().min(0).max(50000).default(0),
  parkingFee: z.number().finite().min(0).max(15000).default(0),
  deposit: z.number().finite().min(0).max(1500000).default(0),
  furnishing: furnishingSchema,
  amenities: z.array(z.string().trim().min(1).max(40)).max(20).default([]),
  images: z.array(propertyImageSchema).min(1, "Add at least one photo").max(8),
  submitForReview: z.boolean().optional(),
  availableFrom: z.string().trim().max(40).optional(),
});

export const propertyUpdateSchema = propertyInputSchema.partial().extend({
  action: z.enum(["save_draft", "submit_for_review", "archive"]).optional(),
});

export const adminReviewSchema = z.object({
  decision: z.enum(["approved", "rejected", "archived"]),
  rejectionReason: z.string().trim().max(500).optional(),
});
