import mongoose, { Schema, type Document, type Model } from "mongoose";

export type WalletTxType = "topup" | "rent_credit" | "ad_spend" | "ad_refund" | "withdrawal";
export type WalletTxDirection = "credit" | "debit";

export interface IWalletTransaction extends Document {
  ownerId: mongoose.Types.ObjectId;
  type: WalletTxType;
  direction: WalletTxDirection;
  amountINR: number;
  balanceAfterINR: number;
  description: string;
  reference: string;
  relatedAdId?: mongoose.Types.ObjectId | null;
  relatedPaymentId?: mongoose.Types.ObjectId | null;
  paymentMethod?: string;
  isDemo: boolean;
  createdAt: Date;
}

const WalletTransactionSchema = new Schema<IWalletTransaction>(
  {
    ownerId: { type: Schema.Types.ObjectId, ref: "User", required: true, index: true },
    type: {
      type: String,
      enum: ["topup", "rent_credit", "ad_spend", "ad_refund", "withdrawal"],
      required: true,
      index: true,
    },
    direction: { type: String, enum: ["credit", "debit"], required: true },
    amountINR: { type: Number, required: true, min: 0 },
    balanceAfterINR: { type: Number, required: true, min: 0 },
    description: { type: String, required: true, trim: true, maxlength: 200 },
    reference: { type: String, required: true, unique: true, index: true },
    relatedAdId: { type: Schema.Types.ObjectId, ref: "AdCampaign", default: null },
    relatedPaymentId: { type: Schema.Types.ObjectId, ref: "RentPayment", default: null },
    paymentMethod: { type: String, trim: true },
    isDemo: { type: Boolean, default: true },
  },
  { timestamps: { createdAt: true, updatedAt: false } }
);

WalletTransactionSchema.index({ ownerId: 1, createdAt: -1 });

export const WalletTransaction: Model<IWalletTransaction> =
  mongoose.models.WalletTransaction ||
  mongoose.model<IWalletTransaction>("WalletTransaction", WalletTransactionSchema);
