import mongoose from "mongoose";
import bcrypt from "bcryptjs";
import { SEED_PROPERTIES } from "../src/lib/data/seed-properties";
import { User } from "../src/models/User";
import { Property } from "../src/models/Property";
import { BenchmarkRun } from "../src/models/BenchmarkRun";
import { BENGALURU_ANCHORS } from "../src/lib/constants";
import { executeBenchmark } from "../src/lib/benchmark/runner";

// Load .env.local if present without adding extra runtime dependency
import fs from "node:fs";
import path from "node:path";

function loadEnvFile(fileName: string) {
  const fullPath = path.resolve(process.cwd(), fileName);
  if (!fs.existsSync(fullPath)) return;
  const content = fs.readFileSync(fullPath, "utf8");
  for (const line of content.split(/\r?\n/)) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#")) continue;
    const eqIdx = trimmed.indexOf("=");
    if (eqIdx === -1) continue;
    const key = trimmed.slice(0, eqIdx).trim();
    const val = trimmed.slice(eqIdx + 1).trim().replace(/^["']|["']$/g, "");
    if (!process.env[key]) {
      process.env[key] = val;
    }
  }
}

loadEnvFile(".env.local");
loadEnvFile(".env");

async function main() {
  const uri = process.env.MONGODB_URI;
  if (!uri || uri.includes("<username>")) {
    console.error("ERROR: Please configure a valid MONGODB_URI in .env.local before running the seed script.");
    process.exit(1);
  }

  console.log("Connecting to MongoDB...");
  await mongoose.connect(uri);

  const adminEmail = (process.env.SEED_ADMIN_EMAIL || "admin@truestay.demo").toLowerCase();
  const adminPassword = process.env.SEED_ADMIN_PASSWORD || "ChangeMeAdmin!2026";
  const ownerEmail = (process.env.SEED_OWNER_EMAIL || "owner@truestay.demo").toLowerCase();
  const ownerPassword = process.env.SEED_OWNER_PASSWORD || "ChangeMeOwner!2026";
  const renterEmail = (process.env.SEED_RENTER_EMAIL || "renter@truestay.demo").toLowerCase();
  const renterPassword = process.env.SEED_RENTER_PASSWORD || "ChangeMeRenter!2026";

  const [adminHash, ownerHash, renterHash] = await Promise.all([
    bcrypt.hash(adminPassword, 10),
    bcrypt.hash(ownerPassword, 10),
    bcrypt.hash(renterPassword, 10),
  ]);

  const admin = await User.findOneAndUpdate(
    { email: adminEmail },
    {
      $set: {
        name: "TrueStay Admin (Demo)",
        email: adminEmail,
        passwordHash: adminHash,
        role: "admin",
        isActive: true,
        isDemoAccount: true,
      },
    },
    { upsert: true, new: true }
  );

  const owner = await User.findOneAndUpdate(
    { email: ownerEmail },
    {
      $set: {
        name: "Meera Nair (Demo Owner)",
        email: ownerEmail,
        passwordHash: ownerHash,
        role: "owner",
        phone: "+91 98000 00001",
        isActive: true,
        isDemoAccount: true,
      },
    },
    { upsert: true, new: true }
  );

  await User.findOneAndUpdate(
    { email: renterEmail },
    {
      $set: {
        name: "Arjun Kulkarni (Demo Renter)",
        email: renterEmail,
        passwordHash: renterHash,
        role: "renter",
        phone: "+91 98000 00002",
        isActive: true,
        isDemoAccount: true,
        preferences: {
          anchor: {
            placeId: BENGALURU_ANCHORS[0]!.placeId,
            label: BENGALURU_ANCHORS[0]!.label,
            lat: BENGALURU_ANCHORS[0]!.lat,
            lng: BENGALURU_ANCHORS[0]!.lng,
          },
          maxTrueMonthlyBudget: 24000,
          maxCommuteMinutes: 40,
          preferredBhk: [1, 2],
          transportMode: "metro",
          commutingDaysPerMonth: 22,
          fuelPricePerLitre: 103,
          bikeMileageKmPerLitre: 45,
          carMileageKmPerLitre: 15,
        },
      },
    },
    { upsert: true, new: true }
  );

  console.log(`Seeded accounts: admin (${adminEmail}), owner (${ownerEmail}), renter (${renterEmail})`);

  let upserted = 0;
  for (const prop of SEED_PROPERTIES) {
    await Property.findOneAndUpdate(
      { demoKey: prop.demoKey },
      {
        $set: {
          ownerId: owner._id,
          ownerName: owner.name,
          title: prop.title,
          description: prop.description,
          address: prop.address,
          locality: prop.locality,
          location: {
            type: "Point",
            coordinates: [prop.lng, prop.lat], // GeoJSON longitude first!
          },
          bhk: prop.bhk,
          areaSqFt: prop.areaSqFt,
          rent: prop.rent,
          maintenance: prop.maintenance,
          parkingFee: prop.parkingFee,
          deposit: prop.deposit,
          furnishing: prop.furnishing,
          amenities: prop.amenities,
          images: prop.images,
          status: prop.status,
          rejectionReason: prop.rejectionReason,
          reviewedBy: prop.status === "approved" || prop.status === "rejected" ? admin._id : undefined,
          reviewedAt: prop.status === "approved" || prop.status === "rejected" ? new Date() : undefined,
          viewsCount: prop.viewsCount,
          savesCount: prop.savesCount,
          isDemoData: true,
          demoKey: prop.demoKey,
          availableFrom: prop.availableFrom,
        },
      },
      { upsert: true, new: true }
    );
    upserted += 1;
  }

  console.log(`Upserted ${upserted} clearly labelled demo properties across Bengaluru.`);

  const report = await executeBenchmark({ notes: "Initial seed benchmark run" });
  await BenchmarkRun.create({
    runBy: admin._id,
    datasetName: report.datasetName,
    propertyCount: report.propertyCount,
    scenarioCount: report.scenarioCount,
    mode: report.mode,
    metrics: report.metrics,
    testCases: report.testCases,
    conditions: report.conditions,
    notes: report.notes,
  });

  console.log("Seeded initial benchmark evaluation run.");
  await mongoose.disconnect();
  console.log("Done!");
}

main().catch((err) => {
  console.error("Seed failed:", err);
  process.exit(1);
});
