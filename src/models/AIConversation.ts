import mongoose, { Schema, type Document, type Model } from "mongoose";

export interface IAIMessage {
  role: "user" | "assistant";
  content: string;
  propertyIds?: string[];
  timeline?: Array<{ step: string; status: "done" | "skipped" | "error"; detail?: string }>;
  createdAt: Date;
}

export interface IAIConversation extends Document {
  userId: mongoose.Types.ObjectId;
  title: string;
  messages: IAIMessage[];
  toolRefs: Array<{ toolName: string; summary: string; createdAt: Date }>;
  updatedAt: Date;
  createdAt: Date;
}

const AIConversationSchema = new Schema<IAIConversation>(
  {
    userId: { type: Schema.Types.ObjectId, ref: "User", required: true, index: true },
    title: { type: String, default: "TrueStay AI Search", maxlength: 120 },
    messages: [
      {
        role: { type: String, enum: ["user", "assistant"], required: true },
        content: { type: String, required: true },
        propertyIds: [String],
        timeline: [
          {
            step: String,
            status: { type: String, enum: ["done", "skipped", "error"] },
            detail: String,
          },
        ],
        createdAt: { type: Date, default: Date.now },
      },
    ],
    toolRefs: [
      {
        toolName: String,
        summary: String,
        createdAt: { type: Date, default: Date.now },
      },
    ],
  },
  { timestamps: true }
);

export const AIConversation: Model<IAIConversation> =
  mongoose.models.AIConversation || mongoose.model<IAIConversation>("AIConversation", AIConversationSchema);
