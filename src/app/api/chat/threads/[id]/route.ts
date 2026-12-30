import { NextResponse } from "next/server";
import { requireApiAuth } from "@/lib/auth/session";
import { connectDB } from "@/lib/db/mongoose";
import { requireActiveSubscription } from "@/lib/subscription/guard";
import { ChatThread } from "@/models/ChatThread";
import { ChatMessage } from "@/models/ChatMessage";
import { isValidObjectId } from "@/lib/utils";

export async function GET(request: Request, context: { params: Promise<{ id: string }> }) {
  const auth = await requireApiAuth(request);
  if (!auth.ok) return auth.response;

  // Hard server-side subscription gate
  if (auth.session.role !== "admin") {
    const subCheck = await requireActiveSubscription(auth.session);
    if (!subCheck.ok) return subCheck.response;
  }

  const { id } = await context.params;
  if (!isValidObjectId(id)) {
    return NextResponse.json({ error: "Chat thread not found." }, { status: 404 });
  }

  await connectDB();
  const thread = await ChatThread.findById(id).lean();
  if (!thread) {
    return NextResponse.json({ error: "Chat thread not found." }, { status: 404 });
  }

  const isRenter = String(thread.renterId) === auth.session.sub;
  const isOwner = String(thread.ownerId) === auth.session.sub;
  if (!isRenter && !isOwner && auth.session.role !== "admin") {
    return NextResponse.json({ error: "You are not a participant in this conversation." }, { status: 403 });
  }

  // Clear unread counter for the reader
  if (isRenter && thread.renterUnreadCount > 0) {
    await ChatThread.updateOne({ _id: id }, { $set: { renterUnreadCount: 0 } }).catch(() => {});
  } else if (isOwner && thread.ownerUnreadCount > 0) {
    await ChatThread.updateOne({ _id: id }, { $set: { ownerUnreadCount: 0 } }).catch(() => {});
  }

  const messages = await ChatMessage.find({ threadId: id }).sort({ createdAt: 1 }).limit(200).lean();

  return NextResponse.json({
    thread: {
      id: String(thread._id),
      propertyId: String(thread.propertyId),
      propertyTitle: thread.propertyTitle,
      propertyLocality: thread.propertyLocality,
      propertyRent: thread.propertyRent,
      propertyImage: thread.propertyImage,
      renterId: String(thread.renterId),
      renterName: thread.renterName,
      ownerId: String(thread.ownerId),
      ownerName: thread.ownerName,
      status: thread.status,
    },
    messages: messages.map((m) => ({
      id: String(m._id),
      senderId: String(m.senderId),
      senderName: m.senderName,
      senderRole: m.senderRole,
      body: m.body,
      createdAt: m.createdAt,
    })),
  });
}
