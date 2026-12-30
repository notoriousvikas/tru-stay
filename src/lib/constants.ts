export type TransportMode = "metro" | "bus" | "bike" | "car" | "cab" | "walking";
export type FurnishingType = "unfurnished" | "semi-furnished" | "fully-furnished";
export type UserRole = "renter" | "owner" | "admin";
export type ListingStatus = "draft" | "pending" | "approved" | "rejected" | "archived";

export interface AnchorPreset {
  placeId: string;
  label: string;
  shortName: string;
  locality: string;
  category: "tech-park" | "college" | "metro-hub" | "business-district";
  lat: number;
  lng: number;
  address: string;
}

export const BENGALURU_ANCHORS: AnchorPreset[] = [
  {
    placeId: "demo_itpl_whitefield",
    label: "ITPL / International Tech Park, Whitefield",
    shortName: "ITPL Whitefield",
    locality: "Whitefield",
    category: "tech-park",
    lat: 12.9854,
    lng: 77.7361,
    address: "ITPB Main Rd, Pattandur Agrahara, Whitefield, Bengaluru 560066",
  },
  {
    placeId: "demo_ecospace_bellandur",
    label: "RMZ Ecospace, Bellandur (ORR)",
    shortName: "RMZ Ecospace",
    locality: "Bellandur",
    category: "tech-park",
    lat: 12.9261,
    lng: 77.6811,
    address: "Outer Ring Rd, Bellandur, Bengaluru 560103",
  },
  {
    placeId: "demo_electronic_city_p1",
    label: "Infosys Campus, Electronic City Phase 1",
    shortName: "Electronic City P1",
    locality: "Electronic City",
    category: "tech-park",
    lat: 12.8456,
    lng: 77.6603,
    address: "Hosur Rd, Electronics City Phase 1, Bengaluru 560100",
  },
  {
    placeId: "demo_manyata_tech_park",
    label: "Manyata Embassy Business Park, Nagavara",
    shortName: "Manyata Tech Park",
    locality: "Hebbal / Nagavara",
    category: "tech-park",
    lat: 13.0451,
    lng: 77.6213,
    address: "Outer Ring Rd, Nagavara, Bengaluru 560045",
  },
  {
    placeId: "demo_christ_central",
    label: "Christ University Central Campus, Hosur Rd",
    shortName: "Christ University",
    locality: "Koramangala / SG Palya",
    category: "college",
    lat: 12.9345,
    lng: 77.6062,
    address: "Hosur Rd, Bhavani Nagar, SG Palya, Bengaluru 560029",
  },
  {
    placeId: "demo_rv_college",
    label: "RV College of Engineering, Mysore Rd",
    shortName: "RVCE Bengaluru",
    locality: "Rajarajeshwari Nagar",
    category: "college",
    lat: 12.9237,
    lng: 77.4987,
    address: "Mysore Rd, RV Vidyaniketan Post, Bengaluru 560059",
  },
  {
    placeId: "demo_pes_ring_road",
    label: "PES University Ring Road Campus, Banashankari",
    shortName: "PES University",
    locality: "Banashankari",
    category: "college",
    lat: 12.9344,
    lng: 77.5345,
    address: "100 Feet Ring Rd, BSK III Stage, Bengaluru 560085",
  },
  {
    placeId: "demo_indiranagar_metro",
    label: "Indiranagar Metro Station (100 Feet Rd)",
    shortName: "Indiranagar Metro",
    locality: "Indiranagar",
    category: "metro-hub",
    lat: 12.9784,
    lng: 77.6408,
    address: "CMH Rd, Indiranagar Stage 1, Bengaluru 560038",
  },
  {
    placeId: "demo_embassy_golf_links",
    label: "Embassy Golf Links (EGL), Domlur",
    shortName: "EGL Domlur",
    locality: "Indiranagar / Domlur",
    category: "tech-park",
    lat: 12.9502,
    lng: 77.6425,
    address: "Intermediate Ring Rd, Domlur, Bengaluru 560071",
  },
  {
    placeId: "demo_mg_road",
    label: "MG Road Business District",
    shortName: "MG Road CBD",
    locality: "MG Road",
    category: "business-district",
    lat: 12.9756,
    lng: 77.6066,
    address: "Mahatma Gandhi Rd, Ashok Nagar, Bengaluru 560001",
  },
  {
    placeId: "demo_bms_college",
    label: "BMS College of Engineering, Basavanagudi",
    shortName: "BMSCE",
    locality: "Basavanagudi",
    category: "college",
    lat: 12.941,
    lng: 77.5655,
    address: "Bull Temple Rd, Basavanagudi, Bengaluru 560019",
  },
  {
    placeId: "demo_bagmane_constellation",
    label: "Bagmane Constellation Business Park, Marathahalli",
    shortName: "Bagmane ORR",
    locality: "Marathahalli",
    category: "tech-park",
    lat: 12.9719,
    lng: 77.6948,
    address: "Outer Ring Rd, Doddanekundi, Marathahalli, Bengaluru 560037",
  },
];

