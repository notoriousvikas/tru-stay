import { describe, expect, it } from "vitest";
import { publicRegisterSchema } from "@/schemas/auth";
import { propertyInputSchema } from "@/schemas/property";
import { compareRequestSchema } from "@/schemas/search";

describe("Zod Validation Schemas", () => {
  it("blocks admin role creation on public registration", () => {
    const res = publicRegisterSchema.safeParse({
      name: "Sneaky User",
      email: "sneaky@example.com",
      password: "Password123",
      role: "admin",
    });
    expect(res.success).toBe(false);
  });

  it("accepts valid renter and owner public registration", () => {
    expect(
      publicRegisterSchema.safeParse({
        name: "Riya",
        email: "riya@example.com",
        password: "Password123",
        role: "renter",
      }).success
    ).toBe(true);

    expect(
      publicRegisterSchema.safeParse({
        name: "Kiran",
        email: "kiran@example.com",
        password: "Password123",
        role: "owner",
      }).success
    ).toBe(true);
  });

  it("rejects coordinates outside Bengaluru region", () => {
    const res = propertyInputSchema.safeParse({
      title: "Mumbai Apartment Wrong City",
      description: "This listing is accidentally placed far outside Bengaluru city bounds.",
      address: "Bandra West, Mumbai",
      locality: "Whitefield",
      coordinates: { lat: 19.076, lng: 72.877 },
      bhk: 2,
      rent: 25000,
      furnishing: "semi-furnished",
      images: [{ url: "/images/properties/living-modern-1.jpg", alt: "Living" }],
    });
    expect(res.success).toBe(false);
  });

  it("enforces 2 to 4 properties on comparison requests", () => {
    expect(compareRequestSchema.safeParse({ propertyIds: ["a"] }).success).toBe(false);
    expect(compareRequestSchema.safeParse({ propertyIds: ["a", "b", "c", "d", "e"] }).success).toBe(false);
    expect(compareRequestSchema.safeParse({ propertyIds: ["a", "b"] }).success).toBe(true);
  });
});
