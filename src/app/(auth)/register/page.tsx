"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { ArrowUpRight, Building2, Eye, EyeOff, Home } from "lucide-react";
import { BrandLogo } from "@/components/layout/navbar";
import { useAppContext } from "@/components/providers/auth-context";
import { Button } from "@/components/ui/button";
import { Input, Label } from "@/components/ui/input";
import { toast } from "sonner";

export default function RegisterPage() {
  const router = useRouter();
  const { refreshUser } = useAppContext();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPw, setShowPw] = useState(false);
  const [phone, setPhone] = useState("");
  const [role, setRole] = useState<"renter" | "owner">("renter");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, email, password, phone, role }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Registration failed.");
        return;
      }
      await refreshUser();
      toast.success("Account created!");
      router.push(role === "owner" ? "/owner" : "/renter");
    } catch {
      setError("Network error. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen grid lg:grid-cols-2 bg-[#f5f2e9]">
      {/* Left Cinematic Image */}
      <div className="relative hidden lg:flex flex-col justify-between p-10 m-3 rounded-[32px] overflow-hidden bg-[#102c26] text-white">
        <Image
          src="/images/hero/locality-whitefield.jpg"
          alt="Modern Bengaluru residential towers surrounded by greenery"
          fill
          priority
          sizes="50vw"
          className="object-cover"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-[#102c26]/95 via-[#102c26]/45 to-[#102c26]/55" />
        <div className="relative z-10">
          <BrandLogo inverted />
        </div>
        <div className="relative z-10 space-y-4 max-w-md">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-[#d8f36a] px-3 py-1 text-[11px] font-bold text-[#102c26]">
            Renters & Property Owners
          </span>
          <h2 className="font-display text-4xl font-extrabold leading-[1.08] tracking-tight">
            Renting made <span className="text-[#d8f36a]">transparent.</span>
          </h2>
          <p className="text-sm text-[#d4ded8] leading-relaxed">
            Compare true monthly budgets as a renter, or submit verified listings as a property owner.
          </p>
        </div>
      </div>

      {/* Right Form */}
      <div className="flex flex-col justify-center items-center px-6 py-10">
        <div className="w-full max-w-md space-y-5">
          <div className="lg:hidden mb-2">
            <BrandLogo />
          </div>

          <div className="space-y-1">
            <h1 className="font-display text-3xl font-extrabold text-[#102c26]">Create account</h1>
            <p className="text-sm text-[#5c665f]">Choose your role to get started in under a minute.</p>
          </div>

          {error && (
            <div className="rounded-xl border border-[#fecdca] bg-[#fef3f2] px-4 py-2.5 text-xs font-medium text-[#b42318]">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4 rounded-3xl border border-[#dfd8c7] bg-white p-6 sm:p-7 shadow-sm">
            <div className="space-y-1.5">
              <Label>Account Type</Label>
              <div className="grid grid-cols-2 gap-2.5">
                <button
                  type="button"
                  onClick={() => setRole("renter")}
                  className={`flex items-center justify-center gap-2 rounded-xl border py-2.5 text-xs font-bold cursor-pointer transition-all ${
                    role === "renter"
                      ? "bg-[#102c26] border-[#102c26] text-[#d8f36a]"
                      : "bg-[#fbf9f4] border-[#dfd8c7] text-[#3a443e] hover:border-[#102c26]/40"
                  }`}
                >
                  <Home className="h-3.5 w-3.5" /> Renter
                </button>
                <button
                  type="button"
                  onClick={() => setRole("owner")}
                  className={`flex items-center justify-center gap-2 rounded-xl border py-2.5 text-xs font-bold cursor-pointer transition-all ${
                    role === "owner"
                      ? "bg-[#102c26] border-[#102c26] text-[#d8f36a]"
                      : "bg-[#fbf9f4] border-[#dfd8c7] text-[#3a443e] hover:border-[#102c26]/40"
                  }`}
                >
                  <Building2 className="h-3.5 w-3.5" /> Owner
                </button>
              </div>
              <p className="text-[11px] text-[#5c665f]">
                Admin accounts are provisioned server-side and cannot be registered publicly.
              </p>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="reg-name">Full Name</Label>
              <Input id="reg-name" required value={name} onChange={(e) => setName(e.target.value)} placeholder="Ananya Rao" />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="reg-email">Email</Label>
              <Input id="reg-email" type="email" required value={email} onChange={(e) => setEmail(e.target.value)} placeholder="ananya@example.com" />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="reg-phone">Phone (optional)</Label>
              <Input id="reg-phone" value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="+91 98..." />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="reg-password">Password</Label>
              <div className="relative">
                <Input
                  id="reg-password"
                  type={showPw ? "text" : "password"}
                  required
                  minLength={8}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Min 8 chars, include a number"
                  className="pr-10"
                />
                <button
                  type="button"
                  onClick={() => setShowPw((v) => !v)}
                  aria-label={showPw ? "Hide password" : "Show password"}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-[#5c665f] hover:text-[#102c26] cursor-pointer"
                >
                  {showPw ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </div>

            <Button type="submit" size="lg" variant="lime" className="w-full" disabled={loading}>
              {loading ? "Creating account..." : "Create Account"}
              {!loading && <ArrowUpRight className="h-4 w-4" />}
            </Button>
          </form>

          <p className="text-center text-sm text-[#5c665f]">
            Already registered?{" "}
            <Link href="/login" className="font-bold text-[#102c26] underline underline-offset-4 hover:text-[#1a4037]">
              Sign in
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}
