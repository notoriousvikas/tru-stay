import { z } from "zod";

export const publicRegisterSchema = z.object({
  name: z.string().trim().min(2, "Name must be at least 2 characters").max(80),
  email: z.string().trim().toLowerCase().email("Enter a valid email address").max(120),
  password: z
    .string()
    .min(8, "Password must be at least 8 characters")
    .max(128)
    .regex(/[A-Za-z]/, "Password must contain at least one letter")
    .regex(/\d/, "Password must contain at least one number"),
  // Public registration strictly disallows admin role
  role: z.enum(["renter", "owner"]).default("renter"),
  phone: z.string().trim().max(20).optional(),
});

export const loginSchema = z.object({
  email: z.string().trim().toLowerCase().email("Enter a valid email address"),
  password: z.string().min(1, "Password is required").max(128),
});

export const transportModeSchema = z.enum(["metro", "bus", "bike", "car", "cab", "walking"]);

export const furnishingSchema = z.enum(["unfurnished", "semi-furnished", "fully-furnished"]);

export const preferencesSchema = z.object({
  anchor: z
    .object({
      placeId: z.string().min(1).max(200),
      label: z.string().min(1).max(200),
      lat: z.number().finite().min(12.5).max(13.4),
      lng: z.number().finite().min(77.2).max(78.1),
    })
    .optional(),
  maxTrueMonthlyBudget: z.number().finite().min(5000).max(300000).optional(),
  maxCommuteMinutes: z.number().finite().min(5).max(180).optional(),
  preferredBhk: z.array(z.number().int().min(1).max(4)).max(4).optional(),
  preferredFurnishing: z.array(furnishingSchema).max(3).optional(),
  preferredAmenities: z.array(z.string().max(40)).max(15).optional(),
  transportMode: transportModeSchema.optional(),
  commutingDaysPerMonth: z.number().int().min(1).max(31).optional(),
  fuelPricePerLitre: z.number().finite().min(50).max(250).optional(),
  bikeMileageKmPerLitre: z.number().finite().min(10).max(120).optional(),
  carMileageKmPerLitre: z.number().finite().min(4).max(50).optional(),
  dailyTolls: z.number().finite().min(0).max(1000).optional(),
  monthlyParkingOverride: z.number().finite().min(0).max(15000).nullable().optional(),
});

export const profileUpdateSchema = z.object({
  name: z.string().trim().min(2).max(80).optional(),
  phone: z.string().trim().max(20).optional(),
  preferences: preferencesSchema.optional(),
});
