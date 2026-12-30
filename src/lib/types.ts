export interface PropertyImage {
  url: string;
  alt: string;
  credit?: string;
}

export interface PropertyDTO {
  _id: string;
  ownerId: string;
  ownerName?: string;
  title: string;
  description: string;
  address: string;
  locality: string;
  coordinates: {
    lat: number;
    lng: number;
  };
  bhk: number;
  areaSqFt: number;
  rent: number;
  maintenance: number;
  parkingFee: number;
  deposit: number;
  furnishing: "unfurnished" | "semi-furnished" | "fully-furnished";
  amenities: string[];
  images: PropertyImage[];
  status: "draft" | "pending" | "approved" | "rejected" | "archived";
  rejectionReason?: string;
  viewsCount: number;
  savesCount: number;
  isDemoData: boolean;
  availableFrom?: string;
  createdAt: string;
  updatedAt: string;
}

export interface CommuteEstimate {
  propertyId: string;
  anchorPlaceId: string;
  anchorLabel: string;
  mode: "metro" | "bus" | "bike" | "car" | "cab" | "walking";
  distanceKm: number;
  durationMinutes: number;
  source: "google_maps_live" | "commute_cache" | "demo_estimate";
  fareFromApi?: number | null;
  routeSummary?: string;
  polyline?: string | null;
  calculatedAt: string;
  departureHour: number;
  isEstimated: boolean;
}

export interface TrueCostBreakdown {
  propertyId: string;
  mode: "metro" | "bus" | "bike" | "car" | "cab" | "walking";
  rent: number;
  maintenance: number;
  recurringParking: number;
  oneWayFare: number;
  roundTripDailyFare: number;
  commutingDaysPerMonth: number;
  monthlyTransportCost: number;
  monthlyTolls: number;
  trueMonthlyCost: number;
  deposit: number;
  oneWayDurationMinutes: number;
  oneWayDistanceKm: number;
  monthlyCommuteHours: number;
  fareSource: "api_returned" | "fuel_formula" | "estimated_tariff" | "walking_zero";
  isFareEstimated: boolean;
  isRouteEstimated: boolean;
  assumptionsUsed: {
    commutingDaysPerMonth: number;
    fuelPricePerLitre?: number;
    mileageKmPerLitre?: number;
    dailyTolls?: number;
    tariffDescription: string;
    departureHour: number;
  };
  calculatedAt: string;
}

export interface ValueScoreResult {
  totalScore: number;
  isHeuristic: true;
  label: "Excellent Value" | "Strong Match" | "Good Option" | "Fair Trade-off" | "Over Constraint";
  satisfiesConstraints: boolean;
  constraintViolations: string[];
  components: {
    trueCost: { score: number; weight: number; weighted: number };
    commute: { score: number; weight: number; weighted: number };
    amenities: { score: number; weight: number; weighted: number };
    preferences: { score: number; weight: number; weighted: number };
  };
  explanation: string;
}

export interface RankedPropertyResult {
  property: PropertyDTO;
  commute: CommuteEstimate;
  cost: TrueCostBreakdown;
  score: ValueScoreResult;
  rentOnlyRank?: number;
  trueCostRank?: number;
  bestValueRank?: number;
  isSponsored?: boolean;
  adId?: string;
  adHeadline?: string;
}
