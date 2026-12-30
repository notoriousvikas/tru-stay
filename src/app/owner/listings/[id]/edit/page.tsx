"use client";

import { use, useEffect, useState } from "react";
import { OwnerPropertyForm } from "@/components/property/owner-property-form";
import { Card, Skeleton } from "@/components/ui/card";
import type { PropertyDTO } from "@/lib/types";

export default function EditListingPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const [property, setProperty] = useState<PropertyDTO | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetch(`/api/owner/properties/${id}`)
      .then(async (res) => {
        const d = await res.json();
        if (!res.ok) throw new Error(d.error || "Could not load listing");
        setProperty(d.property);
      })
      .catch((e) => setError(e instanceof Error ? e.message : "Error loading listing"));
  }, [id]);

  if (error) {
    return <Card className="p-6 text-sm text-[#991b1b] bg-[#fef2f2] border-[#fecaca]">{error}</Card>;
  }
  if (!property) {
    return <Skeleton className="h-96 w-full" />;
  }

  return (
    <div className="space-y-5">
      <div>
        <h1 className="font-display text-2xl font-bold text-[#102c26]">Edit Listing</h1>
        <p className="text-sm text-[#5c665f] mt-1">Changes to approved listings require admin re-verification.</p>
      </div>
      <OwnerPropertyForm existing={property} />
    </div>
  );
}
