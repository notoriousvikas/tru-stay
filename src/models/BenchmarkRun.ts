import mongoose, { Schema, type Document, type Model } from "mongoose";

export interface IBenchmarkRun extends Document {
  runBy?: mongoose.Types.ObjectId;
  datasetName: string;
  propertyCount: number;
  scenarioCount: number;
  mode: "demo_estimate" | "google_maps_live";
  metrics: {
    costCalculationExactMatchRate: number;
    constraintSatisfactionRate: number;
    rankingDivergenceCount: number;
    avgSearchLatencyMs: number;
    avgHumanRating: number | null;
    routeEstimateDeltaSummary: string;
  };
  testCases: Array<{
    scenarioId: string;
    scenarioTitle: string;
    expectedConstraints: string;
    observedSummary: string;
    passedConstraints: boolean;
    costFormulaMatches: boolean;
    rentOnlyTopId: string;
    trueCostTopId: string;
    rankChanged: boolean;
    latencyMs: number;
    humanRating?: number;
    comment?: string;
  }>;
  conditions: string;
  notes?: string;
  createdAt: Date;
}

const BenchmarkRunSchema = new Schema<IBenchmarkRun>(
  {
    runBy: { type: Schema.Types.ObjectId, ref: "User" },
    datasetName: { type: String, required: true },
    propertyCount: { type: Number, required: true },
    scenarioCount: { type: Number, required: true },
    mode: { type: String, enum: ["demo_estimate", "google_maps_live"], required: true },
    metrics: { type: Schema.Types.Mixed, required: true },
    testCases: [
      {
        scenarioId: String,
        scenarioTitle: String,
        expectedConstraints: String,
        observedSummary: String,
        passedConstraints: Boolean,
        costFormulaMatches: Boolean,
        rentOnlyTopId: String,
        trueCostTopId: String,
        rankChanged: Boolean,
        latencyMs: Number,
        humanRating: Number,
        comment: String,
      },
    ],
    conditions: { type: String, required: true },
    notes: { type: String },
  },
  { timestamps: { createdAt: true, updatedAt: false } }
);

export const BenchmarkRun: Model<IBenchmarkRun> =
  mongoose.models.BenchmarkRun || mongoose.model<IBenchmarkRun>("BenchmarkRun", BenchmarkRunSchema);
