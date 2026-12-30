import mongoose, { Schema, type Document, type Model } from "mongoose";
import type { SubscriptionPlanId } from "./User";

export interface ISubscriptionOrder extends Document {
  userId: mongoose.Types.ObjectId;
  userEmail: string;
  userRole: "renter" | "owner" | "admin";
  plan: Exclude<SubscriptionPlanId, "free">;
  billingCycle: "monthly" | "yearly";
  amountINR: number;
  paymentMethod: "upi_demo" | "card_demo" | "netbanking_demo";
  paymentRef: string;
  status: "paid_demo" | "cancelled";
  startedAt: Date;
  expiresAt: Date;
  createdAt: Date;
}

const SubscriptionOrderSchema = new Schema<ISubscriptionOrder>(
  {
    userId: { type: Schema.Types.ObjectId, ref: "User", required: true, index: true },
    userEmail: { type: String, required: true },
    userRole: { type: String, enum: ["renter", "owner", "admin"], required: true },
    plan: { type: String, enum: ["plus", "pro", "owner_pro"], required: true },
    billingCycle: { type: String, enum: ["monthly", "yearly"], required: true },
    amountINR: { type: Number, required: true, min: 0 },
    paymentMethod: {
      type: String,
      enum: ["upi_demo", "card_demo", "netbanking_demo"],
      required: true,
    },
    paymentRef: { type: String, required: true, unique: true },
    status: { type: String, enum: ["paid_demo", "cancelled"], default: "paid_demo" },
    startedAt: { type: Date, required: true },
    expiresAt: { type: Date, required: true },
  },
  { timestamps: { createdAt: true, updatedAt: false } }
);

SubscriptionOrderSchema.index({ userId: 1, createdAt: -1 });

export const SubscriptionOrder: Model<ISubscriptionOrder> =
  mongoose.models.SubscriptionOrder ||
  mongoose.model<ISubscriptionOrder>("SubscriptionOrder", SubscriptionOrderSchema);
