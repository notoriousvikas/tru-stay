import { z } from "zod";
import { furnishingSchema, transportModeSchema } from "./auth";

export const anchorSchema = z.object({
  placeId: z.string().trim().min(1).max(200),
  label: z.string().trim().min(1).max(200),
  lat: z.number().finite().min(12.5).max(13.4),
  lng: z.number().finite().min(77.2).max(78.1),
});

export const costAssumptionsInputSchema = z.object({
  commutingDaysPerMonth: z.number().int().min(1).max(31).default(22),
  fuelPricePerLitre: z.number().finite().min(50).max(250).default(103),
  bikeMileageKmPerLitre: z.number().finite().min(10).max(120).default(45),
  carMileageKmPerLitre: z.number().finite().min(4).max(50).default(15),
  dailyTolls: z.number().finite().min(0).max(1000).default(0),
  monthlyParkingOverride: z.number().finite().min(0).max(15000).nullable().optional(),
  includePropertyParking: z.boolean().default(true),
  metroBaseFare: z.number().finite().min(5).max(100).default(15),
  metroPerKmFare: z.number().finite().min(0.5).max(20).default(2.8),
  metroMaxFare: z.number().finite().min(10).max(200).default(65),
  busBaseFare: z.number().finite().min(5).max(80).default(10),
  busPerKmFare: z.number().finite().min(0.5).max(15).default(1.5),
  busMaxFare: z.number().finite().min(10).max(150).default(45),
  cabBaseFare: z.number().finite().min(10).max(200).default(50),
  cabPerKmFare: z.number().finite().min(5).max(60).default(19),
  cabSurgeMultiplier: z.number().finite().min(0.8).max(3).default(1.15),
  departureHour: z.number().int().min(0).max(23).default(9),
});

export const propertySearchSchema = z.object({
  anchor: anchorSchema.optional(),
  query: z.string().trim().max(160).optional(),
  locality: z.string().trim().max(80).optional(),
  maxBudget: z.number().finite().min(3000).max(300000).optional(),
  budgetType: z.enum(["true_cost", "rent_only"]).default("true_cost"),
  bhk: z.array(z.number().int().min(1).max(4)).max(4).optional(),
  furnishing: z.array(furnishingSchema).max(3).optional(),
  amenities: z.array(z.string().trim().max(40)).max(15).optional(),
  maxCommuteMinutes: z.number().finite().min(5).max(180).optional(),
  mode: transportModeSchema.default("metro"),
  assumptions: costAssumptionsInputSchema.partial().optional(),
  sortBy: z.enum(["best_value", "true_cost", "rent", "commute"]).default("best_value"),
  includeOverBudget: z.boolean().default(false),
  page: z.number().int().min(1).max(50).default(1),
  limit: z.number().int().min(1).max(50).default(12),
  recordHistory: z.boolean().optional(),
});

export const costCalculateSchema = z.object({
  rent: z.number().finite().min(0).max(500000),
  maintenance: z.number().finite().min(0).max(100000).default(0),
  parkingFee: z.number().finite().min(0).max(25000).default(0),
  deposit: z.number().finite().min(0).max(5000000).default(0),
  distanceKm: z.number().finite().min(0).max(150),
  durationMinutes: z.number().finite().min(0).max(360),
  mode: transportModeSchema,
  fareFromApi: z.number().finite().min(0).max(10000).nullable().optional(),
  isRouteEstimated: z.boolean().default(true),
  assumptions: costAssumptionsInputSchema.partial().optional(),
});

export const compareRequestSchema = z.object({
  propertyIds: z.array(z.string().min(1).max(60)).min(2, "Select at least 2 properties").max(4, "Compare up to 4 properties"),
  anchor: anchorSchema.optional(),
  mode: transportModeSchema.default("metro"),
  assumptions: costAssumptionsInputSchema.partial().optional(),
});

export const saveSearchSchema = z.object({
  name: z.string().trim().min(2).max(80),
  anchor: anchorSchema,
  mode: transportModeSchema.default("metro"),
  filters: z.object({
    maxBudget: z.number().finite().min(3000).max(300000).optional(),
    bhk: z.array(z.number().int().min(1).max(4)).optional(),
    furnishing: z.array(furnishingSchema).optional(),
    amenities: z.array(z.string().max(40)).optional(),
    maxCommuteMinutes: z.number().finite().min(5).max(180).optional(),
    locality: z.string().max(80).optional(),
  }),
  assumptions: costAssumptionsInputSchema.partial().optional(),
});
