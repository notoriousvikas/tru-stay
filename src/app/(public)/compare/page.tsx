import { Suspense } from "react";
import { loadApprovedProperties } from "@/lib/db/property-service";
import { CompareClient } from "@/components/property/compare-client";
import { Skeleton } from "@/components/ui/card";

export const dynamic = "force-dynamic";

export default async function ComparePage() {
  const { properties } = await loadApprovedProperties();
  return (
    <Suspense fallback={<div className="mx-auto max-w-7xl px-4 py-8"><Skeleton className="h-96 w-full" /></div>}>
      <CompareClient availableProperties={properties} />
    </Suspense>
  );
}