export const BENGALURU_LOCALITIES = [
  "Whitefield",
  "HSR Layout",
  "BTM Layout",
  "Bellandur",
  "Marathahalli",
  "Electronic City",
  "Koramangala",
  "Indiranagar",
] as const;

export const PROPERTY_AMENITIES = [
  "WiFi",
  "Parking",
  "Power Backup",
  "Lift",
  "Security",
  "Gym",
  "Washing Machine",
  "AC",
  "Water Purifier",
  "Balcony",
  "Gated Community",
  "CCTV",
  "Modular Kitchen",
  "Metro Nearby",
] as const;

export const TRANSPORT_MODE_LABELS: Record<TransportMode, string> = {
  metro: "Metro / Transit",
  bus: "BMTC Bus",
  bike: "Bike / Scooter",
  car: "Car",
  cab: "Cab / Auto",
  walking: "Walking",
};

export interface CostAssumptions {
  commutingDaysPerMonth: number;
  fuelPricePerLitre: number;
  bikeMileageKmPerLitre: number;
  carMileageKmPerLitre: number;
  dailyTolls: number;
  monthlyParkingOverride?: number | null;
  includePropertyParking: boolean;
  metroBaseFare: number;
  metroPerKmFare: number;
  metroMaxFare: number;
  busBaseFare: number;
  busPerKmFare: number;
  busMaxFare: number;
  cabBaseFare: number;
  cabPerKmFare: number;
  cabSurgeMultiplier: number;
  departureHour: number;
}

export const DEFAULT_COST_ASSUMPTIONS: CostAssumptions = {
  commutingDaysPerMonth: 22,
  fuelPricePerLitre: 103, // Bengaluru petrol reference ₹/L (user-configurable)
  bikeMileageKmPerLitre: 45,
  carMileageKmPerLitre: 15,
  dailyTolls: 0,
  monthlyParkingOverride: null,
  includePropertyParking: true,
  metroBaseFare: 15,
  metroPerKmFare: 2.8,
  metroMaxFare: 65,
  busBaseFare: 10,
  busPerKmFare: 1.5,
  busMaxFare: 45,
  cabBaseFare: 50,
  cabPerKmFare: 19,
  cabSurgeMultiplier: 1.15,
  departureHour: 9,
};

export interface RankingWeights {
  trueCost: number;
  commute: number;
  amenities: number;
  preferences: number;
}

export const DEFAULT_RANKING_WEIGHTS: RankingWeights = {
  trueCost: 0.4,
  commute: 0.3,
  amenities: 0.15,
  preferences: 0.15,
};

export const BENGALURU_CENTER = {
  lat: 12.945,
  lng: 77.645,
};

export const DEMO_LOCALITY_COORDS: Record<string, { lat: number; lng: number }> = {
  Whitefield: { lat: 12.9698, lng: 77.7499 },
  "HSR Layout": { lat: 12.9116, lng: 77.6389 },
  "BTM Layout": { lat: 12.9166, lng: 77.6101 },
  Bellandur: { lat: 12.925, lng: 77.6762 },
  Marathahalli: { lat: 12.9591, lng: 77.6974 },
  "Electronic City": { lat: 12.8452, lng: 77.6602 },
  Koramangala: { lat: 12.9352, lng: 77.6245 },
  Indiranagar: { lat: 12.9784, lng: 77.6408 },
};
