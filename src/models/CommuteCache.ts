import mongoose, { Schema, type Document, type Model } from "mongoose";
import type { TransportMode } from "@/lib/constants";

export interface ICommuteCache extends Document {
  cacheKey: string;
  propertyId: string;
  anchorPlaceId: string;
  mode: TransportMode;
  departureHour: number;
  distanceKm: number;
  durationMinutes: number;
  fareFromApi?: number | null;
  fareSource: "google_maps_live" | "demo_estimate";
  routeSummary?: string;
  calculatedAt: Date;
  expiresAt: Date;
}

const CommuteCacheSchema = new Schema<ICommuteCache>({
  cacheKey: { type: String, required: true, unique: true, index: true },
  propertyId: { type: String, required: true, index: true },
  anchorPlaceId: { type: String, required: true },
  mode: {
    type: String,
    enum: ["metro", "bus", "bike", "car", "cab", "walking"],
    required: true,
  },
  departureHour: { type: Number, required: true },
  distanceKm: { type: Number, required: true },
  durationMinutes: { type: Number, required: true },
  fareFromApi: { type: Number, default: null },
  fareSource: { type: String, enum: ["google_maps_live", "demo_estimate"], required: true },
  routeSummary: { type: String },
  calculatedAt: { type: Date, default: Date.now },
  expiresAt: { type: Date, required: true },
});

// TTL expiry index
CommuteCacheSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });

export const CommuteCache: Model<ICommuteCache> =
  mongoose.models.CommuteCache || mongoose.model<ICommuteCache>("CommuteCache", CommuteCacheSchema);
