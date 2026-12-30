import { NextResponse } from "next/server";
import { tryConnectDB } from "@/lib/db/mongoose";
import { BenchmarkRun } from "@/models/BenchmarkRun";
import { executeBenchmark } from "@/lib/benchmark/runner";
import { BENCHMARK_PROPERTIES, BENCHMARK_SCENARIOS } from "@/lib/benchmark/dataset";

export async function GET() {
  const dbOk = await tryConnectDB();
  if (dbOk) {
    const runs = await BenchmarkRun.find().sort({ createdAt: -1 }).limit(12).lean();
    if (runs.length > 0) {
      return NextResponse.json({
        runs: runs.map((r) => ({
          id: String(r._id),
          datasetName: r.datasetName,
          propertyCount: r.propertyCount,
          scenarioCount: r.scenarioCount,
          mode: r.mode,
          metrics: r.metrics,
          testCases: r.testCases,
          conditions: r.conditions,
          notes: r.notes,
          createdAt: r.createdAt,
        })),
        dataset: {
          properties: BENCHMARK_PROPERTIES,
          scenarios: BENCHMARK_SCENARIOS,
        },
        source: "mongodb",
      });
    }
  }

  // Fallback: execute deterministic benchmark live in-memory without claiming DB persistence
  const liveDemo = await executeBenchmark({ notes: "Read-only preview (no DB benchmark runs saved yet)" });
  return NextResponse.json({
    runs: [{ id: "preview", ...liveDemo }],
    dataset: {
      properties: BENCHMARK_PROPERTIES,
      scenarios: BENCHMARK_SCENARIOS,
    },
    source: "live_preview",
  });
}
