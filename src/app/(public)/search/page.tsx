import { Suspense } from "react";
import { BENGALURU_ANCHORS, type TransportMode } from "@/lib/constants";
import { searchAndRankProperties } from "@/lib/db/property-service";
import { SearchClient } from "@/components/search/search-client";
import { Skeleton } from "@/components/ui/card";

export const dynamic = "force-dynamic";

export default async function SearchPage({
  searchParams,
}: {
  searchParams: Promise<{ anchor?: string; mode?: string; maxBudget?: string }>;
}) {
  const sp = await searchParams;
  const preset = BENGALURU_ANCHORS.find((a) => a.placeId === sp.anchor) ?? BENGALURU_ANCHORS[0]!;
  const allowedModes: TransportMode[] = ["metro", "bus", "bike", "car", "cab", "walking"];
  const mode: TransportMode = allowedModes.includes(sp.mode as TransportMode)
    ? (sp.mode as TransportMode)
    : "metro";
  const maxBudget = sp.maxBudget && Number(sp.maxBudget) >= 3000 ? Number(sp.maxBudget) : undefined;

  const initialData = await searchAndRankProperties({
    anchor: { placeId: preset.placeId, label: preset.label, lat: preset.lat, lng: preset.lng },
    mode,
    maxBudget,
    page: 1,
    limit: 12,
  });

  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 space-y-4">
          <Skeleton className="h-24 w-full" />
          <div className="grid gap-4 lg:grid-cols-2">
            <Skeleton className="h-96 w-full" />
            <Skeleton className="h-96 w-full" />
          </div>
        </div>
      }
    >
      <SearchClient initialData={initialData} />
    </Suspense>
  );
}
