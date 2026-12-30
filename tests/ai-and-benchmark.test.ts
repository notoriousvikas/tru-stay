import { describe, expect, it } from "vitest";
import { parseIntentDeterministically } from "@/lib/ai/agents/search-agent";
import { orchestrateTrueStayAI } from "@/lib/ai/orchestrator/orchestrator";
import { executeBenchmark } from "@/lib/benchmark/runner";

describe("AI Fallback Orchestration & Benchmark Evaluation", () => {
  it("parses structured rental filters deterministically", () => {
    const intent = parseIntentDeterministically(
      "Find a 1BHK near my office in Whitefield under ₹20,000 including metro travel within 30 minutes",
      false
    );
    expect(intent.bhk).toEqual([1]);
    expect(intent.maxBudget).toBe(20000);
    expect(intent.maxCommuteMinutes).toBe(30);
    expect(intent.mode).toBe("metro");
    expect(intent.locality).toBe("Whitefield");
  });

  it("parses transport mode-switch scenario queries", () => {
    const intent = parseIntentDeterministically(
      "What happens if I travel by metro instead of a bike near RMZ Ecospace?",
      false
    );
    expect(intent.intent).toBe("scenario");
    expect(intent.mode).toBe("metro");
    expect(intent.compareMode).toBe("bike");
    expect(intent.anchorQuery).toBe("RMZ Ecospace");
  });

  it("runs bounded multi-agent orchestrator fallback returning only verified listings", async () => {
    const res = await orchestrateTrueStayAI({
      message: "Find a 1BHK near Whitefield under ₹25,000 by metro",
    });

    expect(res.timeline.length).toBeGreaterThanOrEqual(4);
    expect(res.toolCallsUsed).toBeLessThanOrEqual(8);
    expect(res.appliedFilters.mode).toBe("metro");
    for (const r of res.results) {
      expect(r.property.status).toBe("approved");
      expect(r.cost.trueMonthlyCost).toBeLessThanOrEqual(25000);
    }
  });

  it("executes curated benchmark with 100% cost formula accuracy", async () => {
    const report = await executeBenchmark({ notes: "Automated test run" });
    expect(report.propertyCount).toBe(12);
    expect(report.scenarioCount).toBe(5);
    expect(report.metrics.costCalculationExactMatchRate).toBe(100);
    expect(report.metrics.constraintSatisfactionRate).toBe(100);
  });
});
