import crypto from "node:crypto";
import type mongoose from "mongoose";
import { User } from "@/models/User";
import { WalletTransaction } from "@/models/WalletTransaction";

export async function creditOwnerWalletForRent(params: {
  ownerId: mongoose.Types.ObjectId | string;
  amountINR: number;
  propertyTitle: string;
  receiptNo: string;
  paymentId: mongoose.Types.ObjectId | string;
  isDemo: boolean;
}) {
  const amount = Math.round(params.amountINR);
  if (amount <= 0) return;

  const updatedOwner = await User.findByIdAndUpdate(
    params.ownerId,
    { $inc: { walletBalanceINR: amount } },
    { new: true }
  ).select("walletBalanceINR");

  if (!updatedOwner) return;

  const balanceAfterINR = Number(updatedOwner.walletBalanceINR || 0);
  const reference = `TS-RC-${crypto.randomBytes(4).toString("hex").toUpperCase()}`;

  await WalletTransaction.create({
    ownerId: updatedOwner._id,
    type: "rent_credit",
    direction: "credit",
    amountINR: amount,
    balanceAfterINR,
    description: `Rent received: ${params.propertyTitle} (${params.receiptNo})`,
    reference,
    relatedPaymentId: params.paymentId,
    isDemo: params.isDemo,
  });
}
