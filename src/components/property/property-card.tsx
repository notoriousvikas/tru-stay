"use client";

import Image from "next/image";
import { SmartLink } from "@/components/ui/smart-link";
import { Bookmark, Clock, GitCompareArrows, MapPin, Megaphone, Navigation, Sparkles } from "lucide-react";
import { useAppContext } from "@/components/providers/auth-context";
import { Badge, Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { cn, formatINR, formatKm, formatMinutes } from "@/lib/utils";
import type { RankedPropertyResult } from "@/lib/types";
import { TRANSPORT_MODE_LABELS } from "@/lib/constants";

interface PropertyCardProps {
  item: RankedPropertyResult;
  anchorPlaceId?: string;
  highlighted?: boolean;
  onHover?: (propertyId: string | null) => void;
}

export function PropertyCard({ item, anchorPlaceId, highlighted, onHover }: PropertyCardProps) {
  const { savedIds, toggleSave, compareIds, toggleCompare } = useAppContext();
  const { property, commute, cost, score } = item;
  const isSaved = savedIds.has(property._id);
  const isCompared = compareIds.includes(property._id);
  const detailHref = `/properties/${property._id}${
    anchorPlaceId ? `?anchor=${encodeURIComponent(anchorPlaceId)}&mode=${encodeURIComponent(cost.mode)}` : ""
  }`;
  const prefetchApi = `/api/properties/${property._id}`;
  const imageUrl = property.images[0]?.url || "/images/properties/living-modern-1.jpg";
  const imageAlt = property.images[0]?.alt || property.title;

  function trackAdClick() {
    if (item.isSponsored && item.adId) {
      void fetch(`/api/ads/${item.adId}/track`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ event: "click" }),
        keepalive: true,
      }).catch(() => {});
    }
  }

  return (
    <Card
      onMouseEnter={() => onHover?.(property._id)}
      onMouseLeave={() => onHover?.(null)}
      className={cn(
        "group overflow-hidden rounded-[24px] transition-all duration-300 hover:shadow-[0_14px_34px_rgba(16,44,38,0.1)] hover:border-[#102c26]/40 flex flex-col sm:flex-row",
        item.isSponsored && "border-[#c88b52]/70 bg-[#fffdf8] shadow-[0_8px_28px_rgba(200,139,82,0.14)]",
        highlighted && "ring-2 ring-[#102c26] border-[#102c26] bg-[#fbf9f4]"
      )}
    >
      <SmartLink
        href={detailHref}
        prefetchApiUrl={prefetchApi}
        onClick={trackAdClick}
        className="relative h-52 sm:h-auto sm:w-56 shrink-0 overflow-hidden bg-[#ebe6d8] block"
      >
        <Image
          src={imageUrl}
          alt={imageAlt}
          fill
          sizes="(max-width: 640px) 100vw, 224px"
          className="object-cover transition-transform duration-500 group-hover:scale-105"
        />
        <div className="absolute top-3 left-3 flex flex-wrap gap-1.5">
          {item.isSponsored && (
            <span className="inline-flex items-center gap-1 rounded-full bg-[#c88b52] px-2.5 py-0.5 text-[10px] font-extrabold uppercase tracking-wider text-white shadow-sm">
              <Megaphone className="h-2.5 w-2.5" />
              Sponsored
            </span>
          )}
          <Badge variant="navy">{property.bhk} BHK</Badge>
          {score.totalScore >= 80 && <Badge variant="lime">Best Value</Badge>}
        </div>
        {property.isDemoData && (
          <span className="absolute bottom-2.5 left-2.5 rounded-full bg-white/90 px-2 py-0.5 text-[10px] font-semibold text-[#102c26]">
            Demo
          </span>
        )}
      </SmartLink>

      <div className="flex flex-1 flex-col justify-between p-4 sm:p-5 gap-3 min-w-0">
        <div className="space-y-2.5">
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <SmartLink href={detailHref} prefetchApiUrl={prefetchApi} onClick={trackAdClick} className="block">
                <h3 className="font-display text-base font-bold text-[#102c26] leading-snug group-hover:text-[#1a4037] transition-colors line-clamp-2">
                  {property.title}
                </h3>
              </SmartLink>
              {item.isSponsored && item.adHeadline && (
                <p className="mt-0.5 text-[11px] font-semibold text-[#8c5420] line-clamp-1">
                  {item.adHeadline}
                </p>
              )}
              <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-[#5c665f]">
                <span className="inline-flex items-center gap-1 font-medium">
                  <MapPin className="h-3 w-3 text-[#102c26]" />
                  {property.locality}
                </span>
                <span>·</span>
                <span className="capitalize">{property.furnishing.replace("-", " ")}</span>
              </div>
            </div>

            {/* Hero number: TRUE MONTHLY COST */}
            <div className="text-right shrink-0">
              <div className="text-[10px] font-bold uppercase tracking-widest text-[#5c665f]">
                True Cost
              </div>
              <div className="font-display text-xl sm:text-2xl font-extrabold text-[#102c26] tabular-nums leading-tight">
                {formatINR(cost.trueMonthlyCost)}
              </div>
              <div className="text-[10px] text-[#5c665f]">
                {cost.isFareEstimated || cost.isRouteEstimated ? "Est./month" : "Live/month"}
              </div>
            </div>
          </div>

          {/* Itemized strip */}
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 rounded-xl bg-[#f5f2e9] border border-[#e3dccb] px-3.5 py-2 text-xs">
            <div>
              <span className="text-[#5c665f]">Rent </span>
              <span className="font-bold text-[#102c26] tabular-nums">{formatINR(property.rent)}</span>
            </div>
            <div>
              <span className="text-[#5c665f]">{TRANSPORT_MODE_LABELS[cost.mode].split(" ")[0]} </span>
              <span className="font-bold text-[#102c26] tabular-nums">{formatINR(cost.monthlyTransportCost)}</span>
            </div>
            {property.maintenance > 0 && (
              <div>
                <span className="text-[#5c665f]">Maint </span>
                <span className="font-bold text-[#102c26] tabular-nums">{formatINR(property.maintenance)}</span>
              </div>
            )}
            <div className="ml-auto flex items-center gap-2.5 font-semibold">
              <span className="inline-flex items-center gap-1 text-[#8c5420]">
                <Clock className="h-3.5 w-3.5" />
                {formatMinutes(commute.durationMinutes)}
              </span>
              <span className="inline-flex items-center gap-1 text-[#5c665f]">
                <Navigation className="h-3 w-3" />
                {formatKm(commute.distanceKm)}
              </span>
            </div>
          </div>

          <div className="flex items-start gap-2 text-xs">
            <Badge
              variant={
                !score.satisfiesConstraints
                  ? "danger"
                  : score.totalScore >= 80
                    ? "lime"
                    : score.totalScore >= 65
                      ? "default"
                      : "amber"
              }
              className="shrink-0"
            >
              <Sparkles className="h-3 w-3" />
              {score.totalScore}/100
            </Badge>
            <p className="text-[#5c665f] leading-snug line-clamp-1">{score.explanation}</p>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 pt-2.5 border-t border-[#ebe6d8]">
          <div className="flex items-center gap-1.5">
            <Button
              size="sm"
              variant={isSaved ? "default" : "outline"}
              onClick={() => toggleSave(property._id)}
              aria-label={isSaved ? "Unsave property" : "Save property"}
            >
              <Bookmark className={cn("h-3.5 w-3.5", isSaved && "fill-current")} />
              {isSaved ? "Saved" : "Save"}
            </Button>
            <Button
              size="sm"
              variant={isCompared ? "lime" : "outline"}
              onClick={() => toggleCompare(property._id)}
            >
              <GitCompareArrows className="h-3.5 w-3.5" />
              {isCompared ? "Added" : "Compare"}
            </Button>
          </div>
          <Button asChild size="sm" variant="secondary">
            <SmartLink href={detailHref} prefetchApiUrl={prefetchApi}>View Details</SmartLink>
          </Button>
        </div>
      </div>
    </Card>
  );
}
