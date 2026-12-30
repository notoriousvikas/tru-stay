import crypto from "node:crypto";
import { NextResponse } from "next/server";
import { requireApiAuth } from "@/lib/auth/session";
import { connectDB } from "@/lib/db/mongoose";
import { hasMongoUri } from "@/lib/env";
import { createTicketSchema } from "@/schemas/payments-help";
import { SupportTicket } from "@/models/SupportTicket";
import { Property } from "@/models/Property";
import { RentPayment } from "@/models/RentPayment";
import { User } from "@/models/User";
import { isValidObjectId } from "@/lib/utils";
import { recordApiEvent } from "@/lib/telemetry";

function serializeTicket(doc: Record<string, unknown>) {
  const messages = Array.isArray(doc.messages)
    ? doc.messages.map((m: Record<string, unknown>) => ({
        id: String(m._id || ""),
        senderId: String(m.senderId || ""),
        senderName: String(m.senderName || ""),
        senderRole: String(m.senderRole || "renter"),
        body: String(m.body || ""),
        createdAt: m.createdAt ? new Date(String(m.createdAt)).toISOString() : new Date().toISOString(),
      }))
    : [];

  return {
    id: String(doc._id),
    ticketNo: String(doc.ticketNo),
    creatorId: String(doc.creatorId),
    creatorName: String(doc.creatorName),
    creatorEmail: String(doc.creatorEmail),
    creatorRole: String(doc.creatorRole),
    category: String(doc.category),
    priority: String(doc.priority),
    status: String(doc.status),
    subject: String(doc.subject),
    description: String(doc.description),
    relatedPropertyId: doc.relatedPropertyId ? String(doc.relatedPropertyId) : null,
    relatedPropertyTitle: doc.relatedPropertyTitle ? String(doc.relatedPropertyTitle) : "",
    relatedPaymentId: doc.relatedPaymentId ? String(doc.relatedPaymentId) : null,
    relatedReceiptNo: doc.relatedReceiptNo ? String(doc.relatedReceiptNo) : "",
    messages,
    resolvedAt: doc.resolvedAt ? new Date(String(doc.resolvedAt)).toISOString() : null,
    lastActivityAt: doc.lastActivityAt
      ? new Date(String(doc.lastActivityAt)).toISOString()
      : new Date().toISOString(),
    createdAt: doc.createdAt ? new Date(String(doc.createdAt)).toISOString() : new Date().toISOString(),
  };
}

export async function GET(request: Request) {
  const auth = await requireApiAuth(request);
  if (!auth.ok) return auth.response;

  if (!hasMongoUri() || !isValidObjectId(auth.session.sub)) {
    return NextResponse.json({
      tickets: [],
      summary: { open: 0, inProgress: 0, resolved: 0, urgent: 0 },
    });
  }

  await connectDB();
  const me = await User.findById(auth.session.sub).select("role").lean();
  if (!me) return NextResponse.json({ error: "Account not found." }, { status: 404 });

  const { searchParams } = new URL(request.url);
  const statusFilter = searchParams.get("status") || "all";
  const roleFilter = searchParams.get("role") || "all";

  const baseFilter: Record<string, unknown> =
    me.role === "admin" ? {} : { creatorId: auth.session.sub };

  const docs = await SupportTicket.find(baseFilter).sort({ lastActivityAt: -1 }).limit(150).lean();
  const all = docs.map((d) => serializeTicket(d as unknown as Record<string, unknown>));

  const summary = all.reduce(
    (acc, t) => {
      if (t.status === "open") acc.open += 1;
      if (t.status === "in_progress") acc.inProgress += 1;
      if (t.status === "resolved" || t.status === "closed") acc.resolved += 1;
      if (t.priority === "urgent" && t.status !== "resolved" && t.status !== "closed") {
        acc.urgent += 1;
      }
      return acc;
    },
    { open: 0, inProgress: 0, resolved: 0, urgent: 0 }
  );

  const tickets = all.filter((t) => {
    if (statusFilter !== "all" && t.status !== statusFilter) return false;
    if (me.role === "admin" && roleFilter !== "all" && t.creatorRole !== roleFilter) return false;
    return true;
  });

  return NextResponse.json({ tickets, summary });
}

export async function POST(request: Request) {
  const started = Date.now();
  const auth = await requireApiAuth(request);
  if (!auth.ok) return auth.response;

  if (!hasMongoUri() || !isValidObjectId(auth.session.sub)) {
    return NextResponse.json({ error: "MongoDB Atlas is required for Help Desk." }, { status: 503 });
  }

  const body = await request.json();
  const parsed = createTicketSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Please check your support request.", details: parsed.error.flatten().fieldErrors },
      { status: 400 }
    );
  }

  await connectDB();
  const me = await User.findById(auth.session.sub).select("name email role").lean();
  if (!me) return NextResponse.json({ error: "Account not found." }, { status: 404 });

  let relatedPropertyId: string | null = null;
  let relatedPropertyTitle = "";
  if (parsed.data.relatedPropertyId && isValidObjectId(parsed.data.relatedPropertyId)) {
    const prop = await Property.findById(parsed.data.relatedPropertyId).select("title").lean();
    if (prop) {
      relatedPropertyId = String(prop._id);
      relatedPropertyTitle = prop.title;
    }
  }

  let relatedPaymentId: string | null = null;
  let relatedReceiptNo = parsed.data.relatedReceiptNo || "";
  if (parsed.data.relatedPaymentId && isValidObjectId(parsed.data.relatedPaymentId)) {
    const pmt = await RentPayment.findById(parsed.data.relatedPaymentId).select("receiptNo").lean();
    if (pmt) {
      relatedPaymentId = String(pmt._id);
      relatedReceiptNo = pmt.receiptNo;
    }
  }

  const ticketNo = `TS-HELP-${crypto.randomBytes(2).toString("hex").toUpperCase()}${String(
    Date.now()
  ).slice(-2)}`;
  const now = new Date();
  const creatorRole = me.role === "owner" ? "owner" : "renter";

  const doc = await SupportTicket.create({
    ticketNo,
    creatorId: me._id,
    creatorName: me.name,
    creatorEmail: me.email,
    creatorRole,
    category: parsed.data.category,
    priority: parsed.data.priority,
    status: "open",
    subject: parsed.data.subject,
    description: parsed.data.description,
    relatedPropertyId,
    relatedPropertyTitle,
    relatedPaymentId,
    relatedReceiptNo,
    messages: [
      {
        senderId: me._id,
        senderName: me.name,
        senderRole: creatorRole,
        body: parsed.data.description,
        createdAt: now,
      },
    ],
    lastActivityAt: now,
  });

  recordApiEvent({
    route: "/api/support/tickets",
    method: "POST",
    statusCode: 201,
    durationMs: Date.now() - started,
    service: "api",
  });

  return NextResponse.json(
    {
      message: `Support ticket ${ticketNo} submitted. Our team will respond shortly.`,
      ticket: serializeTicket(doc.toObject() as unknown as Record<string, unknown>),
    },
    { status: 201 }
  );
}
