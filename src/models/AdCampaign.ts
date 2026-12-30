import mongoose, { Schema, type Document, type Model } from "mongoose";

export type AdPackageId = "boost_3d" | "boost_7d" | "boost_14d" | "boost_30d";
export type AdPlacement = "search_top" | "home_featured" | "both";
export type AdStatus = "active" | "paused" | "ended" | "cancelled";

export interface IAdCampaign extends Document {
  ownerId: mongoose.Types.ObjectId;
  ownerName: string;
  propertyId: mongoose.Types.ObjectId;
  propertyTitle: string;
  propertyLocality: string;
  propertyRent: number;
  propertyImage: string;
  headline: string;
  packageId: AdPackageId;
  packageName: string;
  durationDays: number;
  costINR: number;
  placement: AdPlacement;
  status: AdStatus;
  impressions: number;
  clicks: number;
  startsAt: Date;
  endsAt: Date;
  createdAt: Date;
  updatedAt: Date;
}

const AdCampaignSchema = new Schema<IAdCampaign>(
  {
    ownerId: { type: Schema.Types.ObjectId, ref: "User", required: true, index: true },
    ownerName: { type: String, required: true, trim: true },
    propertyId: { type: Schema.Types.ObjectId, ref: "Property", required: true, index: true },
    propertyTitle: { type: String, required: true, trim: true },
    propertyLocality: { type: String, required: true, trim: true },
    propertyRent: { type: Number, required: true, min: 0 },
    propertyImage: { type: String, default: "/images/properties/living-modern-1.jpg" },
    headline: { type: String, default: "", trim: true, maxlength: 80 },
    packageId: {
      type: String,
      enum: ["boost_3d", "boost_7d", "boost_14d", "boost_30d"],
      required: true,
    },
    packageName: { type: String, required: true, trim: true },
    durationDays: { type: Number, required: true, min: 1 },
    costINR: { type: Number, required: true, min: 0 },
    placement: {
      type: String,
      enum: ["search_top", "home_featured", "both"],
      default: "both",
    },
    status: {
      type: String,
      enum: ["active", "paused", "ended", "cancelled"],
      default: "active",
      index: true,
    },
    impressions: { type: Number, default: 0, min: 0 },
    clicks: { type: Number, default: 0, min: 0 },
    startsAt: { type: Date, required: true },
    endsAt: { type: Date, required: true, index: true },
  },
  { timestamps: true }
);

AdCampaignSchema.index({ status: 1, endsAt: 1 });
AdCampaignSchema.index({ ownerId: 1, createdAt: -1 });

export const AdCampaign: Model<IAdCampaign> =
  mongoose.models.AdCampaign || mongoose.model<IAdCampaign>("AdCampaign", AdCampaignSchema);
