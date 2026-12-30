import { describe, expect, it } from "vitest";
import { buildCostComparisonSummary, calculateTrueMonthlyCost } from "@/lib/cost/engine";

describe("True Monthly Cost Engine", () => {
  it("calculates walking mode with zero fare and separate travel time", () => {
    const res = calculateTrueMonthlyCost({
      propertyId: "p1",
      rent: 15000,
      maintenance: 1200,
      parkingFee: 1000,
      deposit: 60000,
      distanceKm: 1.4,
      durationMinutes: 18,
      mode: "walking",
      isRouteEstimated: true,
      assumptions: { commutingDaysPerMonth: 22 },
    });

    expect(res.oneWayFare).toBe(0);
    expect(res.monthlyTransportCost).toBe(0);
    expect(res.recurringParking).toBe(0);
    // Deposit MUST NOT be included in monthly cost
    expect(res.trueMonthlyCost).toBe(16200);
    expect(res.deposit).toBe(60000);
    expect(res.monthlyCommuteHours).toBe(13.2);
    expect(res.fareSource).toBe("walking_zero");
    expect(res.isFareEstimated).toBe(false);
  });

  it("calculates car fuel + tolls + parking without double counting", () => {
    const res = calculateTrueMonthlyCost({
      propertyId: "p2",
      rent: 20000,
      maintenance: 2500,
      parkingFee: 1500,
      deposit: 100000,
      distanceKm: 15,
      durationMinutes: 40,
      mode: "car",
      isRouteEstimated: true,
      assumptions: {
        commutingDaysPerMonth: 20,
        fuelPricePerLitre: 100,
        carMileageKmPerLitre: 15,
        dailyTolls: 50,
      },
    });

    // 15 / 15 * 100 = ₹100 one-way -> ₹200/day * 20 = ₹4000 + ₹1000 tolls = ₹5000
    expect(res.oneWayFare).toBe(100);
    expect(res.monthlyTolls).toBe(1000);
    expect(res.monthlyTransportCost).toBe(5000);
    expect(res.recurringParking).toBe(1500);
    expect(res.trueMonthlyCost).toBe(20000 + 2500 + 1500 + 5000);
  });

  it("uses API-returned transit fare when available and labels it non-estimated", () => {
    const res = calculateTrueMonthlyCost({
      propertyId: "p3",
      rent: 14000,
      maintenance: 1000,
      parkingFee: 0,
      deposit: 50000,
      distanceKm: 8,
      durationMinutes: 25,
      mode: "metro",
      fareFromApi: 35,
      isRouteEstimated: false,
      assumptions: { commutingDaysPerMonth: 22 },
    });

    expect(res.oneWayFare).toBe(35);
    expect(res.fareSource).toBe("api_returned");
    expect(res.isFareEstimated).toBe(false);
    expect(res.monthlyTransportCost).toBe(35 * 2 * 22);
    expect(res.trueMonthlyCost).toBe(14000 + 1000 + 1540);
  });

  it("explains why higher rent with shorter commute can be better value", () => {
    const a = calculateTrueMonthlyCost({
      propertyId: "a",
      rent: 12000,
      maintenance: 0,
      parkingFee: 0,
      deposit: 40000,
      distanceKm: 18,
      durationMinutes: 55,
      mode: "cab",
      fareFromApi: 114,
      isRouteEstimated: true,
      assumptions: { commutingDaysPerMonth: 22 },
    });
    const b = calculateTrueMonthlyCost({
      propertyId: "b",
      rent: 15000,
      maintenance: 0,
      parkingFee: 0,
      deposit: 50000,
      distanceKm: 4,
      durationMinutes: 18,
      mode: "metro",
      fareFromApi: 45,
      isRouteEstimated: true,
      assumptions: { commutingDaysPerMonth: 22 },
    });

    const summary = buildCostComparisonSummary(a, b, "Property A", "Property B");
    expect(summary).toContain("Property B");
    expect(summary.toLowerCase()).toContain("commute hours");
  });
});
