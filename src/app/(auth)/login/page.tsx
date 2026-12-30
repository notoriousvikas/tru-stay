"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { ArrowUpRight, Building2, Eye, EyeOff, Loader2, Shield, ShieldCheck, User, Zap } from "lucide-react";
import { BrandLogo } from "@/components/layout/navbar";
import { useAppContext } from "@/components/providers/auth-context";
import { Button } from "@/components/ui/button";
import { Input, Label } from "@/components/ui/input";
import { toast } from "sonner";

export default function LoginPage() {
  const router = useRouter();
  const { refreshUser } = useAppContext();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPw, setShowPw] = useState(false);
  const [loading, setLoading] = useState(false);
  const [demoLoadingRole, setDemoLoadingRole] = useState<"renter" | "owner" | "admin" | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function handleDemoLogin(role: "renter" | "owner" | "admin") {
    setDemoLoadingRole(role);
    setError(null);
    try {
      const res = await fetch("/api/auth/demo-login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ role }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Demo login failed.");
        return;
      }
      await refreshUser();
      toast.success(`Signed in as ${data.user.name} (Demo)`);
      if (data.user.role === "admin") router.push("/admin");
      else if (data.user.role === "owner") router.push("/owner");
      else router.push("/renter");
    } catch {
      setError("Network error. Please try again.");
    } finally {
      setDemoLoadingRole(null);
    }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Sign in failed.");
        return;
      }
      await refreshUser();
      toast.success(`Welcome back, ${data.user.name}`);
      if (data.user.role === "admin") router.push("/admin");
      else if (data.user.role === "owner") router.push("/owner");
      else router.push("/renter");
    } catch {
      setError("Network error. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen grid lg:grid-cols-2 bg-[#f5f2e9]">
      {/* Left Cinematic Architectural Visual */}
      <div className="relative hidden lg:flex flex-col justify-between p-10 m-3 rounded-[32px] overflow-hidden bg-[#102c26] text-white">
        <Image
          src="/images/hero/cta-architecture-night.jpg"
          alt="Modern Bengaluru residential building at dusk"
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
            <ShieldCheck className="h-3.5 w-3.5" />
            Verified Bengaluru Listings
          </span>
          <h2 className="font-display text-4xl font-extrabold leading-[1.08] tracking-tight">
            Find your home. Know your <span className="text-[#d8f36a]">real cost.</span>
          </h2>
          <p className="text-sm text-[#d4ded8] leading-relaxed">
            Access your saved homes, commute presets, direct owner messaging, and tru-stay AI assistant.
          </p>
        </div>
      </div>

      {/* Right Form Panel */}
      <div className="flex flex-col justify-center items-center px-6 py-12">
        <div className="w-full max-w-md space-y-6">
          <div className="lg:hidden mb-4">
            <BrandLogo />
          </div>

          <div className="space-y-1.5">
            <h1 className="font-display text-3xl font-extrabold text-[#102c26]">Welcome back</h1>
            <p className="text-sm text-[#5c665f]">Sign in to continue to your tru-stay workspace.</p>
          </div>

          {error && (
            <div className="rounded-xl border border-[#fecdca] bg-[#fef3f2] px-4 py-2.5 text-xs font-medium text-[#b42318]">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4 rounded-3xl border border-[#dfd8c7] bg-white p-6 sm:p-8 shadow-sm">
            <div className="space-y-1.5">
              <Label htmlFor="login-email">Email Address</Label>
              <Input
                id="login-email"
                type="email"
                required
                autoComplete="email"
                placeholder="you@example.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="login-password">Password</Label>
              <div className="relative">
                <Input
                  id="login-password"
                  type={showPw ? "text" : "password"}
                  required
                  autoComplete="current-password"
                  placeholder="••••••••"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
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
              {loading ? "Signing in..." : "Sign in"}
              {!loading && <ArrowUpRight className="h-4 w-4" />}
            </Button>
          </form>

          <div className="rounded-3xl border border-[#dfd8c7] bg-[#fbf9f4] p-4 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-wider text-[#102c26]">
                <Zap className="h-3.5 w-3.5 text-[#c88b52]" />
                Quick Demo Login
              </div>
              <span className="rounded-full bg-[#e6eee9] px-2.5 py-0.5 text-[10px] font-bold text-[#102c26]">
                1-Click Access
              </span>
            </div>

            <div className="grid grid-cols-3 gap-2">
              {(
                [
                  {
                    role: "renter" as const,
                    label: "Renter",
                    sub: "Search & Pay",
                    icon: User,
                    email: "renter@truestay.demo",
                  },
                  {
                    role: "owner" as const,
                    label: "Owner",
                    sub: "Wallet & Ads",
                    icon: Building2,
                    email: "owner@truestay.demo",
                  },
                  {
                    role: "admin" as const,
                    label: "Admin",
                    sub: "Moderation",
                    icon: Shield,
                    email: "admin@truestay.demo",
                  },
                ]
              ).map((item) => {
                const Icon = item.icon;
                const busy = demoLoadingRole === item.role;
                return (
                  <button
                    key={item.role}
                    type="button"
                    onClick={() => handleDemoLogin(item.role)}
                    disabled={demoLoadingRole !== null || loading}
                    title={`Sign in as ${item.email}`}
                    className="group flex flex-col items-center gap-1 rounded-2xl border border-[#dfd8c7] bg-white px-2.5 py-3 text-center transition-all hover:border-[#102c26] hover:bg-[#102c26] hover:text-white disabled:opacity-60 cursor-pointer shadow-xs"
                  >
                    <span className="flex h-8 w-8 items-center justify-center rounded-full bg-[#e6eee9] text-[#102c26] transition-colors group-hover:bg-[#d8f36a]">
                      {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Icon className="h-4 w-4" />}
                    </span>
                    <span className="text-xs font-extrabold">{item.label}</span>
                    <span className="text-[10px] text-[#5c665f] group-hover:text-[#c7d3cc]">
                      {busy ? "Signing in…" : item.sub}
                    </span>
                  </button>
                );
              })}
            </div>

            <div className="text-[11px] text-[#5c665f] text-center">
              Demo mode only · No password required · Real HTTP-only session cookie
            </div>
          </div>

          <p className="text-center text-sm text-[#5c665f]">
            New to tru-stay?{" "}
            <Link href="/register" className="font-bold text-[#102c26] underline underline-offset-4 hover:text-[#1a4037]">
              Create an account
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}
