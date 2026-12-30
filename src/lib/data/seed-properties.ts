import type { FurnishingType, ListingStatus } from "@/lib/constants";
import type { PropertyDTO } from "@/lib/types";

export interface SeedPropertyInput {
  demoKey: string;
  title: string;
  description: string;
  address: string;
  locality: string;
  lat: number;
  lng: number;
  bhk: number;
  areaSqFt: number;
  rent: number;
  maintenance: number;
  parkingFee: number;
  deposit: number;
  furnishing: FurnishingType;
  amenities: string[];
  images: Array<{ url: string; alt: string; credit?: string }>;
  status: ListingStatus;
  rejectionReason?: string;
  viewsCount: number;
  savesCount: number;
  availableFrom: string;
}

const LOCAL_PHOTO_POOL = [
  { url: "/images/properties/living-modern-1.jpg", alt: "Modern sunlit living room with balcony" },
  { url: "/images/properties/exterior-society-6.jpg", alt: "Gated residential building surrounded by greenery" },
  { url: "/images/properties/balcony-greenery-7.jpg", alt: "Covered balcony overlooking Bengaluru tree canopy" },
  { url: "/images/properties/kitchen-modular-5.jpg", alt: "Compact modular kitchen with granite countertop" },
];

function pickImages(seed: number) {
  const first = LOCAL_PHOTO_POOL[seed % LOCAL_PHOTO_POOL.length]!;
  const second = LOCAL_PHOTO_POOL[(seed + 1) % LOCAL_PHOTO_POOL.length]!;
  const third = LOCAL_PHOTO_POOL[(seed + 2) % LOCAL_PHOTO_POOL.length]!;
  return [first, second, third].map((img) => ({
    ...img,
    credit: "TrueStay AI-generated demo architectural illustration",
  }));
}

interface RawSpec {
  locality: string;
  street: string;
  title: string;
  lat: number;
  lng: number;
  bhk: number;
  sqft: number;
  rent: number;
  maint: number;
  park: number;
  dep: number;
  furn: FurnishingType;
  amen: string[];
  status?: ListingStatus;
  reject?: string;
}

