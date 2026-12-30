import crypto from "node:crypto";
import { NextResponse } from "next/server";
import { requireApiAuth } from "@/lib/auth/session";
import { connectDB } from "@/lib/db/mongoose";
import { updateRentPaymentSchema } from "@/schemas/payments-help";
import { RentPayment } from "@/models/RentPayment";
import { User } from "@/models/User";
import { creditOwnerWalletForRent } from "@/lib/wallet/credit-rent";
import { isValidObjectId } from "@/lib/utils";

function canAccessPayment(
  user: { _id: unknown; email: string; role: string },
  payment: { renterId?: unknown; renterEmail: string; ownerId: unknown }
): boolean {
  if (user.role === "admin") return true;
  if (String(payment.ownerId) === String(user._id)) return true;
  if (payment.renterId && String(payment.renterId) === String(user._id)) return true;
  if (payment.renterEmail.toLowerCase() === user.email.toLowerCase()) return true;
  return false;
}

export async function GET(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireApiAuth(request);
  if (!auth.ok) return auth.response;

  const { id } = await context.params;
  if (!isValidObjectId(id)) {
    return NextResponse.json({ error: "Invalid payment ID." }, { status: 400 });
  }

  await connectDB();
  const me = await User.findById(auth.session.sub).select("email role").lean();
  const doc = await RentPayment.findById(id).lean();
  if (!me || !doc) {
    return NextResponse.json({ error: "Payment record not found." }, { status: 404 });
  }
  if (!canAccessPayment(me, doc)) {
    return NextResponse.json({ error: "You do not have access to this receipt." }, { status: 403 });
  }

  return NextResponse.json({
    payment: {
      ...doc,
      id: String(doc._id),
      propertyId: String(doc.propertyId),
      ownerId: String(doc.ownerId),
      renterId: doc.renterId ? String(doc.renterId) : null,
    },
  });
}

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireApiAuth(request);
  if (!auth.ok) return auth.response;

  const { id } = await context.params;
  if (!isValidObjectId(id)) {
    return NextResponse.json({ error: "Invalid payment ID." }, { status: 400 });
  }

  const body = await request.json();
  const parsed = updateRentPaymentSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Invalid payment update.", details: parsed.error.flatten().fieldErrors },
      { status: 400 }
    );
  }

  await connectDB();
  const me = await User.findById(auth.session.sub).select("name email role").lean();
  const payment = await RentPayment.findById(id);
  if (!me || !payment) {
    return NextResponse.json({ error: "Payment record not found." }, { status: 404 });
  }

  if (!canAccessPayment(me, payment)) {
    return NextResponse.json({ error: "Forbidden." }, { status: 403 });
  }

  if (parsed.data.action === "pay_demo") {
    const isRenter =
      (payment.renterId && String(payment.renterId) === String(me._id)) ||
      payment.renterEmail.toLowerCase() === me.email.toLowerCase();
    if (!isRenter && me.role !== "admin") {
      return NextResponse.json(
        { error: "Only the assigned tenant can pay this invoice." },
        { status: 403 }
      );
    }
    if (payment.status === "paid" || payment.status === "cancelled") {
      return NextResponse.json(
        { error: `This invoice is already ${payment.status}.` },
        { status: 400 }
      );
    }

    const now = new Date();
    const paymentRef = `DEMO-RENT-${crypto.randomBytes(5).toString("hex").toUpperCase()}`;
    await RentPayment.updateOne(
      { _id: payment._id },
      {
        $set: {
          status: "paid",
          paymentMethod: parsed.data.paymentMethod,
          paymentRef,
          paidAt: now,
          renterId: me._id,
          renterName: me.name,
          isDemoPayment: true,
          ...(parsed.data.notes ? { notes: parsed.data.notes } : {}),
        },
      }
    );

    const updated = await RentPayment.findById(payment._id).lean();
    await creditOwnerWalletForRent({
      ownerId: payment.ownerId,
      amountINR: payment.totalAmount,
      propertyTitle: payment.propertyTitle,
      receiptNo: payment.receiptNo,
      paymentId: payment._id,
      isDemo: true,
    });
    return NextResponse.json({
      message: "Payment completed (Simulated Demo Gateway — no real money charged).",
      payment: updated ? { ...updated, id: String(updated._id) } : null,
    });
  }

  if (parsed.data.action === "mark_offline_paid") {
    if (String(payment.ownerId) !== String(me._id) && me.role !== "admin") {
      return NextResponse.json(
        { error: "Only the property owner or admin can mark offline rent as received." },
        { status: 403 }
      );
    }
    if (payment.status === "cancelled") {
      return NextResponse.json({ error: "Cannot mark a cancelled invoice as paid." }, { status: 400 });
    }

    const now = new Date();
    const ref =
      parsed.data.paymentRef?.trim() ||
      `OFFLINE-${crypto.randomBytes(4).toString("hex").toUpperCase()}`;

    await RentPayment.updateOne(
      { _id: payment._id },
      {
        $set: {
          status: "paid",
          paymentMethod: parsed.data.paymentMethod,
          paymentRef: ref,
          paidAt: now,
          isDemoPayment: false,
          ...(parsed.data.notes ? { notes: parsed.data.notes } : {}),
        },
      }
    );

    const updated = await RentPayment.findById(payment._id).lean();
    return NextResponse.json({
      message: "Marked as paid (offline record).",
      payment: updated ? { ...updated, id: String(updated._id) } : null,
    });
  }

  // cancel
  if (
    String(payment.ownerId) !== String(me._id) &&
    me.role !== "admin" &&
    !(
      payment.createdByRole === "renter" &&
      String(payment.renterId) === String(me._id)
    )
  ) {
    return NextResponse.json({ error: "Only the invoice creator or admin can cancel it." }, { status: 403 });
  }
  if (payment.status === "paid") {
    return NextResponse.json({ error: "Paid receipts cannot be cancelled. Raise a Help Desk ticket for refunds." }, { status: 400 });
  }

  await RentPayment.updateOne(
    { _id: payment._id },
    {
      $set: {
        status: "cancelled",
        ...(parsed.data.notes ? { notes: parsed.data.notes } : {}),
      },
    }
  );
  const updated = await RentPayment.findById(payment._id).lean();
  return NextResponse.json({
    message: "Invoice cancelled.",
    payment: updated ? { ...updated, id: String(updated._id) } : null,
  });
}
