import type { FurnishingType, TransportMode } from "@/lib/constants";
import type { PropertyDTO } from "@/lib/types";

export interface BenchmarkScenario {
  id: string;
  title: string;
  description: string;
  anchorPlaceId: string;
  anchorLabel: string;
  anchorLat: number;
  anchorLng: number;
  mode: TransportMode;
  commutingDaysPerMonth: number;
  maxBudget: number;
  maxCommuteMinutes: number;
  preferredBhk?: number[];
  expectedConstraintsSummary: string;
  referenceRouteNote?: string;
}

const nowIso = new Date().toISOString();

function makeProp(
  id: string,
  title: string,
  locality: string,
  lat: number,
  lng: number,
  bhk: number,
  rent: number,
  maintenance: number,
  parkingFee: number,
  deposit: number,
  furnishing: FurnishingType,
  amenities: string[]
): PropertyDTO {
  return {
    _id: id,
    ownerId: "benchmark_owner",
    ownerName: "Benchmark Dataset",
    title,
    description: `Curated Bengaluru benchmark listing in ${locality}.`,
    address: `${locality}, Bengaluru, Karnataka`,
    locality,
    coordinates: { lat, lng },
    bhk,
    areaSqFt: bhk === 1 ? 540 : 1040,
    rent,
    maintenance,
    parkingFee,
    deposit,
    furnishing,
    amenities,
    images: [{ url: "/images/properties/living-modern-1.jpg", alt: title }],
    status: "approved",
    viewsCount: 0,
    savesCount: 0,
    isDemoData: true,
    createdAt: nowIso,
    updatedAt: nowIso,
  };
}

export const BENCHMARK_PROPERTIES: PropertyDTO[] = [
  makeProp("bm-01", "ITPL Gate 2 1BHK", "Whitefield", 12.9875, 77.7385, 1, 15000, 1200, 0, 55000, "semi-furnished", ["WiFi", "Lift", "Security", "Metro Nearby"]),
  makeProp("bm-02", "Kadugodi Low-Rent 1BHK", "Whitefield", 13.0052, 77.7681, 1, 11800, 800, 0, 40000, "unfurnished", ["Security", "Water Purifier"]),
  makeProp("bm-03", "BTM Far Commute 1BHK", "BTM Layout", 12.9128, 77.6095, 1, 12000, 800, 0, 45000, "semi-furnished", ["Security", "Water Purifier"]),
  makeProp("bm-04", "Brookefield 2BHK", "Whitefield", 12.9668, 77.7165, 2, 24000, 2500, 1000, 100000, "semi-furnished", ["Parking", "Lift", "Power Backup", "Gym"]),
  makeProp("bm-05", "Green Glen Ecospace 1BHK", "Bellandur", 12.9234, 77.6742, 1, 18000, 1500, 500, 70000, "semi-furnished", ["Lift", "Power Backup", "Security", "Balcony"]),
  makeProp("bm-06", "Electronic City Budget 1BHK", "Electronic City", 12.8421, 77.6512, 1, 10500, 900, 0, 35000, "semi-furnished", ["WiFi", "Security", "Water Purifier"]),
  makeProp("bm-07", "HSR Sector 2 1BHK", "HSR Layout", 12.9125, 77.6512, 1, 17800, 1100, 500, 70000, "semi-furnished", ["WiFi", "Balcony", "Power Backup", "Security"]),
  makeProp("bm-08", "Marathahalli Spice Garden 1BHK", "Marathahalli", 12.9539, 77.7014, 1, 13200, 1000, 0, 48000, "semi-furnished", ["Power Backup", "Lift", "Security"]),
  makeProp("bm-09", "SG Palya Student 1BHK", "Koramangala", 12.9338, 77.6085, 1, 16200, 900, 0, 60000, "semi-furnished", ["WiFi", "Security", "Water Purifier", "Balcony"]),
  makeProp("bm-10", "Indiranagar Metro 1BHK", "Indiranagar", 12.9718, 77.6412, 1, 22500, 1500, 500, 100000, "fully-furnished", ["WiFi", "Metro Nearby", "AC", "Security"]),
  makeProp("bm-11", "Haralur 2BHK", "HSR Layout", 12.9022, 77.6584, 2, 22500, 2200, 1000, 95000, "semi-furnished", ["Parking", "Gated Community", "Power Backup", "Gym"]),
  makeProp("bm-12", "EC Phase 1 Gated 2BHK", "Electronic City", 12.8492, 77.6634, 2, 17500, 2200, 1000, 70000, "semi-furnished", ["Parking", "Gym", "Gated Community", "Power Backup", "Lift"]),
];

