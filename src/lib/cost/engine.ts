import { DEFAULT_COST_ASSUMPTIONS, type CostAssumptions, type TransportMode } from "@/lib/constants";
import type { TrueCostBreakdown } from "@/lib/types";

export interface TrueCostInput {
  propertyId: string;
  rent: number;
  maintenance: number;
  parkingFee: number;
  deposit: number;
  distanceKm: number;
  durationMinutes: number;
  mode: TransportMode;
  fareFromApi?: number | null;
  isRouteEstimated: boolean;
  assumptions?: Partial<CostAssumptions>;
  calculatedAt?: string;
}

function roundCurrency(value: number): number {
  if (!Number.isFinite(value) || value < 0) return 0;
  return Math.round(value);
}

/**
 * Deterministic True Monthly Cost Engine.
 *
 * Formulas:
 * - Monthly transport cost = one-way estimated fare * 2 * commutingDaysPerMonth
 * - Monthly tolls (car/cab/bike if entered) = dailyTolls * commutingDaysPerMonth
 * - True Monthly Cost = rent + maintenance + recurringParking + monthlyTransportCost
 * - Monthly commute hours = (oneWayDurationMinutes * 2 * commutingDaysPerMonth) / 60
 *
 * Note: Refundable deposits are strictly excluded from monthly costs and returned separately.
 */
