import mongoose, { Schema, type Document, type Model } from "mongoose";

export type RentPaymentStatus = "pending" | "paid" | "overdue" | "cancelled";
export type RentPaymentMethod =
  | "upi_demo"
  | "card_demo"
  | "netbanking_demo"
  | "offline_cash"
  | "bank_transfer";

export interface IRentPayment extends Document {
  receiptNo: string;
  propertyId: mongoose.Types.ObjectId;
  propertyTitle: string;
  propertyLocality: string;
  propertyAddress: string;
  propertyImage: string;
  ownerId: mongoose.Types.ObjectId;
  ownerName: string;
  ownerEmail: string;
  renterId: mongoose.Types.ObjectId | null;
  renterName: string;
  renterEmail: string;
  billingMonth: string; // YYYY-MM
  rentAmount: number;
  maintenanceAmount: number;
  parkingAmount: number;
  depositAmount: number;
  totalAmount: number;
  dueDate: Date;
  status: RentPaymentStatus;
  paymentMethod?: RentPaymentMethod;
  paymentRef?: string;
  paidAt?: Date | null;
  notes?: string;
  isDemoPayment: boolean;
  createdByRole: "renter" | "owner" | "admin";
  createdAt: Date;
  updatedAt: Date;
}

const RentPaymentSchema = new Schema<IRentPayment>(
  {
    receiptNo: { type: String, required: true, unique: true, index: true },
    propertyId: { type: Schema.Types.ObjectId, ref: "Property", required: true, index: true },
    propertyTitle: { type: String, required: true, trim: true },
    propertyLocality: { type: String, required: true, trim: true },
    propertyAddress: { type: String, default: "", trim: true },
    propertyImage: { type: String, default: "/images/properties/living-modern-1.jpg" },
    ownerId: { type: Schema.Types.ObjectId, ref: "User", required: true, index: true },
    ownerName: { type: String, required: true, trim: true },
    ownerEmail: { type: String, required: true, lowercase: true, trim: true },
    renterId: { type: Schema.Types.ObjectId, ref: "User", default: null, index: true },
    renterName: { type: String, required: true, trim: true },
    renterEmail: { type: String, required: true, lowercase: true, trim: true, index: true },
    billingMonth: { type: String, required: true, match: /^\d{4}-\d{2}$/, index: true },
    rentAmount: { type: Number, required: true, min: 0 },
    maintenanceAmount: { type: Number, default: 0, min: 0 },
    parkingAmount: { type: Number, default: 0, min: 0 },
    depositAmount: { type: Number, default: 0, min: 0 },
    totalAmount: { type: Number, required: true, min: 0 },
    dueDate: { type: Date, required: true },
    status: {
      type: String,
      enum: ["pending", "paid", "overdue", "cancelled"],
      default: "pending",
      index: true,
    },
    paymentMethod: {
      type: String,
      enum: ["upi_demo", "card_demo", "netbanking_demo", "offline_cash", "bank_transfer"],
    },
    paymentRef: { type: String, trim: true },
    paidAt: { type: Date, default: null },
    notes: { type: String, trim: true, maxlength: 500 },
    isDemoPayment: { type: Boolean, default: true },
    createdByRole: { type: String, enum: ["renter", "owner", "admin"], required: true },
  },
  { timestamps: true }
);

RentPaymentSchema.index({ renterId: 1, createdAt: -1 });
RentPaymentSchema.index({ ownerId: 1, createdAt: -1 });
RentPaymentSchema.index({ renterEmail: 1, status: 1 });

export const RentPayment: Model<IRentPayment> =
  mongoose.models.RentPayment ||
  mongoose.model<IRentPayment>("RentPayment", RentPaymentSchema);
