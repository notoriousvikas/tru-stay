import { NextResponse } from "next/server";
import { requireApiAuth } from "@/lib/auth/session";
import { connectDB } from "@/lib/db/mongoose";
import { replyTicketSchema, updateTicketSchema } from "@/schemas/payments-help";
import { SupportTicket } from "@/models/SupportTicket";
import { User } from "@/models/User";
import { isValidObjectId } from "@/lib/utils";

function serialize(doc: Record<string, unknown>) {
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

export async function GET(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireApiAuth(request);
  if (!auth.ok) return auth.response;

  const { id } = await context.params;
  if (!isValidObjectId(id)) {
    return NextResponse.json({ error: "Invalid ticket ID." }, { status: 400 });
  }

  await connectDB();
  const doc = await SupportTicket.findById(id).lean();
  if (!doc) return NextResponse.json({ error: "Ticket not found." }, { status: 404 });

  if (auth.session.role !== "admin" && String(doc.creatorId) !== auth.session.sub) {
    return NextResponse.json({ error: "Forbidden." }, { status: 403 });
  }

  return NextResponse.json({ ticket: serialize(doc as unknown as Record<string, unknown>) });
}

export async function POST(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireApiAuth(request);
  if (!auth.ok) return auth.response;

  const { id } = await context.params;
  if (!isValidObjectId(id)) {
    return NextResponse.json({ error: "Invalid ticket ID." }, { status: 400 });
  }

  const body = await request.json();
  const parsed = replyTicketSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Reply cannot be empty.", details: parsed.error.flatten().fieldErrors },
      { status: 400 }
    );
  }

  await connectDB();
  const me = await User.findById(auth.session.sub).select("name role").lean();
  const ticket = await SupportTicket.findById(id);
  if (!me || !ticket) return NextResponse.json({ error: "Ticket not found." }, { status: 404 });

  if (me.role !== "admin" && String(ticket.creatorId) !== String(me._id)) {
    return NextResponse.json({ error: "Forbidden." }, { status: 403 });
  }

  const now = new Date();
  const nextStatus =
    me.role === "admin" && ticket.status === "open"
      ? "in_progress"
      : me.role !== "admin" && (ticket.status === "resolved" || ticket.status === "closed")
        ? "open"
        : ticket.status;

  await SupportTicket.updateOne(
    { _id: ticket._id },
    {
      $push: {
        messages: {
          senderId: me._id,
          senderName: me.name,
          senderRole: me.role,
          body: parsed.data.body,
          createdAt: now,
        },
      },
      $set: {
        status: nextStatus,
        lastActivityAt: now,
        ...(nextStatus === "open" ? { resolvedAt: null } : {}),
      },
    }
  );

  const updated = await SupportTicket.findById(ticket._id).lean();
  return NextResponse.json({
    ticket: updated ? serialize(updated as unknown as Record<string, unknown>) : null,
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
    return NextResponse.json({ error: "Invalid ticket ID." }, { status: 400 });
  }

  const body = await request.json();
  const parsed = updateTicketSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid update payload." }, { status: 400 });
  }

  await connectDB();
  const ticket = await SupportTicket.findById(id);
  if (!ticket) return NextResponse.json({ error: "Ticket not found." }, { status: 404 });

  const isAdmin = auth.session.role === "admin";
  const isOwner = String(ticket.creatorId) === auth.session.sub;
  if (!isAdmin && !isOwner) {
    return NextResponse.json({ error: "Forbidden." }, { status: 403 });
  }

  const updates: Record<string, unknown> = { lastActivityAt: new Date() };
  if (parsed.data.status) {
    if (!isAdmin && !["resolved", "open"].includes(parsed.data.status)) {
      return NextResponse.json({ error: "Only support staff can set this status." }, { status: 403 });
    }
    updates.status = parsed.data.status;
    if (parsed.data.status === "resolved" || parsed.data.status === "closed") {
      updates.resolvedAt = new Date();
    } else {
      updates.resolvedAt = null;
    }
  }
  if (parsed.data.priority) {
    if (!isAdmin) {
      return NextResponse.json({ error: "Only support staff can adjust priority." }, { status: 403 });
    }
    updates.priority = parsed.data.priority;
  }

  await SupportTicket.updateOne({ _id: ticket._id }, { $set: updates });
  const updated = await SupportTicket.findById(ticket._id).lean();
  return NextResponse.json({
    ticket: updated ? serialize(updated as unknown as Record<string, unknown>) : null,
  });
}
