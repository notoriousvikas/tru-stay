import mongoose, { Schema, type Document, type Model } from "mongoose";
import type { TransportMode } from "@/lib/constants";

export interface ISavedSearch extends Document {
  userId: mongoose.Types.ObjectId;
  name: string;
  anchor: {
    placeId: string;
    label: string;
    lat: number;
    lng: number;
  };
  mode: TransportMode;
  filters: Record<string, unknown>;
  assumptions: Record<string, unknown>;
  createdAt: Date;
}

const SavedSearchSchema = new Schema<ISavedSearch>(
  {
    userId: { type: Schema.Types.ObjectId, ref: "User", required: true, index: true },
    name: { type: String, required: true, trim: true, maxlength: 80 },
    anchor: {
      placeId: { type: String, required: true },
      label: { type: String, required: true },
      lat: { type: Number, required: true },
      lng: { type: Number, required: true },
    },
    mode: {
      type: String,
      enum: ["metro", "bus", "bike", "car", "cab", "walking"],
      default: "metro",
    },
    filters: { type: Schema.Types.Mixed, default: {} },
    assumptions: { type: Schema.Types.Mixed, default: {} },
  },
  { timestamps: { createdAt: true, updatedAt: false } }
);

SavedSearchSchema.index({ userId: 1, createdAt: -1 });

export const SavedSearch: Model<ISavedSearch> =
  mongoose.models.SavedSearch || mongoose.model<ISavedSearch>("SavedSearch", SavedSearchSchema);
