import { describe, expect, it } from "vitest";
import { hashPassword, verifyPassword } from "@/lib/auth/password";
import { signSessionToken, verifySessionToken } from "@/lib/auth/jwt";
import { canApproveListing, canEditListing, isSameOriginMutation } from "@/lib/auth/session";

describe("Authentication & Authorization", () => {
  it("hashes and verifies passwords securely", async () => {
    const hash = await hashPassword("MySecurePass1!");
    expect(hash).not.toBe("MySecurePass1!");
    expect(await verifyPassword("MySecurePass1!", hash)).toBe(true);
    expect(await verifyPassword("WrongPassword", hash)).toBe(false);
  });

  it("signs and verifies JWT sessions and rejects tampered tokens", async () => {
    const token = await signSessionToken({
      sub: "507f1f77bcf86cd799439011",
      email: "renter@truestay.demo",
      name: "Arjun",
      role: "renter",
    });
    const decoded = await verifySessionToken(token);
    expect(decoded?.role).toBe("renter");
    expect(decoded?.email).toBe("renter@truestay.demo");

    const tampered = `${token.slice(0, -4)}xxxx`;
    expect(await verifySessionToken(tampered)).toBeNull();
  });

  it("enforces owner resource isolation and admin-only listing approval", () => {
    const ownerA = { sub: "owner-a", email: "a@demo.com", name: "A", role: "owner" as const };
    const renter = { sub: "renter-1", email: "r@demo.com", name: "R", role: "renter" as const };
    const admin = { sub: "admin-1", email: "ad@demo.com", name: "Admin", role: "admin" as const };

    expect(canEditListing(ownerA, "owner-a")).toBe(true);
    expect(canEditListing(ownerA, "owner-b")).toBe(false);
    expect(canEditListing(renter, "owner-a")).toBe(false);
    expect(canEditListing(admin, "owner-b")).toBe(true);

    expect(canApproveListing(ownerA)).toBe(false);
    expect(canApproveListing(renter)).toBe(false);
    expect(canApproveListing(admin)).toBe(true);
  });

  it("rejects cross-origin mutation requests (CSRF protection)", () => {
    const goodReq = new Request("http://localhost:3000/api/user/saved", {
      method: "POST",
      headers: { origin: "http://localhost:3000" },
    });
    const badReq = new Request("http://localhost:3000/api/user/saved", {
      method: "POST",
      headers: { origin: "https://evil-attacker.example" },
    });
    expect(isSameOriginMutation(goodReq)).toBe(true);
    expect(isSameOriginMutation(badReq)).toBe(false);
  });
});
