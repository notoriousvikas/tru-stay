import mongoose, { Schema, type Document, type Model } from "mongoose";

export interface IApiLog extends Document {
  route: string;
  method: string;
  statusCode: number;
  durationMs: number;
  service: "api" | "maps" | "grok" | "auth" | "db" | "benchmark";
  errorMessage?: string;
  createdAt: Date;
}

const ApiLogSchema = new Schema<IApiLog>(
  {
    route: { type: String, required: true, index: true },
    method: { type: String, required: true },
    statusCode: { type: Number, required: true, index: true },
    durationMs: { type: Number, required: true },
    service: {
      type: String,
      enum: ["api", "maps", "grok", "auth", "db", "benchmark"],
      default: "api",
      index: true,
    },
    errorMessage: { type: String },
  },
  { timestamps: { createdAt: true, updatedAt: false } }
);

ApiLogSchema.index({ createdAt: -1 });
ApiLogSchema.index({ createdAt: 1 }, { expireAfterSeconds: 60 * 60 * 24 * 30 }); // keep 30 days

export const ApiLog: Model<IApiLog> =
  mongoose.models.ApiLog || mongoose.model<IApiLog>("ApiLog", ApiLogSchema);