const RAW_SPECS: RawSpec[] = [
  // WHITEFIELD (8)
  { locality: "Whitefield", street: "ITPB Main Rd, Pattandur Agrahara", title: "Sunlit 1BHK Walkable to ITPL Gate 2", lat: 12.9879, lng: 77.7392, bhk: 1, sqft: 560, rent: 15500, maint: 1500, park: 0, dep: 60000, furn: "semi-furnished", amen: ["WiFi", "Power Backup", "Lift", "Security", "Metro Nearby", "Water Purifier"] },
  { locality: "Whitefield", street: "Borewell Rd, Nallurhalli", title: "Cozy 1BHK with Balcony Near Nallurhalli Metro", lat: 12.9762, lng: 77.7289, bhk: 1, sqft: 540, rent: 14200, maint: 1200, park: 500, dep: 55000, furn: "semi-furnished", amen: ["Lift", "Security", "Balcony", "Metro Nearby", "CCTV"] },
  { locality: "Whitefield", street: "Hope Farm Junction", title: "Value 2BHK Corner Flat in Gated Society", lat: 12.9841, lng: 77.7524, bhk: 2, sqft: 1080, rent: 24500, maint: 3200, park: 1500, dep: 100000, furn: "semi-furnished", amen: ["Parking", "Power Backup", "Lift", "Security", "Gym", "Gated Community", "Balcony"] },
  { locality: "Whitefield", street: "Brookefield, Kundalahalli Gate", title: "Bright 2BHK with Modular Kitchen Near Kundalahalli", lat: 12.9668, lng: 77.7165, bhk: 2, sqft: 1020, rent: 27000, maint: 2800, park: 1000, dep: 120000, furn: "fully-furnished", amen: ["WiFi", "AC", "Washing Machine", "Modular Kitchen", "Power Backup", "Parking", "Lift"] },
  { locality: "Whitefield", street: "Kadugodi Main Rd", title: "Budget 1BHK Studio Near Kadugodi Tree Park", lat: 12.9992, lng: 77.7611, bhk: 1, sqft: 450, rent: 11800, maint: 800, park: 0, dep: 40000, furn: "unfurnished", amen: ["Security", "Water Purifier", "Metro Nearby"] },
  { locality: "Whitefield", street: "Varthur Main Rd, Ramagondanahalli", title: "Spacious 3BHK Family Residence with Club Access", lat: 12.9522, lng: 77.7429, bhk: 3, sqft: 1540, rent: 36500, maint: 4500, park: 2000, dep: 180000, furn: "semi-furnished", amen: ["Parking", "Power Backup", "Gym", "Lift", "Security", "Gated Community", "Balcony", "CCTV"] },
  { locality: "Whitefield", street: "Immadihalli Cross Rd", title: "Quiet 2BHK Retreat Near Whitefield Railway", lat: 12.9711, lng: 77.7568, bhk: 2, sqft: 980, rent: 21500, maint: 2000, park: 1000, dep: 80000, furn: "semi-furnished", amen: ["Parking", "Balcony", "Power Backup", "Water Purifier", "CCTV"] },
  { locality: "Whitefield", street: "Hoodi Circle, ITPL Rd", title: "Modern 1BHK Loft Near Hoodi Metro Station", lat: 12.9918, lng: 77.7161, bhk: 1, sqft: 600, rent: 17500, maint: 1800, park: 500, dep: 70000, furn: "fully-furnished", amen: ["WiFi", "AC", "Lift", "Metro Nearby", "Washing Machine", "Security"], status: "pending" },

  // HSR LAYOUT (7)
  { locality: "HSR Layout", street: "Sector 2, 27th Main Rd", title: "Airy 1BHK Independent Floor in HSR Sector 2", lat: 12.9125, lng: 77.6512, bhk: 1, sqft: 580, rent: 18500, maint: 1000, park: 500, dep: 75000, furn: "semi-furnished", amen: ["WiFi", "Balcony", "Water Purifier", "Power Backup", "Security"] },
  { locality: "HSR Layout", street: "Sector 1, Agara Lake Rd", title: "Lakeside 2BHK with Covered Parking & Lift", lat: 12.9212, lng: 77.6425, bhk: 2, sqft: 1120, rent: 32000, maint: 3000, park: 1500, dep: 150000, furn: "fully-furnished", amen: ["Parking", "Lift", "Power Backup", "AC", "Gym", "Modular Kitchen", "Balcony", "CCTV"] },
  { locality: "HSR Layout", street: "Sector 7, 14th Main Rd", title: "Compact 1BHK Near HSR BDA Complex", lat: 12.9089, lng: 77.6378, bhk: 1, sqft: 500, rent: 16800, maint: 1200, park: 0, dep: 65000, furn: "fully-furnished", amen: ["WiFi", "Washing Machine", "Water Purifier", "Security", "Balcony"] },
  { locality: "HSR Layout", street: "Sector 3, 19th Main Rd", title: "Corner 2BHK Sunlit Apartment with Study Nook", lat: 12.9154, lng: 77.6329, bhk: 2, sqft: 1050, rent: 28500, maint: 2200, park: 1000, dep: 120000, furn: "semi-furnished", amen: ["Parking", "Lift", "Power Backup", "Balcony", "Modular Kitchen", "CCTV"] },
  { locality: "HSR Layout", street: "Haralur Main Rd, Eastwood Layout", title: "Value 2BHK Near Kudlu & Bellandur Shortcut", lat: 12.9022, lng: 77.6584, bhk: 2, sqft: 1010, rent: 23500, maint: 2500, park: 1000, dep: 100000, furn: "semi-furnished", amen: ["Parking", "Gated Community", "Security", "Power Backup", "Gym", "Lift"] },
  { locality: "HSR Layout", street: "Sector 4, 15th Cross Rd", title: "Premium 3BHK Full-Floor Home with Terrace", lat: 12.9182, lng: 77.6391, bhk: 3, sqft: 1620, rent: 46000, maint: 3500, park: 2000, dep: 220000, furn: "fully-furnished", amen: ["Parking", "AC", "Power Backup", "Modular Kitchen", "Balcony", "Lift", "CCTV", "Security"] },
  { locality: "HSR Layout", street: "Sector 6, Outer Ring Rd", title: "Sleek 1BHK Serviced Suite for ORR Commuters", lat: 12.9142, lng: 77.6245, bhk: 1, sqft: 560, rent: 19200, maint: 1800, park: 500, dep: 75000, furn: "fully-furnished", amen: ["WiFi", "AC", "Washing Machine", "Lift", "Security"], status: "pending" },

  // BTM LAYOUT (7)
  { locality: "BTM Layout", street: "2nd Stage, 7th Main Rd", title: "Budget 1BHK Ideal for Students & First Job", lat: 12.9128, lng: 77.6095, bhk: 1, sqft: 480, rent: 12000, maint: 800, park: 0, dep: 45000, furn: "semi-furnished", amen: ["Water Purifier", "Security", "Balcony", "CCTV"] },
  { locality: "BTM Layout", street: "1st Stage, 29th Main Near Udupi Garden", title: "Smart 1BHK Close to Silk Board & Christ Univ", lat: 12.9186, lng: 77.6119, bhk: 1, sqft: 520, rent: 13800, maint: 1000, park: 500, dep: 50000, furn: "semi-furnished", amen: ["WiFi", "Security", "Water Purifier", "Metro Nearby", "Balcony"] },
  { locality: "BTM Layout", street: "2nd Stage, Lakeview Rd", title: "Renovated 2BHK Overlooking Madiwala Park", lat: 12.9076, lng: 77.6152, bhk: 2, sqft: 980, rent: 22500, maint: 1800, park: 1000, dep: 90000, furn: "semi-furnished", amen: ["Parking", "Balcony", "Power Backup", "Lift", "Water Purifier", "CCTV"] },
  { locality: "BTM Layout", street: "1st Stage, Tavarekere Main Rd", title: "Affordable 1RK Studio Walkable to Forum Mall", lat: 12.9271, lng: 77.6099, bhk: 1, sqft: 390, rent: 11200, maint: 600, park: 0, dep: 35000, furn: "fully-furnished", amen: ["WiFi", "Washing Machine", "Security", "Water Purifier"] },
  { locality: "BTM Layout", street: "2nd Stage, 16th Main Rd", title: "Bright 2BHK Furnished Flat for Shared Living", lat: 12.9142, lng: 77.6048, bhk: 2, sqft: 1040, rent: 25500, maint: 2000, park: 1000, dep: 100000, furn: "fully-furnished", amen: ["WiFi", "Washing Machine", "AC", "Lift", "Power Backup", "Security", "Modular Kitchen"] },
  { locality: "BTM Layout", street: "4th Stage, Bilekahalli Border", title: "Quiet 2BHK Unfurnished Flat in Low-Rise Block", lat: 12.8998, lng: 77.6091, bhk: 2, sqft: 950, rent: 18000, maint: 1200, park: 500, dep: 75000, furn: "unfurnished", amen: ["Parking", "Water Purifier", "CCTV", "Balcony"] },
  { locality: "BTM Layout", street: "1st Stage, 1st Cross", title: "Unverified Duplicate Listing Sample", lat: 12.921, lng: 77.612, bhk: 1, sqft: 480, rent: 10500, maint: 500, park: 0, dep: 30000, furn: "unfurnished", amen: ["Security"], status: "rejected", reject: "Duplicate listing photos detected and exact apartment address missing unit verification." },

  // BELLANDUR (7)
  { locality: "Bellandur", street: "Green Glen Layout, Main Ave", title: "Walk-to-Ecospace 1BHK in Green Glen Layout", lat: 12.9234, lng: 77.6742, bhk: 1, sqft: 590, rent: 18500, maint: 1800, park: 500, dep: 75000, furn: "semi-furnished", amen: ["Lift", "Power Backup", "Security", "Balcony", "Water Purifier", "Gated Community"] },
  { locality: "Bellandur", street: "Ecospace Rear Gate, Devarabisanahalli", title: "Modern 2BHK Facing Tech Park Walkway", lat: 12.9288, lng: 77.6845, bhk: 2, sqft: 1150, rent: 33500, maint: 3800, park: 1500, dep: 150000, furn: "fully-furnished", amen: ["Parking", "Gym", "Power Backup", "Lift", "AC", "Gated Community", "Security", "Modular Kitchen"] },
  { locality: "Bellandur", street: "Sarjapur Main Rd, Kaikondrahalli", title: "Value 2BHK Near Kaikondrahalli Lake Trail", lat: 12.9125, lng: 77.6798, bhk: 2, sqft: 1080, rent: 26000, maint: 2900, park: 1000, dep: 110000, furn: "semi-furnished", amen: ["Parking", "Balcony", "Gym", "Power Backup", "Lift", "Gated Community", "CCTV"] },
  { locality: "Bellandur", street: "Iblur Junction, ORR", title: "Compact 1BHK Furnished Near Iblur Park", lat: 12.9219, lng: 77.6656, bhk: 1, sqft: 540, rent: 17000, maint: 1500, park: 500, dep: 65000, furn: "fully-furnished", amen: ["WiFi", "AC", "Lift", "Security", "Washing Machine"] },
  { locality: "Bellandur", street: "Bellandur Central, Near Central Mall", title: "Spacious 3BHK Corner Residence with Gym", lat: 12.9278, lng: 77.6712, bhk: 3, sqft: 1580, rent: 42000, maint: 4800, park: 2000, dep: 200000, furn: "semi-furnished", amen: ["Parking", "Power Backup", "Gym", "Lift", "Gated Community", "Security", "Balcony", "CCTV"] },
  { locality: "Bellandur", street: "Kasavanahalli Main Rd", title: "Budget 2BHK with Balcony in Calm By-lane", lat: 12.9052, lng: 77.6761, bhk: 2, sqft: 1000, rent: 22500, maint: 2000, park: 1000, dep: 90000, furn: "semi-furnished", amen: ["Parking", "Balcony", "Power Backup", "Water Purifier", "Security"] },
  { locality: "Bellandur", street: "Ambalipura Village Rd", title: "Sunlit 1BHK Boutique Flat (Pending Review)", lat: 12.9195, lng: 77.6689, bhk: 1, sqft: 550, rent: 16200, maint: 1400, park: 500, dep: 60000, furn: "semi-furnished", amen: ["WiFi", "Lift", "Security", "Balcony"], status: "pending" },

  // MARATHAHALLI (7)
  { locality: "Marathahalli", street: "Spice Garden Layout, 2nd Cross", title: "Affordable 1BHK Near Spice Garden Bus Stop", lat: 12.9539, lng: 77.7014, bhk: 1, sqft: 510, rent: 13500, maint: 1100, park: 0, dep: 50000, furn: "semi-furnished", amen: ["Power Backup", "Lift", "Security", "Water Purifier", "CCTV"] },
  { locality: "Marathahalli", street: "AECS Layout, C Block", title: "Quiet 2BHK Family Flat in AECS Layout", lat: 12.9632, lng: 77.7118, bhk: 2, sqft: 1090, rent: 24500, maint: 2400, park: 1000, dep: 100000, furn: "semi-furnished", amen: ["Parking", "Balcony", "Lift", "Power Backup", "Security", "Modular Kitchen"] },
  { locality: "Marathahalli", street: "Munnekolala, Lakshminarayana Temple Rd", title: "Budget 1BHK Walkable to ORR Tech Parks", lat: 12.9564, lng: 77.7052, bhk: 1, sqft: 470, rent: 12500, maint: 900, park: 0, dep: 45000, furn: "unfurnished", amen: ["Security", "Water Purifier", "CCTV"] },
  { locality: "Marathahalli", street: "Doddanekundi, Near Bagmane Park", title: "Modern 2BHK Just 6 Min from Bagmane ORR", lat: 12.9712, lng: 77.6978, bhk: 2, sqft: 1140, rent: 27800, maint: 2600, park: 1200, dep: 115000, furn: "fully-furnished", amen: ["WiFi", "Parking", "Gym", "Power Backup", "Lift", "AC", "Gated Community", "Security"] },
  { locality: "Marathahalli", street: "Kalamandir, Outer Ring Rd", title: "Furnished 1BHK Loft Near Kalamandir Flyover", lat: 12.9508, lng: 77.6991, bhk: 1, sqft: 560, rent: 16000, maint: 1400, park: 500, dep: 60000, furn: "fully-furnished", amen: ["WiFi", "Washing Machine", "Lift", "Security", "Power Backup"] },
  { locality: "Marathahalli", street: "Panathur Main Rd, Kadubeesanahalli", title: "Spacious 3BHK Near Kadubeesanahalli Bridge", lat: 12.9369, lng: 77.7019, bhk: 3, sqft: 1480, rent: 35500, maint: 4000, park: 1500, dep: 160000, furn: "semi-furnished", amen: ["Parking", "Gym", "Gated Community", "Power Backup", "Lift", "Balcony", "Security"] },
  { locality: "Marathahalli", street: "Kundalahalli Colony, 3rd Main", title: "Listing Missing Deposit Breakdown", lat: 12.9612, lng: 77.7189, bhk: 2, sqft: 980, rent: 21000, maint: 0, park: 0, dep: 0, furn: "semi-furnished", amen: ["Lift", "Security"], status: "rejected", reject: "Maintenance and refundable deposit terms were left ambiguous. Please update and resubmit." },

  // ELECTRONIC CITY (6)
  { locality: "Electronic City", street: "Phase 1, Neeladri Nagar", title: "Clean 1BHK Walkable to Neeladri Food Street", lat: 12.8421, lng: 77.6512, bhk: 1, sqft: 540, rent: 11200, maint: 1100, park: 0, dep: 40000, furn: "semi-furnished", amen: ["WiFi", "Lift", "Power Backup", "Security", "Balcony", "Water Purifier"] },
  { locality: "Electronic City", street: "Phase 1, Near Infosys Gate 1", title: "Spacious 2BHK in Electronic City Gated Enclave", lat: 12.8492, lng: 77.6634, bhk: 2, sqft: 1110, rent: 17500, maint: 2500, park: 1000, dep: 70000, furn: "semi-furnished", amen: ["Parking", "Gym", "Gated Community", "Power Backup", "Lift", "Balcony", "Security"] },
  { locality: "Electronic City", street: "Phase 2, Ananth Nagar", title: "Ultra-Budget 1BHK for Tech Park Interns", lat: 12.8408, lng: 77.6745, bhk: 1, sqft: 460, rent: 9500, maint: 700, park: 0, dep: 30000, furn: "unfurnished", amen: ["Security", "Water Purifier", "CCTV"] },
  { locality: "Electronic City", street: "Doddathoguru, Phase 1", title: "Furnished 2BHK with AC & Covered Car Park", lat: 12.8562, lng: 77.6579, bhk: 2, sqft: 1060, rent: 20500, maint: 2200, park: 1000, dep: 80000, furn: "fully-furnished", amen: ["WiFi", "AC", "Parking", "Lift", "Power Backup", "Washing Machine", "Security"] },
  { locality: "Electronic City", street: "Shikaripalya Main Rd", title: "Sunlit 3BHK Family Apartment with Clubhouse", lat: 12.8389, lng: 77.6612, bhk: 3, sqft: 1510, rent: 26500, maint: 3500, park: 1500, dep: 110000, furn: "semi-furnished", amen: ["Parking", "Gym", "Gated Community", "Power Backup", "Lift", "Balcony", "CCTV"] },
  { locality: "Electronic City", street: "Phase 1, Velankani Drive", title: "Modern Studio Apartment Near Tech Campus", lat: 12.8468, lng: 77.6661, bhk: 1, sqft: 490, rent: 12800, maint: 1200, park: 500, dep: 45000, furn: "fully-furnished", amen: ["WiFi", "Lift", "Power Backup", "Security", "Metro Nearby"], status: "pending" },

  // KORAMANGALA (6)
  { locality: "Koramangala", street: "6th Block, 17th Cross", title: "Boutique 1BHK in Leafy Koramangala 6th Block", lat: 12.9389, lng: 77.6242, bhk: 1, sqft: 560, rent: 22500, maint: 1500, park: 500, dep: 100000, furn: "fully-furnished", amen: ["WiFi", "Balcony", "AC", "Washing Machine", "Security", "Water Purifier"] },
  { locality: "Koramangala", street: "4th Block, 80 Feet Rd", title: "Designer 2BHK Close to Cafes & Start-up Hubs", lat: 12.9331, lng: 77.6269, bhk: 2, sqft: 1140, rent: 38000, maint: 2800, park: 1500, dep: 180000, furn: "fully-furnished", amen: ["WiFi", "AC", "Parking", "Modular Kitchen", "Power Backup", "Lift", "Balcony"] },
  { locality: "Koramangala", street: "SG Palya, 1st Main", title: "Walkable 1BHK Near Christ University Gate 3", lat: 12.9338, lng: 77.6085, bhk: 1, sqft: 510, rent: 16500, maint: 900, park: 0, dep: 60000, furn: "semi-furnished", amen: ["WiFi", "Security", "Water Purifier", "Balcony", "CCTV"] },
  { locality: "Koramangala", street: "1st Block, Jakkasandra Extension", title: "Peaceful 2BHK Near Sarjapur Signal & Wipro Park", lat: 12.9261, lng: 77.6324, bhk: 2, sqft: 1060, rent: 29500, maint: 2200, park: 1000, dep: 125000, furn: "semi-furnished", amen: ["Parking", "Balcony", "Power Backup", "Lift", "Security", "Water Purifier"] },
  { locality: "Koramangala", street: "8th Block, Near Forum Mall", title: "Compact 1BHK with Rooftop Deck Access", lat: 12.9378, lng: 77.6149, bhk: 1, sqft: 520, rent: 19500, maint: 1300, park: 500, dep: 80000, furn: "semi-furnished", amen: ["WiFi", "Lift", "Security", "Balcony", "CCTV"] },
  { locality: "Koramangala", street: "3rd Block, 100 Feet Rd", title: "Unrealistic Pricing Submission Sample", lat: 12.9295, lng: 77.6212, bhk: 3, sqft: 1800, rent: 3200, maint: 0, park: 0, dep: 0, furn: "fully-furnished", amen: ["Gym", "AC"], status: "rejected", reject: "Listed monthly rent appears to be a typo or placeholder. Please verify actual rent and deposit." },

  // INDIRANAGAR (6)
  { locality: "Indiranagar", street: "12th Main, HAL 2nd Stage", title: "Tree-Lined 1BHK Walkable to Indiranagar Metro", lat: 12.9718, lng: 77.6412, bhk: 1, sqft: 600, rent: 24000, maint: 1600, park: 500, dep: 110000, furn: "semi-furnished", amen: ["WiFi", "Balcony", "Metro Nearby", "Security", "Power Backup", "Water Purifier"] },
  { locality: "Indiranagar", street: "CMH Rd, Defence Colony", title: "Executive 2BHK with Calm Defence Colony Views", lat: 12.9746, lng: 77.6459, bhk: 2, sqft: 1220, rent: 41000, maint: 3200, park: 1500, dep: 200000, furn: "fully-furnished", amen: ["WiFi", "AC", "Parking", "Modular Kitchen", "Power Backup", "Lift", "Balcony", "Security"] },
  { locality: "Indiranagar", street: "Domlur 2nd Stage, Near EGL", title: "Walk-to-EGL 1BHK Ideal for Tech Consultants", lat: 12.9562, lng: 77.6388, bhk: 1, sqft: 550, rent: 19500, maint: 1500, park: 500, dep: 80000, furn: "semi-furnished", amen: ["WiFi", "Balcony", "Power Backup", "Lift", "Security", "Water Purifier"] },
  { locality: "Indiranagar", street: "Double Rd, Indiranagar Stage 1", title: "Sunlit 2BHK Vintage-Modern Home with Study", lat: 12.9772, lng: 77.6352, bhk: 2, sqft: 1090, rent: 34500, maint: 2200, park: 1000, dep: 160000, furn: "semi-furnished", amen: ["Parking", "Metro Nearby", "Balcony", "Modular Kitchen", "Power Backup", "Security"] },
  { locality: "Indiranagar", street: "Jeevan Bima Nagar, 10th Main", title: "Smart Budget 1BHK Adjacent to Indiranagar", lat: 12.9669, lng: 77.6542, bhk: 1, sqft: 520, rent: 16800, maint: 1200, park: 500, dep: 65000, furn: "semi-furnished", amen: ["Metro Nearby", "Power Backup", "Security", "Water Purifier", "Balcony"], status: "pending" },
  { locality: "Indiranagar", street: "HAL 3rd Stage, New Tippasandra", title: "Value 2BHK with Quick Access to Bagmane & Metro", lat: 12.9735, lng: 77.6594, bhk: 2, sqft: 1020, rent: 24500, maint: 1900, park: 1000, dep: 100000, furn: "semi-furnished", amen: ["Parking", "Metro Nearby", "Balcony", "Power Backup", "Water Purifier", "CCTV"] },
];