export function calculateTrueMonthlyCost(input: TrueCostInput): TrueCostBreakdown {
  const assumptions: CostAssumptions = {
    ...DEFAULT_COST_ASSUMPTIONS,
    ...input.assumptions,
  };

  const distanceKm = Math.max(0, Number.isFinite(input.distanceKm) ? input.distanceKm : 0);
  const durationMinutes = Math.max(0, Number.isFinite(input.durationMinutes) ? input.durationMinutes : 0);
  const commutingDays = Math.min(31, Math.max(1, Math.round(assumptions.commutingDaysPerMonth)));
  const rent = roundCurrency(input.rent);
  const maintenance = roundCurrency(input.maintenance);
  const deposit = roundCurrency(input.deposit);

  let oneWayFare = 0;
  let fareSource: TrueCostBreakdown["fareSource"] = "estimated_tariff";
  let isFareEstimated = true;
  let tariffDescription = "";
  let recurringParking = 0;
  let monthlyTolls = 0;
  let fuelPriceUsed: number | undefined;
  let mileageUsed: number | undefined;
  let dailyTollsUsed: number | undefined;

  const hasParkingOverride =
    assumptions.monthlyParkingOverride !== undefined && assumptions.monthlyParkingOverride !== null;

  switch (input.mode) {
    case "walking": {
      oneWayFare = 0;
      fareSource = "walking_zero";
      isFareEstimated = false;
      tariffDescription = "Zero transport fare for walking; travel time tracked separately.";
      recurringParking = 0;
      break;
    }
    case "bike": {
      fuelPriceUsed = Math.max(1, assumptions.fuelPricePerLitre);
      mileageUsed = Math.max(1, assumptions.bikeMileageKmPerLitre);
      dailyTollsUsed = Math.max(0, assumptions.dailyTolls);
      const oneWayFuel = (distanceKm / mileageUsed) * fuelPriceUsed;
      oneWayFare = roundCurrency(oneWayFuel);
      monthlyTolls = roundCurrency(dailyTollsUsed * commutingDays);
      fareSource = "fuel_formula";
      isFareEstimated = true;
      tariffDescription = `Distance (${distanceKm.toFixed(1)} km) ÷ ${mileageUsed} km/L × ₹${fuelPriceUsed}/L`;
      recurringParking = hasParkingOverride
        ? roundCurrency(assumptions.monthlyParkingOverride ?? 0)
        : assumptions.includePropertyParking
          ? roundCurrency(Math.min(input.parkingFee, Math.round(input.parkingFee * 0.5)) || 0)
          : 0;
      break;
    }
    case "car": {
      fuelPriceUsed = Math.max(1, assumptions.fuelPricePerLitre);
      mileageUsed = Math.max(1, assumptions.carMileageKmPerLitre);
      dailyTollsUsed = Math.max(0, assumptions.dailyTolls);
      const oneWayFuel = (distanceKm / mileageUsed) * fuelPriceUsed;
      oneWayFare = roundCurrency(oneWayFuel);
      monthlyTolls = roundCurrency(dailyTollsUsed * commutingDays);
      fareSource = "fuel_formula";
      isFareEstimated = true;
      tariffDescription = `Distance (${distanceKm.toFixed(1)} km) ÷ ${mileageUsed} km/L × ₹${fuelPriceUsed}/L`;
      recurringParking = hasParkingOverride
        ? roundCurrency(assumptions.monthlyParkingOverride ?? 0)
        : assumptions.includePropertyParking
          ? roundCurrency(input.parkingFee)
          : 0;
      break;
    }
    case "metro": {
      if (typeof input.fareFromApi === "number" && Number.isFinite(input.fareFromApi) && input.fareFromApi >= 0) {
        oneWayFare = roundCurrency(input.fareFromApi);
        fareSource = "api_returned";
        isFareEstimated = false;
        tariffDescription = "Returned transit fare from routing API";
      } else {
        const raw = assumptions.metroBaseFare + distanceKm * assumptions.metroPerKmFare;
        oneWayFare = roundCurrency(Math.min(assumptions.metroMaxFare, Math.max(assumptions.metroBaseFare, raw)));
        fareSource = "estimated_tariff";
        isFareEstimated = true;
        tariffDescription = `Estimated Namma Metro/transit slab: ₹${assumptions.metroBaseFare} base + ₹${assumptions.metroPerKmFare}/km (cap ₹${assumptions.metroMaxFare})`;
      }
      recurringParking = hasParkingOverride ? roundCurrency(assumptions.monthlyParkingOverride ?? 0) : 0;
      break;
    }
    case "bus": {
      if (typeof input.fareFromApi === "number" && Number.isFinite(input.fareFromApi) && input.fareFromApi >= 0) {
        oneWayFare = roundCurrency(input.fareFromApi);
        fareSource = "api_returned";
        isFareEstimated = false;
        tariffDescription = "Returned transit fare from routing API";
      } else {
        const raw = assumptions.busBaseFare + distanceKm * assumptions.busPerKmFare;
        oneWayFare = roundCurrency(Math.min(assumptions.busMaxFare, Math.max(assumptions.busBaseFare, raw)));
        fareSource = "estimated_tariff";
        isFareEstimated = true;
        tariffDescription = `Estimated BMTC bus tariff: ₹${assumptions.busBaseFare} base + ₹${assumptions.busPerKmFare}/km (cap ₹${assumptions.busMaxFare})`;
      }
      recurringParking = hasParkingOverride ? roundCurrency(assumptions.monthlyParkingOverride ?? 0) : 0;
      break;
    }
    case "cab": {
      if (typeof input.fareFromApi === "number" && Number.isFinite(input.fareFromApi) && input.fareFromApi >= 0) {
        oneWayFare = roundCurrency(input.fareFromApi);
        fareSource = "api_returned";
        isFareEstimated = false;
        tariffDescription = "Returned fare from API";
      } else {
        const raw = (assumptions.cabBaseFare + distanceKm * assumptions.cabPerKmFare) * assumptions.cabSurgeMultiplier;
        oneWayFare = roundCurrency(raw);
        fareSource = "estimated_tariff";
        isFareEstimated = true;
        tariffDescription = `Estimated cab/auto: (₹${assumptions.cabBaseFare} + ₹${assumptions.cabPerKmFare}/km) × ${assumptions.cabSurgeMultiplier}x peak factor`;
      }
      recurringParking = hasParkingOverride ? roundCurrency(assumptions.monthlyParkingOverride ?? 0) : 0;
      break;
    }
  }

  const roundTripDailyFare = oneWayFare * 2;
  // Monthly transport cost avoids double-counting: base fare * 2 * days + optional daily tolls
  const monthlyTransportCost = roundCurrency(roundTripDailyFare * commutingDays + monthlyTolls);
  const trueMonthlyCost = roundCurrency(rent + maintenance + recurringParking + monthlyTransportCost);
  const monthlyCommuteHours = Number(((durationMinutes * 2 * commutingDays) / 60).toFixed(1));

  return {
    propertyId: input.propertyId,
    mode: input.mode,
    rent,
    maintenance,
    recurringParking,
    oneWayFare,
    roundTripDailyFare,
    commutingDaysPerMonth: commutingDays,
    monthlyTransportCost,
    monthlyTolls,
    trueMonthlyCost,
    deposit,
    oneWayDurationMinutes: Math.round(durationMinutes),
    oneWayDistanceKm: Number(distanceKm.toFixed(1)),
    monthlyCommuteHours,
    fareSource,
    isFareEstimated,
    isRouteEstimated: input.isRouteEstimated,
    assumptionsUsed: {
      commutingDaysPerMonth: commutingDays,
      fuelPricePerLitre: fuelPriceUsed,
      mileageKmPerLitre: mileageUsed,
      dailyTolls: dailyTollsUsed,
      tariffDescription,
      departureHour: assumptions.departureHour,
    },
    calculatedAt: input.calculatedAt ?? new Date().toISOString(),
  };
}

