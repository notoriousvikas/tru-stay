import crypto from "node:crypto";
import { NextResponse } from "next/server";
import { requireApiAuth } from "@/lib/auth/session";
import { connectDB } from "@/lib/db/mongoose";
import { hasMongoUri } from "@/lib/env";
import { createRentPaymentSchema } from "@/schemas/payments-help";
import { RentPayment } from "@/models/RentPayment";
import { Property } from "@/models/Property";
import { User } from "@/models/User";
import { creditOwnerWalletForRent } from "@/lib/wallet/credit-rent";
import { isValidObjectId } from "@/lib/utils";
import { recordApiEvent } from "@/lib/telemetry";

function serializePayment(doc: Record<string, unknown>) {
  const dueDate = doc.dueDate ? new Date(String(doc.dueDate)) : null;
  const rawStatus = String(doc.status || "pending");
  const isPastDue =
    rawStatus === "pending" && dueDate !== null && dueDate.getTime() < Date.now() - 86400000;
  return {
    id: String(doc._id),
    receiptNo: String(doc.receiptNo),
    propertyId: String(doc.propertyId),
    propertyTitle: String(doc.propertyTitle),
    propertyLocality: String(doc.propertyLocality),
    propertyAddress: String(doc.propertyAddress || ""),
    propertyImage: String(doc.propertyImage || "/images/properties/living-modern-1.jpg"),
    ownerId: String(doc.ownerId),
    ownerName: String(doc.ownerName),
    ownerEmail: String(doc.ownerEmail),
    renterId: doc.renterId ? String(doc.renterId) : null,
    renterName: String(doc.renterName),
    renterEmail: String(doc.renterEmail),
    billingMonth: String(doc.billingMonth),
    rentAmount: Number(doc.rentAmount || 0),
    maintenanceAmount: Number(doc.maintenanceAmount || 0),
    parkingAmount: Number(doc.parkingAmount || 0),
    depositAmount: Number(doc.depositAmount || 0),
    totalAmount: Number(doc.totalAmount || 0),
    dueDate: dueDate ? dueDate.toISOString() : null,
    status: isPastDue ? "overdue" : rawStatus,
    paymentMethod: doc.paymentMethod ? String(doc.paymentMethod) : null,
    paymentRef: doc.paymentRef ? String(doc.paymentRef) : null,
    paidAt: doc.paidAt ? new Date(String(doc.paidAt)).toISOString() : null,
    notes: doc.notes ? String(doc.notes) : "",
    isDemoPayment: Boolean(doc.isDemoPayment),
    createdByRole: String(doc.createdByRole || "renter"),
    createdAt: doc.createdAt ? new Date(String(doc.createdAt)).toISOString() : new Date().toISOString(),
  };
}

