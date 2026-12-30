import mongoose, { Schema, type Document, type Model } from "mongoose";
import type { FurnishingType, ListingStatus } from "@/lib/constants";

export interface IProperty extends Document {
  ownerId: mongoose.Types.ObjectId;
  ownerName: string;
  title: string;
  description: string;
  address: string;
  locality: string;
  location: {
    type: "Point";
    coordinates: [number, number]; // [longitude, latitude]
  };
  placeId?: string;
  bhk: number;
  areaSqFt: number;
  rent: number;
  maintenance: number;
  parkingFee: number;
  deposit: number;
  furnishing: FurnishingType;
  amenities: string[];
  images: Array<{ url: string; alt: string; credit?: string }>;
  status: ListingStatus;
  rejectionReason?: string;
  reviewedBy?: mongoose.Types.ObjectId;
  reviewedAt?: Date;
  viewsCount: number;
  savesCount: number;
  isDemoData: boolean;
  demoKey?: string;
  availableFrom?: string;
  createdAt: Date;
  updatedAt: Date;
}

const PropertySchema = new Schema<IProperty>(
  {
    ownerId: { type: Schema.Types.ObjectId, ref: "User", required: true, index: true },
    ownerName: { type: String, required: true, trim: true },
    title: { type: String, required: true, trim: true, maxlength: 120 },
    description: { type: String, required: true, trim: true, maxlength: 2000 },
    address: { type: String, required: true, trim: true, maxlength: 260 },
    locality: { type: String, required: true, trim: true, index: true },
    location: {
      type: {
        type: String,
        enum: ["Point"],
        required: true,
        default: "Point",
      },
      coordinates: {
        type: [Number], // [lng, lat]
        required: true,
      },
    },
    placeId: { type: String, trim: true },
    bhk: { type: Number, required: true, min: 1, max: 4, index: true },
    areaSqFt: { type: Number, default: 750, min: 180 },
    rent: { type: Number, required: true, min: 1000, index: true },
    maintenance: { type: Number, default: 0, min: 0 },
    parkingFee: { type: Number, default: 0, min: 0 },
    deposit: { type: Number, default: 0, min: 0 },
    furnishing: {
      type: String,
      enum: ["unfurnished", "semi-furnished", "fully-furnished"],
      required: true,
      index: true,
    },
    amenities: { type: [String], default: [], index: true },
    images: {
      type: [
        {
          url: { type: String, required: true },
          alt: { type: String, required: true },
          credit: { type: String },
        },
      ],
      default: [],
    },
    status: {
      type: String,
      enum: ["draft", "pending", "approved", "rejected", "archived"],
      default: "draft",
      index: true,
    },
    rejectionReason: { type: String, trim: true },
    reviewedBy: { type: Schema.Types.ObjectId, ref: "User" },
    reviewedAt: { type: Date },
    viewsCount: { type: Number, default: 0 },
    savesCount: { type: Number, default: 0 },
    isDemoData: { type: Boolean, default: false },
    demoKey: { type: String, unique: true, sparse: true },
    availableFrom: { type: String },
  },
  { timestamps: true }
);

// 2dsphere index for geospatial queries (longitude first!)
PropertySchema.index({ location: "2dsphere" });
PropertySchema.index({ status: 1, locality: 1, bhk: 1, rent: 1 });
PropertySchema.index({ ownerId: 1, status: 1, createdAt: -1 });

export const Property: Model<IProperty> =
  mongoose.models.Property || mongoose.model<IProperty>("Property", PropertySchema);