export const SEED_PROPERTIES: SeedPropertyInput[] = RAW_SPECS.map((s, idx) => ({
  demoKey: `truestay-demo-${String(idx + 1).padStart(3, "0")}`,
  title: s.title,
  description: `Demonstration listing (fictional sample data for college project evaluation). Located at ${s.street}, ${s.locality}, Bengaluru. This ${s.bhk}BHK ${s.furn} home covers approximately ${s.sqft} sq.ft. with thoughtfully chosen amenities including ${s.amen.slice(0, 4).join(", ")}. Monthly maintenance and parking are itemized transparently alongside refundable security deposit.`,
  address: `${s.street}, ${s.locality}, Bengaluru, Karnataka`,
  locality: s.locality,
  lat: s.lat,
  lng: s.lng,
  bhk: s.bhk,
  areaSqFt: s.sqft,
  rent: s.rent,
  maintenance: s.maint,
  parkingFee: s.park,
  deposit: s.dep,
  furnishing: s.furn,
  amenities: s.amen,
  images: pickImages(idx),
  status: s.status ?? "approved",
  rejectionReason: s.reject,
  viewsCount: 25 + ((idx * 37) % 180),
  savesCount: 3 + ((idx * 13) % 34),
  availableFrom: "Immediate (Demo)",
}));

