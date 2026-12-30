import mongoose, { Schema, type Document, type Model } from "mongoose";

export interface ISavedProperty extends Document {
  userId: mongoose.Types.ObjectId;
  propertyId: mongoose.Types.ObjectId;
  createdAt: Date;
}

const SavedPropertySchema = new Schema<ISavedProperty>(
  {
    userId: { type: Schema.Types.ObjectId, ref: "User", required: true, index: true },
    propertyId: { type: Schema.Types.ObjectId, ref: "Property", required: true, index: true },
  },
  { timestamps: { createdAt: true, updatedAt: false } }
);

SavedPropertySchema.index({ userId: 1, propertyId: 1 }, { unique: true });

export const SavedProperty: Model<ISavedProperty> =
  mongoose.models.SavedProperty || mongoose.model<ISavedProperty>("SavedProperty", SavedPropertySchema);
