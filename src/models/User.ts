import mongoose, { Schema, type Document, type Model } from "mongoose";
import type { FurnishingType, TransportMode, UserRole } from "@/lib/constants";

export type SubscriptionPlanId = "free" | "plus" | "pro" | "owner_pro";
export type SubscriptionStatus = "inactive" | "active" | "cancelled" | "expired";

export interface IUserSubscription {
  plan: SubscriptionPlanId;
  status: SubscriptionStatus;
  billingCycle?: "monthly" | "yearly";
  startedAt?: Date | null;
  expiresAt?: Date | null;
  lastPaymentRef?: string;
  isDemoPayment?: boolean;
}

export interface IUserPreferences {
  anchor?: {
    placeId: string;
    label: string;
    lat: number;
    lng: number;
  };
  maxTrueMonthlyBudget?: number;
  maxCommuteMinutes?: number;
  preferredBhk?: number[];
  preferredFurnishing?: FurnishingType[];
  preferredAmenities?: string[];
  transportMode?: TransportMode;
  commutingDaysPerMonth?: number;
  fuelPricePerLitre?: number;
  bikeMileageKmPerLitre?: number;
  carMileageKmPerLitre?: number;
  dailyTolls?: number;
  monthlyParkingOverride?: number | null;
}

export interface IUser extends Document {
  name: string;
  email: string;
  passwordHash: string;
  role: UserRole;
  phone?: string;
  isActive: boolean;
  isDemoAccount: boolean;
  walletBalanceINR: number;
  subscription: IUserSubscription;
  preferences: IUserPreferences;
  recentlyViewedPropertyIds: string[];
  createdAt: Date;
  updatedAt: Date;
}

const SubscriptionSchema = new Schema<IUserSubscription>(
  {
    plan: {
      type: String,
      enum: ["free", "plus", "pro", "owner_pro"],
      default: "free",
    },
    status: {
      type: String,
      enum: ["inactive", "active", "cancelled", "expired"],
      default: "inactive",
    },
    billingCycle: { type: String, enum: ["monthly", "yearly"] },
    startedAt: { type: Date, default: null },
    expiresAt: { type: Date, default: null },
    lastPaymentRef: { type: String },
    isDemoPayment: { type: Boolean, default: true },
  },
  { _id: false }
);

const PreferencesSchema = new Schema<IUserPreferences>(
  {
    anchor: {
      placeId: String,
      label: String,
      lat: Number,
      lng: Number,
    },
    maxTrueMonthlyBudget: Number,
    maxCommuteMinutes: Number,
    preferredBhk: [Number],
    preferredFurnishing: [{ type: String, enum: ["unfurnished", "semi-furnished", "fully-furnished"] }],
    preferredAmenities: [String],
    transportMode: {
      type: String,
      enum: ["metro", "bus", "bike", "car", "cab", "walking"],
      default: "metro",
    },
    commutingDaysPerMonth: { type: Number, default: 22 },
    fuelPricePerLitre: { type: Number, default: 103 },
    bikeMileageKmPerLitre: { type: Number, default: 45 },
    carMileageKmPerLitre: { type: Number, default: 15 },
    dailyTolls: { type: Number, default: 0 },
    monthlyParkingOverride: { type: Number, default: null },
  },
  { _id: false }
);

const UserSchema = new Schema<IUser>(
  {
    name: { type: String, required: true, trim: true, maxlength: 80 },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true, index: true },
    passwordHash: { type: String, required: true },
    role: { type: String, enum: ["renter", "owner", "admin"], default: "renter", index: true },
    phone: { type: String, trim: true },
    isActive: { type: Boolean, default: true, index: true },
    isDemoAccount: { type: Boolean, default: false },
    walletBalanceINR: { type: Number, default: 0, min: 0 },
    subscription: { type: SubscriptionSchema, default: () => ({ plan: "free", status: "inactive" }) },
    preferences: { type: PreferencesSchema, default: () => ({}) },
    recentlyViewedPropertyIds: { type: [String], default: [] },
  },
  { timestamps: true }
);

// In Next.js dev hot reload, replace a stale cached User model if new schema paths are missing
const existingUserModel = mongoose.models.User as Model<IUser> | undefined;
if (
  existingUserModel &&
  (!existingUserModel.schema.path("subscription") || !existingUserModel.schema.path("walletBalanceINR"))
) {
  mongoose.deleteModel("User");
}

export const User: Model<IUser> = mongoose.models.User || mongoose.model<IUser>("User", UserSchema);
