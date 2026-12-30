"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { BarChart3, Building2, ClipboardCheck, Crown, Users } from "lucide-react";
import { useAppContext } from "@/components/providers/auth-context";
import { Badge, Card, Skeleton } from "@/components/ui/card";
import { Button } from "@/components/ui/button";

interface OverviewResponse {
  counts: {
    totalUsers: number;
    totalOwners: number;
    totalRenters: number;
    totalListings: number;
    pendingListings: number;
    approvedListings: number;
    rejectedListings: number;
    activeSubscriptions?: number;
    totalChatThreads?: number;
    demoRevenueINR?: number;
  };
  envStatus: {
    mongoConfigured: boolean;
    grokConfigured: boolean;
    mapsServerConfigured: boolean;
    demoMode: boolean;
    xaiModel: string;
  };
  apiUsage: { total: number; errors: number; avgMs: number };
}

export default function AdminOverviewPage() {
  const { user, loadingUser } = useAppContext();
  const [data, setData] = useState<OverviewResponse | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (loadingUser) return;
    if (!user || user.role !== "admin") return;
    fetch("/api/admin/overview")
      .then(async (r) => {
        const d = await r.json();
        if (!r.ok) throw new Error(d.error || "Failed to load admin overview.");
        setData(d);
      })
      .catch((e) => setError(e instanceof Error ? e.message : "Error"));
  }, [user, loadingUser]);

  if (!loadingUser && (!user || user.role !== "admin")) {
    return (
      <Card className="p-8 text-center space-y-3">
        <h1 className="font-display text-xl font-bold text-[#102c26]">Admin Console</h1>
        <p className="text-sm text-[#5c665f]">Sign in with your seeded administrator account to access moderation and benchmarks.</p>
        <Button asChild size="sm"><Link href="/login">Sign in</Link></Button>
      </Card>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#102c26]">Admin Overview</h1>
        <p className="text-sm text-[#5c665f] mt-1">Real database counts, moderation queue, integration health, and benchmark status.</p>
      </div>

      {error && <Card className="p-4 text-sm text-[#991b1b] bg-[#fef2f2] border-[#fecaca]">{error}</Card>}

      {!data ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {Array.from({ length: 4 }).map((_, i) => <Skeleton key={i} className="h-24" />)}
        </div>
      ) : (
        <>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <Card className="p-4">
              <div className="text-xs font-medium text-[#5c665f] flex items-center gap-1.5"><Users className="h-4 w-4 text-[#102c26]" /> Total Users</div>
              <div className="mt-1.5 font-display text-2xl font-extrabold text-[#102c26] tabular-nums">{data.counts.totalUsers}</div>
              <div className="text-[11px] text-[#5c665f]">{data.counts.totalRenters} renters • {data.counts.totalOwners} owners</div>
            </Card>
            <Card className="p-4">
              <div className="text-xs font-medium text-[#5c665f] flex items-center gap-1.5"><Building2 className="h-4 w-4 text-[#102c26]" /> Total Listings</div>
              <div className="mt-1.5 font-display text-2xl font-extrabold text-[#102c26] tabular-nums">{data.counts.totalListings}</div>
              <div className="text-[11px] text-[#5c665f]">{data.counts.approvedListings} approved • {data.counts.rejectedListings} rejected</div>
            </Card>
            <Link href="/admin/listings">
              <Card className="p-4 border-[#f5d08a] bg-[#fef3c7]/30 hover:bg-[#fef3c7]/60 transition-colors">
                <div className="text-xs font-medium text-[#92400e] flex items-center gap-1.5"><ClipboardCheck className="h-4 w-4" /> Pending Review</div>
                <div className="mt-1.5 font-display text-2xl font-extrabold text-[#92400e] tabular-nums">{data.counts.pendingListings}</div>
                <div className="text-[11px] text-[#92400e]">Click to review queue →</div>
              </Card>
            </Link>
            <Link href="/admin/logs">
              <Card className="p-4 hover:border-[#102c26]/40 transition-colors">
                <div className="text-xs font-medium text-[#5c665f] flex items-center gap-1.5"><Crown className="h-4 w-4 text-[#102c26]" /> Subscriptions</div>
                <div className="mt-1.5 font-display text-2xl font-extrabold text-[#102c26] tabular-nums">{data.counts.activeSubscriptions ?? 0}</div>
                <div className="text-[11px] text-[#5c665f]">{data.counts.totalChatThreads ?? 0} chats • ₹{(data.counts.demoRevenueINR ?? 0).toLocaleString("en-IN")} demo</div>
              </Card>
            </Link>
          </div>

          <Card className="p-5 space-y-3">
            <h2 className="font-display text-base font-bold text-[#102c26]">Integration Health (Secrets Hidden)</h2>
            <div className="flex flex-wrap gap-2">
              <Badge variant={data.envStatus.mongoConfigured ? "success" : "danger"}>
                MongoDB: {data.envStatus.mongoConfigured ? "Configured" : "Missing"}
              </Badge>
              <Badge variant={data.envStatus.grokConfigured ? "success" : "amber"}>
                Grok AI ({data.envStatus.xaiModel}): {data.envStatus.grokConfigured ? "Live" : "Fallback"}
              </Badge>
              <Badge variant={data.envStatus.mapsServerConfigured ? "success" : "amber"}>
                Google Maps Server: {data.envStatus.mapsServerConfigured ? "Live" : "Demo Estimate"}
              </Badge>
              <Badge variant="muted">DEMO_MODE: {String(data.envStatus.demoMode)}</Badge>
            </div>
          </Card>

          <div className="flex flex-wrap gap-3">
            <Button asChild><Link href="/admin/listings"><ClipboardCheck className="h-4 w-4" /> Moderate Listings</Link></Button>
            <Button asChild variant="secondary"><Link href="/admin/benchmarks"><BarChart3 className="h-4 w-4" /> Run Benchmarks</Link></Button>
            <Button asChild variant="outline"><Link href="/admin/users"><Users className="h-4 w-4" /> Manage Users</Link></Button>
          </div>
        </>
      )}
    </div>
  );
}
