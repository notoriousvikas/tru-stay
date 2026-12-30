import mongoose, { Schema, type Document, type Model } from "mongoose";

export type TicketCategory =
  | "rent_payment"
  | "lease_deposit"
  | "property_issue"
  | "maintenance"
  | "listing_approval"
  | "account_billing"
  | "safety_fraud"
  | "other";

export type TicketPriority = "low" | "medium" | "high" | "urgent";
export type TicketStatus = "open" | "in_progress" | "resolved" | "closed";

export interface ITicketMessage {
  _id?: mongoose.Types.ObjectId;
  senderId: mongoose.Types.ObjectId;
  senderName: string;
  senderRole: "renter" | "owner" | "admin";
  body: string;
  createdAt: Date;
}

export interface ISupportTicket extends Document {
  ticketNo: string;
  creatorId: mongoose.Types.ObjectId;
  creatorName: string;
  creatorEmail: string;
  creatorRole: "renter" | "owner";
  category: TicketCategory;
  priority: TicketPriority;
  status: TicketStatus;
  subject: string;
  description: string;
  relatedPropertyId?: mongoose.Types.ObjectId | null;
  relatedPropertyTitle?: string;
  relatedPaymentId?: mongoose.Types.ObjectId | null;
  relatedReceiptNo?: string;
  messages: ITicketMessage[];
  resolvedAt?: Date | null;
  lastActivityAt: Date;
  createdAt: Date;
  updatedAt: Date;
}

const TicketMessageSchema = new Schema<ITicketMessage>(
  {
    senderId: { type: Schema.Types.ObjectId, ref: "User", required: true },
    senderName: { type: String, required: true, trim: true },
    senderRole: { type: String, enum: ["renter", "owner", "admin"], required: true },
    body: { type: String, required: true, trim: true, maxlength: 2000 },
    createdAt: { type: Date, default: () => new Date() },
  },
  { _id: true }
);

const SupportTicketSchema = new Schema<ISupportTicket>(
  {
    ticketNo: { type: String, required: true, unique: true, index: true },
    creatorId: { type: Schema.Types.ObjectId, ref: "User", required: true, index: true },
    creatorName: { type: String, required: true, trim: true },
    creatorEmail: { type: String, required: true, lowercase: true, trim: true },
    creatorRole: { type: String, enum: ["renter", "owner"], required: true, index: true },
    category: {
      type: String,
      enum: [
        "rent_payment",
        "lease_deposit",
        "property_issue",
        "maintenance",
        "listing_approval",
        "account_billing",
        "safety_fraud",
        "other",
      ],
      required: true,
      index: true,
    },
    priority: {
      type: String,
      enum: ["low", "medium", "high", "urgent"],
      default: "medium",
      index: true,
    },
    status: {
      type: String,
      enum: ["open", "in_progress", "resolved", "closed"],
      default: "open",
      index: true,
    },
    subject: { type: String, required: true, trim: true, maxlength: 140 },
    description: { type: String, required: true, trim: true, maxlength: 2000 },
    relatedPropertyId: { type: Schema.Types.ObjectId, ref: "Property", default: null },
    relatedPropertyTitle: { type: String, trim: true },
    relatedPaymentId: { type: Schema.Types.ObjectId, ref: "RentPayment", default: null },
    relatedReceiptNo: { type: String, trim: true },
    messages: { type: [TicketMessageSchema], default: [] },
    resolvedAt: { type: Date, default: null },
    lastActivityAt: { type: Date, default: () => new Date(), index: true },
  },
  { timestamps: true }
);

SupportTicketSchema.index({ creatorId: 1, lastActivityAt: -1 });
SupportTicketSchema.index({ status: 1, priority: -1, lastActivityAt: -1 });

export const SupportTicket: Model<ISupportTicket> =
  mongoose.models.SupportTicket ||
  mongoose.model<ISupportTicket>("SupportTicket", SupportTicketSchema);