export async function GET(request: Request) {
  const auth = await requireApiAuth(request);
  if (!auth.ok) return auth.response;

  if (!hasMongoUri() || !isValidObjectId(auth.session.sub)) {
    return NextResponse.json({
      payments: [],
      properties: [],
      summary: { paidThisMonth: 0, pendingAmount: 0, totalPaid: 0, receiptCount: 0, overdueCount: 0 },
    });
  }

  await connectDB();
  const me = await User.findById(auth.session.sub).select("name email role").lean();
  if (!me) {
    return NextResponse.json({ error: "Account not found." }, { status: 404 });
  }

  const { searchParams } = new URL(request.url);
  const statusFilter = searchParams.get("status") || "all";
  const requestedPropertyId = searchParams.get("propertyId") || "";

  let filter: Record<string, unknown> = {};
  if (me.role === "renter") {
    filter = {
      $or: [{ renterId: me._id }, { renterEmail: me.email.toLowerCase() }],
    };
  } else if (me.role === "owner") {
    filter = { ownerId: me._id };
  }

  const docs = await RentPayment.find(filter).sort({ createdAt: -1 }).limit(120).lean();
  const allSerialized = docs.map((d) => serializePayment(d as unknown as Record<string, unknown>));

  const now = new Date();
  const currentMonth = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`;

  const summary = allSerialized.reduce(
    (acc, p) => {
      if (p.status === "paid") {
        acc.totalPaid += p.totalAmount;
        acc.receiptCount += 1;
        if (p.billingMonth === currentMonth) acc.paidThisMonth += p.totalAmount;
      } else if (p.status === "pending" || p.status === "overdue") {
        acc.pendingAmount += p.totalAmount;
        if (p.status === "overdue") acc.overdueCount += 1;
      }
      return acc;
    },
    { paidThisMonth: 0, pendingAmount: 0, totalPaid: 0, receiptCount: 0, overdueCount: 0 }
  );

  const payments =
    statusFilter === "all"
      ? allSerialized
      : allSerialized.filter((p) => p.status === statusFilter);

  // Supply selectable properties for "Pay Rent" (renter: approved homes) or "Create Invoice" (owner: own listings)
  let propertyOptions: Array<{
    id: string;
    title: string;
    locality: string;
    rent: number;
    maintenance: number;
    parkingFee: number;
    deposit: number;
    ownerName: string;
    image: string;
  }> = [];

  if (me.role === "owner") {
    const owned = await Property.find({ ownerId: me._id, status: { $ne: "archived" } })
      .sort({ createdAt: -1 })
      .select("title locality rent maintenance parkingFee deposit ownerName images")
      .limit(50)
      .lean();
    propertyOptions = owned.map((p) => ({
      id: String(p._id),
      title: p.title,
      locality: p.locality,
      rent: p.rent,
      maintenance: p.maintenance || 0,
      parkingFee: p.parkingFee || 0,
      deposit: p.deposit || 0,
      ownerName: p.ownerName || me.name,
      image: p.images?.[0]?.url || "/images/properties/living-modern-1.jpg",
    }));
  } else {
    const approved = await Property.find({ status: "approved" })
      .sort({ rent: 1 })
      .select("title locality rent maintenance parkingFee deposit ownerName images")
      .limit(50)
      .lean();
    propertyOptions = approved.map((p) => ({
      id: String(p._id),
      title: p.title,
      locality: p.locality,
      rent: p.rent,
      maintenance: p.maintenance || 0,
      parkingFee: p.parkingFee || 0,
      deposit: p.deposit || 0,
      ownerName: p.ownerName || "Property Owner",
      image: p.images?.[0]?.url || "/images/properties/living-modern-1.jpg",
    }));

    // Ensure deep-linked ?propertyId= is always selectable even if beyond top 50
    if (
      requestedPropertyId &&
      isValidObjectId(requestedPropertyId) &&
      !propertyOptions.some((o) => o.id === requestedPropertyId)
    ) {
      const extra = await Property.findOne({ _id: requestedPropertyId, status: "approved" })
        .select("title locality rent maintenance parkingFee deposit ownerName images")
        .lean();
      if (extra) {
        propertyOptions.unshift({
          id: String(extra._id),
          title: extra.title,
          locality: extra.locality,
          rent: extra.rent,
          maintenance: extra.maintenance || 0,
          parkingFee: extra.parkingFee || 0,
          deposit: extra.deposit || 0,
          ownerName: extra.ownerName || "Property Owner",
          image: extra.images?.[0]?.url || "/images/properties/living-modern-1.jpg",
        });
      }
    }
  }

  return NextResponse.json({ payments, summary, properties: propertyOptions });
}

export async function POST(request: Request) {
  const started = Date.now();
  const auth = await requireApiAuth(request);
  if (!auth.ok) return auth.response;

  if (!hasMongoUri() || !isValidObjectId(auth.session.sub)) {
    return NextResponse.json({ error: "MongoDB Atlas is required for rent payments." }, { status: 503 });
  }

  const body = await request.json();
  const parsed = createRentPaymentSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Please check the payment details.", details: parsed.error.flatten().fieldErrors },
      { status: 400 }
    );
  }

  if (!isValidObjectId(parsed.data.propertyId)) {
    return NextResponse.json({ error: "Invalid property ID." }, { status: 400 });
  }

  await connectDB();
  const me = await User.findById(auth.session.sub).select("name email role").lean();
  if (!me) {
    return NextResponse.json({ error: "Account not found." }, { status: 404 });
  }

  const property = await Property.findById(parsed.data.propertyId).lean();
  if (!property) {
    return NextResponse.json({ error: "Property not found." }, { status: 404 });
  }

  const owner = await User.findById(property.ownerId).select("name email").lean();
  const ownerEmail = owner?.email || "owner@truestay.demo";
  const ownerName = property.ownerName || owner?.name || "Property Owner";

  // Owner creating a rent request / invoice
  if (me.role === "owner") {
    if (String(property.ownerId) !== String(me._id)) {
      return NextResponse.json(
        { error: "You can only create rent invoices for your own listings." },
        { status: 403 }
      );
    }
    if (!parsed.data.renterEmail) {
      return NextResponse.json(
        { error: "Please enter the tenant's email address." },
        { status: 400 }
      );
    }

    const renterEmail = parsed.data.renterEmail.toLowerCase();
    const matchedRenter = await User.findOne({ email: renterEmail }).select("_id name email").lean();

    const rentAmount = Math.round(parsed.data.rentAmount ?? property.rent);
    const maintenanceAmount = Math.round(parsed.data.maintenanceAmount ?? (property.maintenance || 0));
    const parkingAmount = Math.round(parsed.data.parkingAmount ?? 0);
    const depositAmount = parsed.data.includeDeposit
      ? Math.round(parsed.data.depositAmount ?? (property.deposit || 0))
      : 0;
    const totalAmount = rentAmount + maintenanceAmount + parkingAmount + depositAmount;

    if (totalAmount <= 0) {
      return NextResponse.json({ error: "Total invoice amount must be greater than ₹0." }, { status: 400 });
    }

    const dueDate = parsed.data.dueDate
      ? new Date(parsed.data.dueDate)
      : new Date(Date.now() + 5 * 24 * 60 * 60 * 1000);

    const receiptNo = `TS-RENT-${parsed.data.billingMonth.replace("-", "")}-${crypto
      .randomBytes(3)
      .toString("hex")
      .toUpperCase()}`;

    const doc = await RentPayment.create({
      receiptNo,
      propertyId: property._id,
      propertyTitle: property.title,
      propertyLocality: property.locality,
      propertyAddress: property.address || "",
      propertyImage: property.images?.[0]?.url || "/images/properties/living-modern-1.jpg",
      ownerId: property.ownerId,
      ownerName,
      ownerEmail,
      renterId: matchedRenter?._id ?? null,
      renterName: parsed.data.renterName || matchedRenter?.name || renterEmail.split("@")[0],
      renterEmail,
      billingMonth: parsed.data.billingMonth,
      rentAmount,
      maintenanceAmount,
      parkingAmount,
      depositAmount,
      totalAmount,
      dueDate: Number.isNaN(dueDate.getTime()) ? new Date(Date.now() + 5 * 86400000) : dueDate,
      status: "pending",
      notes: parsed.data.notes || "",
      isDemoPayment: true,
      createdByRole: "owner",
    });

    recordApiEvent({
      route: "/api/payments",
      method: "POST",
      statusCode: 201,
      durationMs: Date.now() - started,
      service: "api",
    });

    return NextResponse.json(
      {
        message: "Rent request sent to tenant.",
        payment: serializePayment(doc.toObject() as unknown as Record<string, unknown>),
      },
      { status: 201 }
    );
  }

  // Renter creating & paying rent directly for an approved property
  if (property.status !== "approved") {
    return NextResponse.json({ error: "Only approved properties accept rent payments." }, { status: 400 });
  }

  const rentAmount = Math.round(property.rent);
  const maintenanceAmount = Math.round(property.maintenance || 0);
  const parkingAmount = Math.round(parsed.data.parkingAmount ?? 0);
  const depositAmount = parsed.data.includeDeposit ? Math.round(property.deposit || 0) : 0;
  const totalAmount = rentAmount + maintenanceAmount + parkingAmount + depositAmount;

  const payNow = parsed.data.payNow !== false;
  const method = parsed.data.paymentMethod || "upi_demo";
  const now = new Date();
  const receiptNo = `TS-RENT-${parsed.data.billingMonth.replace("-", "")}-${crypto
    .randomBytes(3)
    .toString("hex")
    .toUpperCase()}`;
  const paymentRef = payNow
    ? `DEMO-RENT-${crypto.randomBytes(5).toString("hex").toUpperCase()}`
    : undefined;

  const doc = await RentPayment.create({
    receiptNo,
    propertyId: property._id,
    propertyTitle: property.title,
    propertyLocality: property.locality,
    propertyAddress: property.address || "",
    propertyImage: property.images?.[0]?.url || "/images/properties/living-modern-1.jpg",
    ownerId: property.ownerId,
    ownerName,
    ownerEmail,
    renterId: me._id,
    renterName: me.name,
    renterEmail: me.email.toLowerCase(),
    billingMonth: parsed.data.billingMonth,
    rentAmount,
    maintenanceAmount,
    parkingAmount,
    depositAmount,
    totalAmount,
    dueDate: now,
    status: payNow ? "paid" : "pending",
    paymentMethod: payNow ? method : undefined,
    paymentRef,
    paidAt: payNow ? now : null,
    notes: parsed.data.notes || "",
    isDemoPayment: true,
    createdByRole: me.role === "admin" ? "admin" : "renter",
  });

  if (payNow) {
    await creditOwnerWalletForRent({
      ownerId: property.ownerId,
      amountINR: totalAmount,
      propertyTitle: property.title,
      receiptNo,
      paymentId: doc._id,
      isDemo: true,
    });
  }

  recordApiEvent({
    route: "/api/payments",
    method: "POST",
    statusCode: 201,
    durationMs: Date.now() - started,
    service: "api",
  });

  return NextResponse.json(
    {
      message: payNow
        ? `Rent payment of ₹${totalAmount.toLocaleString("en-IN")} recorded (Simulated Demo Gateway — no real money charged).`
        : "Rent record created as pending.",
      payment: serializePayment(doc.toObject() as unknown as Record<string, unknown>),
    },
    { status: 201 }
  );
}