// Extra rejection specimen + pending specimen to reach 54 total
SEED_PROPERTIES.push(
  {
    demoKey: "truestay-demo-050",
    title: "Cozy 1BHK Near HSR Sector 2 Park (Pending)",
    description: "Demonstration listing awaiting admin approval. Walkable to Agara junction and HSR cafes with reliable water supply and quiet residential street.",
    address: "18th Main Rd, Sector 2, HSR Layout, Bengaluru, Karnataka",
    locality: "HSR Layout",
    lat: 12.9114,
    lng: 77.6488,
    bhk: 1,
    areaSqFt: 540,
    rent: 15800,
    maintenance: 1200,
    parkingFee: 500,
    deposit: 60000,
    furnishing: "semi-furnished",
    amenities: ["WiFi", "Power Backup", "Security", "Balcony"],
    images: pickImages(50),
    status: "pending",
    viewsCount: 8,
    savesCount: 1,
    availableFrom: "Next Month (Demo)",
  },
  {
    demoKey: "truestay-demo-051",
    title: "Spacious 2BHK Near Bellandur Lake (Archived Sample)",
    description: "Demonstration archived listing kept for owner dashboard lifecycle illustration.",
    address: "Lake Rd, Bellandur, Bengaluru, Karnataka",
    locality: "Bellandur",
    lat: 12.9295,
    lng: 77.6725,
    bhk: 2,
    areaSqFt: 1090,
    rent: 28000,
    maintenance: 3000,
    parkingFee: 1000,
    deposit: 120000,
    furnishing: "semi-furnished",
    amenities: ["Parking", "Lift", "Security", "Balcony"],
    images: pickImages(51),
    status: "archived",
    viewsCount: 92,
    savesCount: 14,
    availableFrom: "Unavailable (Demo)",
  },
  {
    demoKey: "truestay-demo-052",
    title: "Incomplete Address Draft Listing",
    description: "Demonstration listing rejected during moderation because verified street landmark was missing.",
    address: "Near main road, Whitefield, Bengaluru",
    locality: "Whitefield",
    lat: 12.9712,
    lng: 77.7421,
    bhk: 1,
    areaSqFt: 490,
    rent: 13000,
    maintenance: 1000,
    parkingFee: 0,
    deposit: 50000,
    furnishing: "unfurnished",
    amenities: ["Security"],
    images: pickImages(52),
    status: "rejected",
    rejectionReason: "Address is too vague. Please add building name and nearest cross road before resubmitting.",
    viewsCount: 4,
    savesCount: 0,
    availableFrom: "Immediate (Demo)",
  },
  {
    demoKey: "truestay-demo-053",
    title: "Sunlit 2BHK Near BTM Water Tank Junction",
    description: "Demonstration listing with bright cross ventilation, balcony facing park, quick access to Silk Board Metro corridor and Christ University.",
    address: "2nd Main, BTM 2nd Stage, Bengaluru, Karnataka",
    locality: "BTM Layout",
    lat: 12.9151,
    lng: 77.6122,
    bhk: 2,
    areaSqFt: 1030,
    rent: 23000,
    maintenance: 1800,
    parkingFee: 800,
    deposit: 95000,
    furnishing: "semi-furnished",
    amenities: ["Parking", "Balcony", "Power Backup", "Lift", "Metro Nearby", "Water Purifier"],
    images: pickImages(53),
    status: "approved",
    viewsCount: 112,
    savesCount: 22,
    availableFrom: "Immediate (Demo)",
  },
  {
    demoKey: "truestay-demo-054",
    title: "Calm 1BHK Walkable to Whitefield Tech Corridor",
    description: "Demonstration listing in a clean boutique building close to ITPL back gate, ideal for solo renters prioritizing low commute fatigue.",
    address: "ECC Rd, Whitefield, Bengaluru, Karnataka",
    locality: "Whitefield",
    lat: 12.9781,
    lng: 77.7426,
    bhk: 1,
    areaSqFt: 550,
    rent: 15000,
    maintenance: 1300,
    parkingFee: 500,
    deposit: 55000,
    furnishing: "fully-furnished",
    amenities: ["WiFi", "Washing Machine", "Lift", "Power Backup", "Security", "Balcony"],
    images: pickImages(54),
    status: "approved",
    viewsCount: 145,
    savesCount: 29,
    availableFrom: "Immediate (Demo)",
  }
);

/**
 * Converts seed data into in-memory PropertyDTOs (with clearly flagged isDemoData: true)
 * ONLY used as a read-only fallback when MONGODB_URI is not configured in DEMO_MODE.
 */
export function getDemoFallbackProperties(): PropertyDTO[] {
  const now = new Date().toISOString();
  return SEED_PROPERTIES.map((p, i) => ({
    _id: `demo_${String(i + 1).padStart(3, "0")}`,
    ownerId: "demo_owner_001",
    ownerName: "Meera Nair (Demo Owner)",
    title: p.title,
    description: p.description,
    address: p.address,
    locality: p.locality,
    coordinates: { lat: p.lat, lng: p.lng },
    bhk: p.bhk,
    areaSqFt: p.areaSqFt,
    rent: p.rent,
    maintenance: p.maintenance,
    parkingFee: p.parkingFee,
    deposit: p.deposit,
    furnishing: p.furnishing,
    amenities: p.amenities,
    images: p.images,
    status: p.status,
    rejectionReason: p.rejectionReason,
    viewsCount: p.viewsCount,
    savesCount: p.savesCount,
    isDemoData: true,
    availableFrom: p.availableFrom,
    createdAt: now,
    updatedAt: now,
  }));
}
