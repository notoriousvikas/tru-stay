"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import * as Dialog from "@radix-ui/react-dialog";
import {
  Check,
  Eye,
  Megaphone,
  MousePointerClick,
  Pause,
  Play,
  Plus,
  Sparkles,
  Square,
  TrendingUp,
  Wallet,
  X,
} from "lucide-react";
import { Card, Badge, Skeleton } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input, Label } from "@/components/ui/input";
import { StyledSelect } from "@/components/ui/select";
import { formatINR, formatTimestamp } from "@/lib/utils";
import { toast } from "sonner";

interface AdPackage {
  id: "boost_3d" | "boost_7d" | "boost_14d" | "boost_30d";
  name: string;
  durationDays: number;
  costINR: number;
  tagline: string;
  popular?: boolean;
  perks: string[];
}

interface AdCampaignDTO {
  id: string;
  ownerName: string;
  propertyId: string;
  propertyTitle: string;
  propertyLocality: string;
  propertyRent: number;
  propertyImage: string;
  headline: string;
  packageName: string;
  durationDays: number;
  costINR: number;
  placement: string;
  status: "active" | "paused" | "ended" | "cancelled";
  impressions: number;
  clicks: number;
  startsAt: string;
  endsAt: string;
}

interface PropertyOption {
  id: string;
  title: string;
  locality: string;
  rent: number;
  image: string;
}

interface Summary {
  activeCount: number;
  totalImpressions: number;
  totalClicks: number;
  ctr: number;
  totalSpend: number;
}

