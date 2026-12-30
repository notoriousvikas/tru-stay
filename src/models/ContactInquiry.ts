import mongoose, { Schema, type Document, type Model } from "mongoose";

export interface IContactInquiry extends Document {
  referenceNo: string;
  name: string;
  email: string;
  topic: "general" | "renter_help" | "owner_listing" | "payments" | "partnership" | "feedback";
  message: string;
  status: "new" | "reviewed";
  createdAt: Date;
}

const ContactInquirySchema = new Schema<IContactInquiry>(
  {
    referenceNo: { type: String, required: true, unique: true, index: true },
    name: { type: String, required: true, trim: true, maxlength: 100 },
    email: { type: String, required: true, lowercase: true, trim: true, maxlength: 140 },
    topic: {
      type: String,
      enum: ["general", "renter_help", "owner_listing", "payments", "partnership", "feedback"],
      default: "general",
    },
    message: { type: String, required: true, trim: true, maxlength: 2000 },
    status: { type: String, enum: ["new", "reviewed"], default: "new" },
  },
  { timestamps: { createdAt: true, updatedAt: false } }
);

export const ContactInquiry: Model<IContactInquiry> =
  mongoose.models.ContactInquiry ||
  mongoose.model<IContactInquiry>("ContactInquiry", ContactInquirySchema);