/**
 * Explains a direct comparison between two options (e.g., lower rent vs lower true cost / shorter commute).
 */
export function buildCostComparisonSummary(a: TrueCostBreakdown, b: TrueCostBreakdown, nameA = "Option A", nameB = "Option B"): string {
  const costDiff = b.trueMonthlyCost - a.trueMonthlyCost;
  const rentDiff = b.rent - a.rent;
  const hrsDiff = Number((b.monthlyCommuteHours - a.monthlyCommuteHours).toFixed(1));

  if (Math.abs(costDiff) <= 300) {
    if (hrsDiff < -2) {
      return `${nameB} costs roughly the same per month as ${nameA} (₹${b.trueMonthlyCost.toLocaleString("en-IN")} vs ₹${a.trueMonthlyCost.toLocaleString("en-IN")}) despite ${rentDiff > 0 ? `₹${rentDiff.toLocaleString("en-IN")} higher rent` : "similar rent"}, and saves ${Math.abs(hrsDiff)} commute hours every month.`;
    }
    if (hrsDiff > 2) {
      return `${nameA} and ${nameB} have nearly identical True Monthly Cost, but ${nameA} saves ${Math.abs(hrsDiff)} commute hours every month.`;
    }
    return `${nameA} and ${nameB} have nearly identical True Monthly Cost and commute duration.`;
  }

  const cheaper = costDiff > 0 ? nameA : nameB;
  const pricier = costDiff > 0 ? nameB : nameA;
  const savings = Math.abs(costDiff);
  const cheaperCost = costDiff > 0 ? a : b;
  const pricierCost = costDiff > 0 ? b : a;
  const timeDelta = Number((pricierCost.monthlyCommuteHours - cheaperCost.monthlyCommuteHours).toFixed(1));

  if (cheaperCost.rent > pricierCost.rent) {
    return `${cheaper} has ₹${(cheaperCost.rent - pricierCost.rent).toLocaleString("en-IN")} higher rent than ${pricier}, yet still saves ₹${savings.toLocaleString("en-IN")}/month in True Monthly Cost because of lower transport expenses${timeDelta > 0 ? ` and ${timeDelta} fewer commute hours/month` : ""}.`;
  }

  return `${cheaper} saves ₹${savings.toLocaleString("en-IN")}/month in True Monthly Cost compared to ${pricier}${timeDelta > 0 ? ` and cuts ${timeDelta} commute hours/month` : ""}.`;
}
