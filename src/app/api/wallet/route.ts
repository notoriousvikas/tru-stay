import crypto from "node:crypto";
import { NextResponse } from "next/server";
import { requireApiRole } from "@/lib/auth/session";
import { connectDB } from "@/lib/db/mongoose";
import { hasMongoUri } from "@/lib/env";
import { walletMutationSchema } from "@/schemas/wallet-ads";
import { User } from "@/models/User";
import { WalletTransaction } from "@/models/WalletTransaction";
import { isValidObjectId } from "@/lib/utils";
import { recordApiEvent } from "@/lib/telemetry";

export async function GET(request: Request) {
  const auth = await requireApiRole(request, ["owner", "admin"]);
  if (!auth.ok) return auth.response;

  if (!hasMongoUri() || !isValidObjectId(auth.session.sub)) {
    return NextResponse.json({
      balanceINR: 0,
      summary: { totalCredits: 0, totalAdSpend: 0, totalWithdrawals: 0, rentCredits: 0 },
      transactions: [],
    });
  }

  await connectDB();
  const me = await User.findById(auth.session.sub).select("role walletBalanceINR").lean();
  if (!me) return NextResponse.json({ error: "Account not found." }, { status: 404 });

  const filter = me.role === "admin" ? {} : { ownerId: me._id };
  const docs = await WalletTransaction.find(filter).sort({ createdAt: -1 }).limit(100).lean();

  const summary = docs.reduce(
    (acc, t) => {
      if (t.direction === "credit") acc.totalCredits += t.amountINR;
      if (t.type === "rent_credit") acc.rentCredits += t.amountINR;
      if (t.type === "ad_spend") acc.totalAdSpend += t.amountINR;
      if (t.type === "withdrawal") acc.totalWithdrawals += t.amountINR;
      return acc;
    },
    { totalCredits: 0, totalAdSpend: 0, totalWithdrawals: 0, rentCredits: 0 }
  );

  const transactions = docs.map((t) => ({
    id: String(t._id),
    ownerId: String(t.ownerId),
    type: t.type,
    direction: t.direction,
    amountINR: t.amountINR,
    balanceAfterINR: t.balanceAfterINR,
    description: t.description,
    reference: t.reference,
    paymentMethod: t.paymentMethod || null,
    isDemo: t.isDemo,
    createdAt: t.createdAt ? new Date(t.createdAt).toISOString() : new Date().toISOString(),
  }));

  return NextResponse.json({
    balanceINR: Number(me.walletBalanceINR || 0),
    summary,
    transactions,
  });
}

export async function POST(request: Request) {
  const started = Date.now();
  const auth = await requireApiRole(request, ["owner", "admin"]);
  if (!auth.ok) return auth.response;

  if (!hasMongoUri() || !isValidObjectId(auth.session.sub)) {
    return NextResponse.json({ error: "MongoDB Atlas is required for wallet operations." }, { status: 503 });
  }

  const body = await request.json();
  const parsed = walletMutationSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Invalid wallet request.", details: parsed.error.flatten().fieldErrors },
      { status: 400 }
    );
  }

  await connectDB();

  if (parsed.data.action === "topup") {
    const amount = Math.round(parsed.data.amountINR);
    const updated = await User.findByIdAndUpdate(
      auth.session.sub,
      { $inc: { walletBalanceINR: amount } },
      { new: true }
    ).select("walletBalanceINR");

    if (!updated) return NextResponse.json({ error: "Account not found." }, { status: 404 });

    const balanceAfterINR = Number(updated.walletBalanceINR || 0);
    const reference = `TS-TOP-${crypto.randomBytes(4).toString("hex").toUpperCase()}`;
    const methodLabel =
      parsed.data.paymentMethod === "card_demo"
        ? "Card (Demo)"
        : parsed.data.paymentMethod === "netbanking_demo"
          ? "NetBanking (Demo)"
          : "UPI (Demo)";

    const tx = await WalletTransaction.create({
      ownerId: updated._id,
      type: "topup",
      direction: "credit",
      amountINR: amount,
      balanceAfterINR,
      description: `Wallet top-up via ${methodLabel}`,
      reference,
      paymentMethod: parsed.data.paymentMethod,
      isDemo: true,
    });

    recordApiEvent({
      route: "/api/wallet",
      method: "POST",
      statusCode: 201,
      durationMs: Date.now() - started,
      service: "api",
    });

    return NextResponse.json(
      {
        message: `₹${amount.toLocaleString("en-IN")} added to your wallet (Simulated Demo Top-up).`,
        balanceINR: balanceAfterINR,
        transaction: {
          id: String(tx._id),
          type: tx.type,
          direction: tx.direction,
          amountINR: tx.amountINR,
          balanceAfterINR: tx.balanceAfterINR,
          description: tx.description,
          reference: tx.reference,
          isDemo: tx.isDemo,
          createdAt: tx.createdAt,
        },
      },
      { status: 201 }
    );
  }

  // Atomic withdrawal checking sufficient balance
  const amount = Math.round(parsed.data.amountINR);
  const updated = await User.findOneAndUpdate(
    { _id: auth.session.sub, walletBalanceINR: { $gte: amount } },
    { $inc: { walletBalanceINR: -amount } },
    { new: true }
  ).select("walletBalanceINR");

  if (!updated) {
    return NextResponse.json(
      { error: "Insufficient wallet balance for this withdrawal." },
      { status: 400 }
    );
  }

  const balanceAfterINR = Number(updated.walletBalanceINR || 0);
  const reference = `TS-WDR-${crypto.randomBytes(4).toString("hex").toUpperCase()}`;

  const tx = await WalletTransaction.create({
    ownerId: updated._id,
    type: "withdrawal",
    direction: "debit",
    amountINR: amount,
    balanceAfterINR,
    description: `Demo payout to ${parsed.data.bankLabel}`,
    reference,
    paymentMethod: "bank_transfer",
    isDemo: true,
  });

  return NextResponse.json(
    {
      message: `Demo payout of ₹${amount.toLocaleString("en-IN")} initiated to ${parsed.data.bankLabel}.`,
      balanceINR: balanceAfterINR,
      transaction: {
        id: String(tx._id),
        type: tx.type,
        direction: tx.direction,
        amountINR: tx.amountINR,
        balanceAfterINR: tx.balanceAfterINR,
        description: tx.description,
        reference: tx.reference,
        isDemo: tx.isDemo,
        createdAt: tx.createdAt,
      },
    },
    { status: 201 }
  );
}