export function OwnerAdsClient({ isAdmin = false }: { isAdmin?: boolean }) {
  const [loading, setLoading] = useState(true);
  const [campaigns, setCampaigns] = useState<AdCampaignDTO[]>([]);
  const [properties, setProperties] = useState<PropertyOption[]>([]);
  const [packages, setPackages] = useState<AdPackage[]>([]);
  const [walletBalance, setWalletBalance] = useState(0);
  const [summary, setSummary] = useState<Summary>({
    activeCount: 0,
    totalImpressions: 0,
    totalClicks: 0,
    ctr: 0,
    totalSpend: 0,
  });

  const [createOpen, setCreateOpen] = useState(false);
  const [selectedPropertyId, setSelectedPropertyId] = useState("");
  const [selectedPackageId, setSelectedPackageId] = useState<AdPackage["id"]>("boost_7d");
  const [headline, setHeadline] = useState("Zero brokerage · Move in soon");
  const [submitting, setSubmitting] = useState(false);

  async function loadAds() {
    setLoading(true);
    try {
      const res = await fetch("/api/ads");
      const data = await res.json();
      if (res.ok) {
        setCampaigns(data.campaigns || []);
        const props: PropertyOption[] = data.properties || [];
        setProperties(props);
        setSelectedPropertyId((prev) => prev || props[0]?.id || "");
        setPackages(data.packages || []);
        setWalletBalance(Number(data.walletBalanceINR || 0));
        setSummary(
          data.summary || { activeCount: 0, totalImpressions: 0, totalClicks: 0, ctr: 0, totalSpend: 0 }
        );
      }
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void loadAds();
  }, []);

  const selectedPkg = packages.find((p) => p.id === selectedPackageId) || packages[1] || packages[0];
  const insufficient = selectedPkg ? walletBalance < selectedPkg.costINR : false;

  async function handleLaunch(e: React.FormEvent) {
    e.preventDefault();
    if (!selectedPropertyId || !selectedPkg) return;
    setSubmitting(true);
    try {
      const res = await fetch("/api/ads", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          propertyId: selectedPropertyId,
          packageId: selectedPkg.id,
          headline: headline.trim(),
          placement: "both",
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        toast.error(data.error || "Could not launch ad.");
        return;
      }
      toast.success(data.message);
      setCreateOpen(false);
      await loadAds();
    } finally {
      setSubmitting(false);
    }
  }

  async function handleAction(id: string, action: "pause" | "resume" | "end") {
    const res = await fetch(`/api/ads/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action }),
    });
    const data = await res.json();
    if (!res.ok) {
      toast.error(data.error || "Action failed.");
      return;
    }
    toast.success(data.message);
    await loadAds();
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-1.5 rounded-full bg-[#e6eee9] px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-[#102c26] mb-2">
            <Megaphone className="h-3.5 w-3.5" />
            {isAdmin ? "Platform Sponsored Ads" : "Owner Ad Manager"}
          </div>
          <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-[#102c26]">
            {isAdmin ? "Sponsored Ads Moderation" : "Sponsored Ads & Boosts"}
          </h1>
          <p className="text-sm text-[#5c665f] mt-1">
            Promote approved homes to appear <strong>on top</strong> of Search results and Featured Homes with a clear{" "}
            <strong className="text-[#8c5420]">Sponsored</strong> label.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Link
            href={isAdmin ? "/admin/payments" : "/owner/wallet"}
            className="inline-flex items-center gap-2 rounded-full border border-[#dfd8c7] bg-white px-4 py-2 text-xs font-bold text-[#102c26] hover:bg-[#f5f2e9] transition-colors"
          >
            <Wallet className="h-3.5 w-3.5 text-[#102c26]" />
            Wallet: <span className="tabular-nums">{formatINR(walletBalance)}</span>
          </Link>
          <Button
            variant="lime"
            size="sm"
            className="rounded-full shadow-sm"
            onClick={() => setCreateOpen(true)}
            disabled={properties.length === 0}
          >
            <Plus className="h-4 w-4" />
            Run New Ad
          </Button>
        </div>
      </div>

      {/* KPIs */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        <Card className="p-4 bg-[#102c26] text-white border-[#102c26]">
          <div className="flex items-center justify-between text-xs font-semibold text-[#c7d3cc]">
            <span>Active Ads</span>
            <Sparkles className="h-4 w-4 text-[#d8f36a]" />
          </div>
          <div className="mt-2 font-display text-2xl font-extrabold text-[#d8f36a] tabular-nums">
            {summary.activeCount}
          </div>
        </Card>

        <Card className="p-4">
          <div className="flex items-center justify-between text-xs font-semibold text-[#5c665f]">
            <span>Impressions</span>
            <Eye className="h-4 w-4 text-[#102c26]" />
          </div>
          <div className="mt-2 font-display text-2xl font-extrabold text-[#102c26] tabular-nums">
            {summary.totalImpressions.toLocaleString("en-IN")}
          </div>
        </Card>

        <Card className="p-4">
          <div className="flex items-center justify-between text-xs font-semibold text-[#5c665f]">
            <span>Clicks</span>
            <MousePointerClick className="h-4 w-4 text-[#c88b52]" />
          </div>
          <div className="mt-2 font-display text-2xl font-extrabold text-[#102c26] tabular-nums">
            {summary.totalClicks.toLocaleString("en-IN")}
          </div>
        </Card>

        <Card className="p-4">
          <div className="flex items-center justify-between text-xs font-semibold text-[#5c665f]">
            <span>Avg CTR</span>
            <TrendingUp className="h-4 w-4 text-[#166534]" />
          </div>
          <div className="mt-2 font-display text-2xl font-extrabold text-[#102c26] tabular-nums">
            {summary.ctr}%
          </div>
        </Card>
      </div>

      {/* Campaigns List */}
      {loading ? (
        <div className="space-y-3">
          <Skeleton className="h-24 w-full" />
          <Skeleton className="h-24 w-full" />
        </div>
      ) : campaigns.length === 0 ? (
        <Card className="p-10 text-center space-y-3 border-dashed">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-[#e6eee9] text-[#102c26]">
            <Megaphone className="h-6 w-6" />
          </div>
          <h3 className="font-display text-lg font-bold text-[#102c26]">No ad campaigns yet</h3>
          <p className="text-sm text-[#5c665f] max-w-md mx-auto">
            Launch your first Sponsored boost using your Owner Wallet balance to pin an approved listing at the top of search results and the homepage.
          </p>
          {properties.length > 0 ? (
            <Button variant="lime" size="sm" className="rounded-full" onClick={() => setCreateOpen(true)}>
              <Plus className="h-4 w-4" />
              Launch First Sponsored Ad
            </Button>
          ) : (
            <Button asChild variant="outline" size="sm" className="rounded-full">
              <Link href="/owner/listings/new">Submit a Listing First</Link>
            </Button>
          )}
        </Card>
      ) : (
        <div className="space-y-3">
          {campaigns.map((c) => {
            const ctr = c.impressions > 0 ? ((c.clicks / c.impressions) * 100).toFixed(1) : "0.0";
            return (
              <Card key={c.id} className="p-4 sm:p-5 hover:border-[#102c26]/30 transition-colors">
                <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                  <div className="flex items-start gap-3.5 min-w-0">
                    <div className="h-16 w-20 rounded-2xl overflow-hidden bg-[#ebe6d8] shrink-0">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={c.propertyImage} alt={c.propertyTitle} className="h-full w-full object-cover" />
                    </div>
                    <div className="min-w-0 space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="inline-flex items-center gap-1 rounded-full bg-[#c88b52] px-2 py-0.5 text-[10px] font-extrabold uppercase tracking-wider text-white">
                          <Megaphone className="h-2.5 w-2.5" />
                          Sponsored
                        </span>
                        <Badge
                          variant={
                            c.status === "active"
                              ? "success"
                              : c.status === "paused"
                                ? "amber"
                                : "muted"
                          }
                          className="capitalize"
                        >
                          {c.status}
                        </Badge>
                        <span className="text-xs font-semibold text-[#5c665f]">{c.packageName}</span>
                      </div>
                      <Link
                        href={`/properties/${c.propertyId}`}
                        className="font-display text-base font-bold text-[#102c26] hover:underline block truncate"
                      >
                        {c.propertyTitle}
                      </Link>
                      {c.headline && (
                        <div className="text-xs font-medium text-[#8c5420]">“{c.headline}”</div>
                      )}
                      <div className="text-[11px] text-[#5c665f]">
                        {c.propertyLocality} · Ends {formatTimestamp(c.endsAt)} · Paid {formatINR(c.costINR)}
                        {isAdmin ? ` · Owner: ${c.ownerName}` : ""}
                      </div>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center justify-between lg:justify-end gap-4 pt-3 lg:pt-0 border-t lg:border-t-0 border-[#ebe6d8]">
                    <div className="flex items-center gap-4 text-xs">
                      <div className="text-center">
                        <div className="font-display text-base font-extrabold text-[#102c26] tabular-nums">
                          {c.impressions}
                        </div>
                        <div className="text-[10px] text-[#5c665f]">Views</div>
                      </div>
                      <div className="text-center">
                        <div className="font-display text-base font-extrabold text-[#102c26] tabular-nums">
                          {c.clicks}
                        </div>
                        <div className="text-[10px] text-[#5c665f]">Clicks</div>
                      </div>
                      <div className="text-center">
                        <div className="font-display text-base font-extrabold text-[#166534] tabular-nums">
                          {ctr}%
                        </div>
                        <div className="text-[10px] text-[#5c665f]">CTR</div>
                      </div>
                    </div>

                    <div className="flex items-center gap-1.5">
                      {c.status === "active" && (
                        <Button size="sm" variant="outline" className="rounded-full" onClick={() => handleAction(c.id, "pause")}>
                          <Pause className="h-3.5 w-3.5" />
                          Pause
                        </Button>
                      )}
                      {c.status === "paused" && (
                        <Button size="sm" variant="lime" className="rounded-full" onClick={() => handleAction(c.id, "resume")}>
                          <Play className="h-3.5 w-3.5" />
                          Resume
                        </Button>
                      )}
                      {(c.status === "active" || c.status === "paused") && (
                        <Button size="sm" variant="ghost" className="rounded-full text-[#b42318]" onClick={() => handleAction(c.id, "end")}>
                          <Square className="h-3 w-3" />
                          End
                        </Button>
                      )}
                    </div>
                  </div>
                </div>
              </Card>
            );
          })}
        </div>
      )}

      {/* Launch New Ad Modal */}
      <Dialog.Root open={createOpen} onOpenChange={setCreateOpen}>
        <Dialog.Portal>
          <Dialog.Overlay className="fixed inset-0 z-50 bg-[#102c26]/55 backdrop-blur-xs" />
          <Dialog.Content className="fixed left-1/2 top-1/2 z-50 w-[94vw] max-w-2xl -translate-x-1/2 -translate-y-1/2 max-h-[92vh] overflow-y-auto rounded-3xl border border-[#dfd8c7] bg-white p-6 shadow-2xl">
            <div className="flex items-start justify-between gap-3 mb-4">
              <div>
                <Dialog.Title className="font-display text-xl font-extrabold text-[#102c26]">
                  Run a Sponsored Listing Ad
                </Dialog.Title>
                <Dialog.Description className="text-xs text-[#5c665f] mt-0.5">
                  Your listing will be pinned right on top of Search results & Featured Homes with a <strong>Sponsored</strong> label.
                </Dialog.Description>
              </div>
              <Dialog.Close asChild>
                <button type="button" className="flex h-8 w-8 items-center justify-center rounded-full bg-[#f5f2e9] text-[#102c26] cursor-pointer">
                  <X className="h-4 w-4" />
                </button>
              </Dialog.Close>
            </div>

            <form onSubmit={handleLaunch} className="space-y-5">
              <div className="space-y-1.5">
                <Label htmlFor="ad-prop">Select Approved Listing</Label>
                <StyledSelect
                  id="ad-prop"
                  value={selectedPropertyId}
                  onValueChange={setSelectedPropertyId}
                  options={properties.map((p) => ({
                    value: p.id,
                    label: p.title,
                    description: `${p.locality} · ${formatINR(p.rent)}/mo`,
                  }))}
                />
              </div>

              <div className="space-y-2">
                <Label>Choose Boost Package</Label>
                <div className="grid sm:grid-cols-2 gap-2.5">
                  {packages.map((pkg) => {
                    const active = selectedPackageId === pkg.id;
                    return (
                      <button
                        key={pkg.id}
                        type="button"
                        onClick={() => setSelectedPackageId(pkg.id)}
                        className={`relative rounded-2xl border p-3.5 text-left transition-all cursor-pointer ${
                          active
                            ? "border-[#102c26] bg-[#102c26] text-white shadow-md"
                            : "border-[#dfd8c7] bg-[#fbf9f4] text-[#102c26] hover:border-[#102c26]/40"
                        }`}
                      >
                        {pkg.popular && (
                          <span className="absolute right-3 top-3 rounded-full bg-[#d8f36a] px-2 py-0.5 text-[9px] font-extrabold uppercase text-[#102c26]">
                            Popular
                          </span>
                        )}
                        <div className="font-display text-sm font-extrabold">{pkg.name}</div>
                        <div className={`text-[11px] ${active ? "text-[#c7d3cc]" : "text-[#5c665f]"}`}>
                          {pkg.tagline}
                        </div>
                        <div className={`mt-2 font-display text-xl font-extrabold tabular-nums ${active ? "text-[#d8f36a]" : "text-[#102c26]"}`}>
                          {formatINR(pkg.costINR)}
                        </div>
                        <ul className="mt-2 space-y-1">
                          {pkg.perks.map((perk) => (
                            <li key={perk} className={`flex items-center gap-1.5 text-[10px] ${active ? "text-[#e6eee9]" : "text-[#4a544d]"}`}>
                              <Check className={`h-3 w-3 shrink-0 ${active ? "text-[#d8f36a]" : "text-[#166534]"}`} />
                              {perk}
                            </li>
                          ))}
                        </ul>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="ad-headline">Promo Headline (optional)</Label>
                <Input
                  id="ad-headline"
                  maxLength={80}
                  value={headline}
                  onChange={(e) => setHeadline(e.target.value)}
                  placeholder="e.g., Zero brokerage · Ready to move"
                />
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-[#f5f2e9] border border-[#dfd8c7] px-4 py-3 text-xs">
                <div>
                  <div className="text-[#5c665f]">Owner Wallet Balance</div>
                  <div className="font-display text-lg font-extrabold text-[#102c26] tabular-nums">
                    {formatINR(walletBalance)}
                  </div>
                </div>
                {insufficient ? (
                  <Button asChild size="sm" variant="default" className="rounded-full">
                    <Link href="/owner/wallet">
                      <Wallet className="h-3.5 w-3.5" />
                      Top Up Wallet First
                    </Link>
                  </Button>
                ) : (
                  <div className="text-right">
                    <div className="text-[#5c665f]">After Launch</div>
                    <div className="font-bold text-[#166534] tabular-nums">
                      {formatINR(walletBalance - (selectedPkg?.costINR || 0))}
                    </div>
                  </div>
                )}
              </div>

              <Button
                type="submit"
                variant="lime"
                className="w-full rounded-full"
                disabled={submitting || insufficient || !selectedPkg}
              >
                {submitting
                  ? "Launching Ad…"
                  : insufficient
                    ? "Insufficient Wallet Balance"
                    : `Pay ${formatINR(selectedPkg?.costINR || 0)} & Pin on Top`}
              </Button>
            </form>
          </Dialog.Content>
        </Dialog.Portal>
      </Dialog.Root>
    </div>
  );
}
