import { describe, expect, it } from "vitest";
import { attachRankings, computeValueScore } from "@/lib/ranking/score";
import { calculateTrueMonthlyCost } from "@/lib/cost/engine";
import type { PropertyDTO } from "@/lib/types";

const sampleProp = (id: string, rent: number, amenities: string[]): PropertyDTO => ({
  _id: id,
  ownerId: "owner1",
  title: `Property ${id}`,
  description: "Sample listing",
  address: "Whitefield, Bengaluru",
  locality: "Whitefield",
  coordinates: { lat: 12.98, lng: 77.74 },
  bhk: 1,
  areaSqFt: 550,
  rent,
  maintenance: 1000,
  parkingFee: 0,
  deposit: 50000,
  furnishing: "semi-furnished",
  amenities,
  images: [{ url: "/images/properties/living-modern-1.jpg", alt: "Sample" }],
  status: "approved",
  viewsCount: 0,
  savesCount: 0,
  isDemoData: true,
  createdAt: new Date().toISOString(),
  updatedAt: new Date().toISOString(),
});

describe("Best Value Score & Ranking", () => {
  it("enforces hard budget constraint before marking property as a match", () => {
    const p = sampleProp("expensive", 28000, ["WiFi", "Gym"]);
    const cost = calculateTrueMonthlyCost({
      propertyId: p._id,
      rent: p.rent,
      maintenance: p.maintenance,
      parkingFee: 0,
      deposit: p.deposit,
      distanceKm: 2,
      durationMinutes: 10,
      mode: "walking",
      isRouteEstimated: true,
    });

    const score = computeValueScore(p, cost, { maxBudget: 20000, maxCommuteMinutes: 30 });
    expect(score.satisfiesConstraints).toBe(false);
    expect(score.label).toBe("Over Constraint");
    expect(score.totalScore).toBeLessThanOrEqual(49);
    expect(score.constraintViolations.length).toBeGreaterThan(0);
    expect(score.isHeuristic).toBe(true);
  });

  it("ranks closer slightly higher-rent home ahead when true cost & commute beat cheap far home", () => {
    const farCheap = sampleProp("far", 12000, ["Security"]);
    const nearValue = sampleProp("near", 15000, ["WiFi", "Security", "Lift", "Metro Nearby"]);

    const farCost = calculateTrueMonthlyCost({
      propertyId: "far",
      rent: 12000,
      maintenance: 1000,
      parkingFee: 0,
      deposit: 40000,
      distanceKm: 20,
      durationMinutes: 65,
      mode: "cab",
      isRouteEstimated: true,
    });
    const nearCost = calculateTrueMonthlyCost({
      propertyId: "near",
      rent: 15000,
      maintenance: 1000,
      parkingFee: 0,
      deposit: 55000,
      distanceKm: 2.5,
      durationMinutes: 12,
      mode: "metro",
      isRouteEstimated: true,
    });

    const scoredFar = computeValueScore(farCheap, farCost, { desiredAmenities: ["WiFi", "Security"] });
    const scoredNear = computeValueScore(nearValue, nearCost, { desiredAmenities: ["WiFi", "Security"] });

    expect(scoredNear.totalScore).toBeGreaterThan(scoredFar.totalScore);
    const ranked = attachRankings([
      {
        property: farCheap,
        commute: {
          propertyId: "far",
          anchorPlaceId: "a",
          anchorLabel: "ITPL",
          mode: "cab",
          distanceKm: 20,
          durationMinutes: 65,
          source: "demo_estimate",
          calculatedAt: new Date().toISOString(),
          departureHour: 9,
          isEstimated: true,
        },
        cost: farCost,
        score: scoredFar,
      },
      {
        property: nearValue,
        commute: {
          propertyId: "near",
          anchorPlaceId: "a",
          anchorLabel: "ITPL",
          mode: "metro",
          distanceKm: 2.5,
          durationMinutes: 12,
          source: "demo_estimate",
          calculatedAt: new Date().toISOString(),
          departureHour: 9,
          isEstimated: true,
        },
        cost: nearCost,
        score: scoredNear,
      },
    ]);

    const rNear = ranked.find((r) => r.property._id === "near")!;
    const rFar = ranked.find((r) => r.property._id === "far")!;
    expect(rFar.rentOnlyRank).toBe(1);
    expect(rNear.trueCostRank).toBe(1);
    expect(rNear.bestValueRank).toBe(1);
  });
});
