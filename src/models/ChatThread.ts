import mongoose, { Schema, type Document, type Model } from "mongoose";

export interface IChatThread extends Document {
  propertyId: mongoose.Types.ObjectId;
  propertyTitle: string;
  propertyLocality: string;
  propertyRent: number;
  propertyImage?: string;
  renterId: mongoose.Types.ObjectId;
  renterName: string;
  ownerId: mongoose.Types.ObjectId;
  ownerName: string;
  lastMessageText: string;
  lastMessageAt: Date;
  lastSenderId?: mongoose.Types.ObjectId;
  renterUnreadCount: number;
  ownerUnreadCount: number;
  status: "active" | "closed";
  createdAt: Date;
  updatedAt: Date;
}

const ChatThreadSchema = new Schema<IChatThread>(
  {
    propertyId: { type: Schema.Types.ObjectId, ref: "Property", required: true, index: true },
    propertyTitle: { type: String, required: true, trim: true },
    propertyLocality: { type: String, required: true, trim: true },
    propertyRent: { type: Number, required: true, default: 0 },
    propertyImage: { type: String },
    renterId: { type: Schema.Types.ObjectId, ref: "User", required: true, index: true },
    renterName: { type: String, required: true, trim: true },
    ownerId: { type: Schema.Types.ObjectId, ref: "User", required: true, index: true },
    ownerName: { type: String, required: true, trim: true },
    lastMessageText: { type: String, default: "Conversation started", maxlength: 200 },
    lastMessageAt: { type: Date, default: Date.now, index: true },
    lastSenderId: { type: Schema.Types.ObjectId, ref: "User" },
    renterUnreadCount: { type: Number, default: 0 },
    ownerUnreadCount: { type: Number, default: 0 },
    status: { type: String, enum: ["active", "closed"], default: "active" },
  },
  { timestamps: true }
);

ChatThreadSchema.index({ propertyId: 1, renterId: 1, ownerId: 1 }, { unique: true });

export const ChatThread: Model<IChatThread> =
  mongoose.models.ChatThread || mongoose.model<IChatThread>("ChatThread", ChatThreadSchema);
