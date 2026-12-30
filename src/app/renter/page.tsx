"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { ArrowRight, Bookmark, Clock, GitCompareArrows, Search, Sparkles } from "lucide-react";
import { useAppContext } from "@/components/providers/auth-context";
import { Badge, Card, Skeleton } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { formatINR, formatMinutes } from "@/lib/utils";
import type { PropertyDTO, RankedPropertyResult } from "@/lib/types";

export default function RenterDashboardPage() {
  const { user, loadingUser, compareIds } = useAppContext();
  const [savedCount, setSavedCount] = useState(0);
  const [searchCount, setSearchCount] = useState(0);
  const [recentViewed, setRecentViewed] = useState<PropertyDTO[]>([]);
  const [recs, setRecs] = useState<RankedPropertyResult[]>([]);
  const [recSummary, setRecSummary] = useState<string>("");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    async function load() {
      setLoading(true);
      try {
        const recRes = await fetch("/api/ai/recommend", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({}),
        });
        if (recRes.ok && active) {
          const rd = await recRes.json();
          setRecs(rd.items ?? []);
          setRecSummary(rd.recommendation?.explanation ?? "");
        }

        if (user) {
          const [sRes, srRes, hRes] = await Promise.all([
            fetch("/api/user/saved"),
            fetch("/api/user/searches"),
            fetch("/api/user/history"),
          ]);
          if (sRes.ok && active) {
            const sd = await sRes.json();
            setSavedCount((sd.items ?? []).length);
          }
          if (srRes.ok && active) {
            const srd = await srRes.json();
            setSearchCount((srd.items ?? []).length);
          }
          if (hRes.ok && active) {
            const hd = await hRes.json();
            setRecentViewed(hd.recentlyViewed ?? []);
          }
        }
      } finally {
        if (active) setLoading(false);
      }
    }
    if (!loadingUser) void load();
    return () => {
      active = false;
    };
  }, [user, loadingUser]);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#102c26]">
            {user ? `Welcome, ${user.name.split(" ")[0]}` : "Renter Workspace"}
          </h1>
          <p className="text-sm text-[#5c665f] mt-1">
            Personalized True Monthly Cost recommendations and saved home searches.
          </p>
        </div>
        <div className="flex gap-2">
          <Button asChild size="sm" variant="outline">
            <Link href="/search"><Search className="h-3.5 w-3.5" /> Search Homes</Link>
          </Button>
          <Button asChild size="sm">
            <Link href="/renter/ai"><Sparkles className="h-3.5 w-3.5" /> Ask TrueStay AI</Link>
          </Button>
        </div>
      </div>

      {user && !user.hasActiveSubscription && (
        <Card className="p-4 bg-[#f0f4ef] border-[#102c26]/30 flex flex-wrap items-center justify-between gap-3">
          <div className="text-sm text-[#102c26]">
            <strong>Unlock Renter ↔ Owner Chat:</strong> Upgrade from Free Explorer to message verified property owners directly.
          </div>
          <Button asChild size="sm">
            <Link href="/pricing">View Plans</Link>
          </Button>
        </Card>
      )}

      {!loadingUser && !user && (
        <Card className="p-4 bg-[#fef3c7]/50 border-[#f5d08a] flex flex-wrap items-center justify-between gap-3">
          <p className="text-sm text-[#92400e]">
            Sign in to persist saved homes, custom commute preferences, and search history across sessions.
          </p>
          <Button asChild size="sm" variant="navy">
            <Link href="/login">Sign in</Link>
          </Button>
        </Card>
      )}

      {/* Stat cards */}
      <div className="grid gap-4 sm:grid-cols-3">
        <Link href="/renter/saved">
          <Card className="p-4 hover:border-[#102c26]/40 transition-colors">
            <div className="flex items-center justify-between text-xs text-[#5c665f] font-medium">
              <span>Saved Homes</span>
              <Bookmark className="h-4 w-4 text-[#102c26]" />
            </div>
            <div className="mt-2 font-display text-2xl font-extrabold text-[#102c26] tabular-nums">{savedCount}</div>
          </Card>
        </Link>
        <Link href="/renter/searches">
          <Card className="p-4 hover:border-[#102c26]/40 transition-colors">
            <div className="flex items-center justify-between text-xs text-[#5c665f] font-medium">
              <span>Saved Searches</span>
              <Search className="h-4 w-4 text-[#102c26]" />
            </div>
            <div className="mt-2 font-display text-2xl font-extrabold text-[#102c26] tabular-nums">{searchCount}</div>
          </Card>
        </Link>
        <Link href={`/compare${compareIds.length >= 2 ? `?ids=${compareIds.join(",")}` : ""}`}>
          <Card className="p-4 hover:border-[#102c26]/40 transition-colors">
            <div className="flex items-center justify-between text-xs text-[#5c665f] font-medium">
              <span>In Comparison Tray</span>
              <GitCompareArrows className="h-4 w-4 text-[#c88b52]" />
            </div>
            <div className="mt-2 font-display text-2xl font-extrabold text-[#102c26] tabular-nums">{compareIds.length}/4</div>
          </Card>
        </Link>
      </div>

      {/* Personalized recommendations */}
      <section className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="font-display text-lg font-bold text-[#102c26] flex items-center gap-2">
            <Sparkles className="h-4 w-4 text-[#102c26]" />
            Personalized Best-Value Picks
          </h2>
          <Link href="/search" className="text-xs font-semibold text-[#102c26] hover:underline flex items-center gap-1">
            See all <ArrowRight className="h-3 w-3" />
          </Link>
        </div>

        {recSummary && (
          <Card className="p-4 bg-[#f0f4ef] border-[#c5d6c8] text-sm text-[#1e293b] leading-relaxed">
            {recSummary}
          </Card>
        )}

        {loading ? (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {Array.from({ length: 3 }).map((_, i) => <Skeleton key={i} className="h-32 w-full" />)}
          </div>
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {recs.slice(0, 6).map((item) => (
              <Link key={item.property._id} href={`/properties/${item.property._id}`} className="block group">
                <Card className="p-4 space-y-2 h-full hover:border-[#102c26]/50 transition-colors">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <h3 className="font-display text-sm font-bold text-[#102c26] group-hover:text-[#1a4037] line-clamp-2 leading-snug">
                        {item.property.title}
                      </h3>
                      <p className="text-xs text-[#5c665f]">{item.property.locality} • {item.property.bhk}BHK</p>
                    </div>
                    <Badge variant="default">{item.score.totalScore}</Badge>
                  </div>
                  <div className="flex items-end justify-between pt-2 border-t border-[#e7e1d2]">
                    <div>
                      <div className="text-[10px] uppercase tracking-wide text-[#102c26] font-semibold">True Cost</div>
                      <div className="font-display font-extrabold text-[#102c26] tabular-nums">
                        {formatINR(item.cost.trueMonthlyCost)}/mo
                      </div>
                    </div>
                    <span className="text-xs font-medium text-[#c88b52] flex items-center gap-1">
                      <Clock className="h-3 w-3" /> {formatMinutes(item.commute.durationMinutes)}
                    </span>
                  </div>
                </Card>
              </Link>
            ))}
          </div>
        )}
      </section>

      {/* Recently Viewed (balanced 3-column row — no orphan cards) */}
      {recentViewed.length > 0 && (
        <section className="space-y-3">
          <h2 className="font-display text-lg font-bold text-[#102c26]">Recently Viewed</h2>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {recentViewed.slice(0, 3).map((p) => (
              <Link key={p._id} href={`/properties/${p._id}`}>
                <Card className="p-4 h-full hover:border-[#102c26]/50 transition-colors">
                  <div className="font-display text-sm font-bold text-[#102c26] line-clamp-2 leading-snug">{p.title}</div>
                  <div className="text-xs text-[#5c665f] mt-1">{p.locality} · Rent {formatINR(p.rent)}</div>
                </Card>
              </Link>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