export const BENCHMARK_SCENARIOS: BenchmarkScenario[] = [
  {
    id: "scn-itpl-metro",
    title: "Fresher working at ITPL Whitefield (Metro)",
    description: "1BHK under ₹22,000 true monthly cost within 35 min one-way by metro.",
    anchorPlaceId: "demo_itpl_whitefield",
    anchorLabel: "ITPL, Whitefield",
    anchorLat: 12.9854,
    anchorLng: 77.7361,
    mode: "metro",
    commutingDaysPerMonth: 22,
    maxBudget: 22000,
    maxCommuteMinutes: 35,
    preferredBhk: [1],
    expectedConstraintsSummary: "1BHK, True Cost <= ₹22,000, Commute <= 35 min",
    referenceRouteNote: "Demo estimate vs straight-line urban detour benchmark; not live Google Maps.",
  },
  {
    id: "scn-ecospace-cab",
    title: "Hybrid engineer at RMZ Ecospace (Cab)",
    description: "Tests rent-only vs true-cost inversion when daily cab fares are steep.",
    anchorPlaceId: "demo_ecospace_bellandur",
    anchorLabel: "RMZ Ecospace, Bellandur",
    anchorLat: 12.9261,
    anchorLng: 77.6811,
    mode: "cab",
    commutingDaysPerMonth: 18,
    maxBudget: 28000,
    maxCommuteMinutes: 35,
    preferredBhk: [1],
    expectedConstraintsSummary: "True Cost <= ₹28,000, Commute <= 35 min via cab (18 days/mo)",
    referenceRouteNote: "Simulated peak cab distance/time; highlights high transport penalty for distant low-rent homes.",
  },
  {
    id: "scn-christ-walk-bus",
    title: "Student at Christ University (Bus)",
    description: "Tight budget student prioritizing low monthly spending and short bus ride.",
    anchorPlaceId: "demo_christ_central",
    anchorLabel: "Christ University Central Campus",
    anchorLat: 12.9345,
    anchorLng: 77.6062,
    mode: "bus",
    commutingDaysPerMonth: 22,
    maxBudget: 20000,
    maxCommuteMinutes: 30,
    preferredBhk: [1],
    expectedConstraintsSummary: "1BHK, True Cost <= ₹20,000, Commute <= 30 min via BMTC bus",
    referenceRouteNote: "Demo bus corridor estimate (includes stop wait buffer).",
  },
  {
    id: "scn-ec-bike",
    title: "Developer at Electronic City P1 (Bike)",
    description: "1BHK or 2BHK under ₹24,000 including petrol fuel cost for 22 days.",
    anchorPlaceId: "demo_electronic_city_p1",
    anchorLabel: "Infosys Campus, Electronic City P1",
    anchorLat: 12.8456,
    anchorLng: 77.6603,
    mode: "bike",
    commutingDaysPerMonth: 22,
    maxBudget: 24000,
    maxCommuteMinutes: 25,
    preferredBhk: [1, 2],
    expectedConstraintsSummary: "True Cost <= ₹24,000, Commute <= 25 min by bike",
    referenceRouteNote: "Fuel formula: distance ÷ 45 km/L × ₹103/L.",
  },
  {
    id: "scn-ecospace-car",
    title: "Family looking for 2BHK near Ecospace (Car)",
    description: "Includes recurring parking fee and fuel cost for 20 commuting days.",
    anchorPlaceId: "demo_ecospace_bellandur",
    anchorLabel: "RMZ Ecospace, Bellandur",
    anchorLat: 12.9261,
    anchorLng: 77.6811,
    mode: "car",
    commutingDaysPerMonth: 20,
    maxBudget: 35000,
    maxCommuteMinutes: 45,
    preferredBhk: [2],
    expectedConstraintsSummary: "2BHK, True Cost <= ₹35,000, Commute <= 45 min by car",
    referenceRouteNote: "Includes monthly car parking fee when applicable.",
  },
];
