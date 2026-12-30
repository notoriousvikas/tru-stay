"use client";

import Image from "next/image";
import { SmartLink } from "@/components/ui/smart-link";
import { Bookmark, Clock, GitCompareArrows, MapPin, Megaphone } from "lucide-react";
import type { RankedPropertyResult } from "@/lib/types";
import { useAppContext } from "@/components/providers/auth-context";
import { Badge } from "@/components/ui/card";
import { cn, formatINR, formatMinutes } from "@/lib/utils";
import { TiltCard3D } from "@/components/motion/tilt-3d";

export function FeaturedHomeCard({
  item,
  anchorPlaceId,
}: {
  item: RankedPropertyResult;
  anchorPlaceId: string;
}) {
  const { savedIds, toggleSave, compareIds, toggleCompare } = useAppContext();
  const { property, commute, cost, score } = item;
  const isSaved = savedIds.has(property._id);
  const isCompared = compareIds.includes(property._id);
  const href = `/properties/${property._id}?anchor=${anchorPlaceId}&mode=metro`;
  const prefetchApi = `/api/properties/${property._id}`;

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
    <TiltCard3D maxTilt={5}>
    <article
      className={cn(
        "group flex h-full flex-col overflow-hidden rounded-[26px] border bg-white shadow-[0_6px_24px_rgba(16,44,38,0.06)] transition-shadow duration-300 hover:shadow-[0_22px_48px_rgba(16,44,38,0.14)]",
        item.isSponsored ? "border-[#c88b52]/80 bg-[#fffdf8]" : "border-[#e3dccb]"
      )}
    >
      <div className="relative h-56 overflow-hidden bg-[#ebe6d8]">
        <SmartLink href={href} prefetchApiUrl={prefetchApi} onClick={trackAdClick} className="block h-full w-full">
          <Image
            src={property.images[0]?.url || "/images/properties/living-modern-1.jpg"}
            alt={property.images[0]?.alt || property.title}
            fill
            sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
            className="object-cover transition-transform duration-500 group-hover:scale-105"
          />
        </SmartLink>
        <div className="pointer-events-none absolute inset-x-0 top-0 h-20 bg-gradient-to-b from-[#102c26]/55 to-transparent" />
        <div className="absolute top-3 left-3 flex flex-wrap gap-1.5">
          {item.isSponsored && (
            <span className="inline-flex items-center gap-1 rounded-full bg-[#c88b52] px-2.5 py-0.5 text-[10px] font-extrabold uppercase tracking-wider text-white shadow-sm">
              <Megaphone className="h-2.5 w-2.5" />
              Sponsored
            </span>
          )}
          <Badge variant="navy">{property.bhk} BHK</Badge>
          {score.totalScore >= 78 && (
            <Badge variant="lime">Best Value</Badge>
          )}
        </div>
        <div className="absolute top-3 right-3 flex gap-1.5">
          <button
            type="button"
            onClick={() => toggleSave(property._id)}
            aria-label={isSaved ? "Unsave property" : "Save property"}
            className={cn(
              "flex h-8 w-8 items-center justify-center rounded-full backdrop-blur-md transition-colors cursor-pointer",
              isSaved
                ? "bg-[#d8f36a] text-[#102c26]"
                : "bg-[#102c26]/55 text-white hover:bg-[#102c26]/85"
            )}
          >
            <Bookmark className={cn("h-3.5 w-3.5", isSaved && "fill-current")} />
          </button>
          <button
            type="button"
            onClick={() => toggleCompare(property._id)}
            aria-label={isCompared ? "Remove from compare" : "Add to compare"}
            className={cn(
              "flex h-8 w-8 items-center justify-center rounded-full backdrop-blur-md transition-colors cursor-pointer",
              isCompared
                ? "bg-[#d8f36a] text-[#102c26]"
                : "bg-[#102c26]/55 text-white hover:bg-[#102c26]/85"
            )}
          >
            <GitCompareArrows className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>

      <SmartLink href={href} prefetchApiUrl={prefetchApi} onClick={trackAdClick} className="flex flex-1 flex-col justify-between p-5 gap-4">
        <div className="space-y-1">
          <div className="flex items-center gap-1.5 text-xs font-medium text-[#5c665f]">
            <MapPin className="h-3.5 w-3.5 text-[#102c26]" />
            <span>{property.locality}</span>
            <span>·</span>
            <span className="capitalize">{property.furnishing.replace("-", " ")}</span>
          </div>
          <h3 className="font-display text-lg font-bold text-[#102c26] leading-snug line-clamp-1 group-hover:text-[#1a4037]">
            {property.title}
          </h3>
          {item.isSponsored && item.adHeadline && (
            <p className="text-[11px] font-semibold text-[#8c5420] line-clamp-1">
              {item.adHeadline}
            </p>
          )}
        </div>

        <div className="flex items-end justify-between pt-3.5 border-t border-[#ebe6d8]">
          <div>
            <div className="text-[10px] font-bold uppercase tracking-widest text-[#5c665f]">
              True Monthly Cost
            </div>
            <div className="font-display text-2xl font-extrabold text-[#102c26] tabular-nums leading-tight mt-0.5">
              {formatINR(cost.trueMonthlyCost)}
              <span className="text-xs font-medium text-[#5c665f]">/mo</span>
            </div>
            <div className="text-[11px] text-[#5c665f] tabular-nums mt-0.5">
              Rent {formatINR(property.rent)} + Travel {formatINR(cost.monthlyTransportCost)}
            </div>
          </div>

          <div className="text-right space-y-1">
            <span className="inline-flex items-center gap-1 rounded-full bg-[#f7ebde] px-2.5 py-1 text-xs font-bold text-[#8c5420]">
              <Clock className="h-3 w-3" />
              {formatMinutes(commute.durationMinutes)}
            </span>
            <div className="text-[11px] font-semibold text-[#5c665f]">
              Score {score.totalScore}/100
            </div>
          </div>
        </div>
      </SmartLink>
    </article>
    </TiltCard3D>
  );
}
