"use client";

import Image from "next/image";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Eye, Save, Send } from "lucide-react";
import {
  BENGALURU_LOCALITIES,
  DEMO_LOCALITY_COORDS,
  PROPERTY_AMENITIES,
  type FurnishingType,
} from "@/lib/constants";
import type { PropertyDTO } from "@/lib/types";
import { Badge, Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input, Label, Textarea } from "@/components/ui/input";
import { toast } from "sonner";
import { formatINR } from "@/lib/utils";

const PHOTO_PRESETS = [
  { url: "/images/properties/living-modern-1.jpg", alt: "Modern sunlit living room" },
  { url: "/images/properties/exterior-society-6.jpg", alt: "Gated residential building exterior" },
  { url: "/images/properties/balcony-greenery-7.jpg", alt: "Covered balcony overlooking trees" },
  { url: "/images/properties/kitchen-modular-5.jpg", alt: "Compact modular kitchen" },
];

export function OwnerPropertyForm({ existing }: { existing?: PropertyDTO }) {
  const router = useRouter();
  const [title, setTitle] = useState(existing?.title ?? "");
  const [description, setDescription] = useState(existing?.description ?? "");
  const [locality, setLocality] = useState(existing?.locality ?? "Whitefield");
  const [address, setAddress] = useState(existing?.address ?? "");
  const [lat, setLat] = useState(String(existing?.coordinates.lat ?? DEMO_LOCALITY_COORDS.Whitefield!.lat));
  const [lng, setLng] = useState(String(existing?.coordinates.lng ?? DEMO_LOCALITY_COORDS.Whitefield!.lng));
  const [bhk, setBhk] = useState(String(existing?.bhk ?? 1));
  const [areaSqFt, setAreaSqFt] = useState(String(existing?.areaSqFt ?? 600));
  const [rent, setRent] = useState(String(existing?.rent ?? 16000));
  const [maintenance, setMaintenance] = useState(String(existing?.maintenance ?? 1500));
  const [parkingFee, setParkingFee] = useState(String(existing?.parkingFee ?? 500));
  const [deposit, setDeposit] = useState(String(existing?.deposit ?? 60000));
  const [furnishing, setFurnishing] = useState<FurnishingType>(existing?.furnishing ?? "semi-furnished");
  const [amenities, setAmenities] = useState<string[]>(existing?.amenities ?? ["WiFi", "Security", "Power Backup"]);
  const [imageUrl, setImageUrl] = useState(existing?.images[0]?.url ?? PHOTO_PRESETS[0]!.url);
  const [availableFrom, setAvailableFrom] = useState(existing?.availableFrom ?? "Immediate");
  const [preview, setPreview] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  function handleLocalityChange(val: string) {
    setLocality(val);
    const preset = DEMO_LOCALITY_COORDS[val];
    if (preset && !existing) {
      setLat(String(preset.lat));
      setLng(String(preset.lng));
    }
  }

  function toggleAmenity(a: string) {
    setAmenities((prev) => (prev.includes(a) ? prev.filter((x) => x !== a) : [...prev, a]));
  }

  async function submit(submitForReview: boolean) {
    setSubmitting(true);
    try {
      const payload = {
        title,
        description,
        address,
        locality,
        coordinates: { lat: Number(lat), lng: Number(lng) },
        bhk: Number(bhk),
        areaSqFt: Number(areaSqFt),
        rent: Number(rent),
        maintenance: Number(maintenance),
        parkingFee: Number(parkingFee),
        deposit: Number(deposit),
        furnishing,
        amenities,
        images: [{ url: imageUrl, alt: title || "Bengaluru apartment photo" }],
        availableFrom,
        ...(existing
          ? { action: submitForReview ? "submit_for_review" : "save_draft" }
          : { submitForReview }),
      };

      const url = existing ? `/api/owner/properties/${existing._id}` : "/api/owner/properties";
      const method = existing ? "PATCH" : "POST";

      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) {
        toast.error(data.error || "Please check all required fields.");
        return;
      }
      toast.success(
        submitForReview
          ? "Submitted for admin approval! Public search shows it after review."
          : "Draft saved."
      );
      router.push("/owner");
      router.refresh();
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="space-y-5 max-w-4xl">
      {existing?.status === "rejected" && existing.rejectionReason && (
        <Card className="p-4 border-[#fecaca] bg-[#fef2f2] space-y-1">
          <div className="text-xs font-bold uppercase tracking-wide text-[#991b1b]">Rejection Reason from Admin</div>
          <p className="text-sm text-[#7f1d1d]">{existing.rejectionReason}</p>
          <p className="text-xs text-[#991b1b]">Update the fields below and click &ldquo;Submit for Approval&rdquo; to resubmit.</p>
        </Card>
      )}

      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-xs text-[#5c665f]">
          Owners cannot self-approve listings. Submitted listings enter <strong>Pending Review</strong>.
        </p>
        <Button type="button" size="sm" variant="outline" onClick={() => setPreview((v) => !v)}>
          <Eye className="h-3.5 w-3.5" />
          {preview ? "Back to Editor" : "Preview Listing"}
        </Button>
      </div>

      {preview ? (
        <Card className="overflow-hidden max-w-2xl">
          <div className="relative h-64 bg-[#e5dfd0]">
            <Image src={imageUrl} alt={title || "Preview"} fill className="object-cover" />
            <Badge variant="navy" className="absolute top-3 left-3">{bhk} BHK</Badge>
            <Badge variant="amber" className="absolute top-3 right-3">Preview</Badge>
          </div>
          <div className="p-5 space-y-3">
            <h2 className="font-display text-xl font-bold text-[#102c26]">{title || "Untitled Listing"}</h2>
            <p className="text-xs text-[#5c665f]">{address || locality}, {locality}</p>
            <div className="grid grid-cols-4 gap-2 text-xs bg-[#f5f2e9] border border-[#dfd8c7] rounded-lg p-3">
              <div><span className="text-[#5c665f] block">Rent</span><strong className="tabular-nums">{formatINR(Number(rent) || 0)}</strong></div>
              <div><span className="text-[#5c665f] block">Maint</span><strong className="tabular-nums">{formatINR(Number(maintenance) || 0)}</strong></div>
              <div><span className="text-[#5c665f] block">Parking</span><strong className="tabular-nums">{formatINR(Number(parkingFee) || 0)}</strong></div>
              <div><span className="text-[#5c665f] block">Deposit</span><strong className="tabular-nums">{formatINR(Number(deposit) || 0)}</strong></div>
            </div>
            <p className="text-sm text-[#334155] leading-relaxed">{description || "Description preview..."}</p>
            <div className="flex flex-wrap gap-1.5">
              {amenities.map((a) => <Badge key={a} variant="muted">{a}</Badge>)}
            </div>
          </div>
        </Card>
      ) : (
        <Card className="p-6 space-y-5">
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="sm:col-span-2 space-y-1.5">
              <Label htmlFor="p-title">Listing Title</Label>
              <Input id="p-title" value={title} onChange={(e) => setTitle(e.target.value)} placeholder="e.g. Sunlit 1BHK Walkable to ITPL Gate 2" />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="p-locality">Locality</Label>
              <select
                id="p-locality"
                value={locality}
                onChange={(e) => handleLocalityChange(e.target.value)}
                className="h-10 w-full rounded-lg border border-[#d5cdba] bg-white px-3 text-sm"
              >
                {BENGALURU_LOCALITIES.map((l) => <option key={l} value={l}>{l}</option>)}
              </select>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="p-furnishing">Furnishing</Label>
              <select
                id="p-furnishing"
                value={furnishing}
                onChange={(e) => setFurnishing(e.target.value as FurnishingType)}
                className="h-10 w-full rounded-lg border border-[#d5cdba] bg-white px-3 text-sm capitalize"
              >
                <option value="unfurnished">Unfurnished</option>
                <option value="semi-furnished">Semi-furnished</option>
                <option value="fully-furnished">Fully-furnished</option>
              </select>
            </div>
            <div className="sm:col-span-2 space-y-1.5">
              <Label htmlFor="p-address">Full Street Address</Label>
              <Input id="p-address" value={address} onChange={(e) => setAddress(e.target.value)} placeholder="Building name, cross road, landmark..." />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="p-lat">Latitude (Bengaluru)</Label>
              <Input id="p-lat" type="number" step="0.0001" value={lat} onChange={(e) => setLat(e.target.value)} />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="p-lng">Longitude (Bengaluru)</Label>
              <Input id="p-lng" type="number" step="0.0001" value={lng} onChange={(e) => setLng(e.target.value)} />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="p-bhk">BHK</Label>
              <Input id="p-bhk" type="number" min={1} max={4} value={bhk} onChange={(e) => setBhk(e.target.value)} />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="p-sqft">Area (sq.ft.)</Label>
              <Input id="p-sqft" type="number" min={180} value={areaSqFt} onChange={(e) => setAreaSqFt(e.target.value)} />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="p-rent">Monthly Rent (₹)</Label>
              <Input id="p-rent" type="number" min={3000} value={rent} onChange={(e) => setRent(e.target.value)} />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="p-maint">Maintenance / mo (₹)</Label>
              <Input id="p-maint" type="number" min={0} value={maintenance} onChange={(e) => setMaintenance(e.target.value)} />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="p-park">Parking Fee / mo (₹)</Label>
              <Input id="p-park" type="number" min={0} value={parkingFee} onChange={(e) => setParkingFee(e.target.value)} />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="p-dep">Refundable Deposit (₹)</Label>
              <Input id="p-dep" type="number" min={0} value={deposit} onChange={(e) => setDeposit(e.target.value)} />
            </div>
            <div className="sm:col-span-2 space-y-1.5">
              <Label htmlFor="p-avail">Availability</Label>
              <Input id="p-avail" value={availableFrom} onChange={(e) => setAvailableFrom(e.target.value)} placeholder="Immediate / Next Month" />
            </div>
            <div className="sm:col-span-2 space-y-1.5">
              <Label htmlFor="p-desc">Description</Label>
              <Textarea id="p-desc" value={description} onChange={(e) => setDescription(e.target.value)} placeholder="Describe sunlight, ventilation, connectivity, water supply, and society rules..." />
            </div>
            <div className="sm:col-span-2 space-y-2">
              <Label>Property Photo</Label>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                {PHOTO_PRESETS.map((ph) => (
                  <button
                    key={ph.url}
                    type="button"
                    onClick={() => setImageUrl(ph.url)}
                    className={`relative h-20 rounded-lg overflow-hidden border-2 cursor-pointer ${
                      imageUrl === ph.url ? "border-[#102c26]" : "border-transparent opacity-75 hover:opacity-100"
                    }`}
                  >
                    <Image src={ph.url} alt={ph.alt} fill sizes="160px" className="object-cover" />
                  </button>
                ))}
              </div>
              <Input value={imageUrl} onChange={(e) => setImageUrl(e.target.value)} placeholder="Or paste an image URL..." className="text-xs" />
            </div>
            <div className="sm:col-span-2 space-y-2">
              <Label>Amenities</Label>
              <div className="flex flex-wrap gap-1.5">
                {PROPERTY_AMENITIES.map((a) => (
                  <button
                    key={a}
                    type="button"
                    onClick={() => toggleAmenity(a)}
                    className={`rounded-full border px-2.5 py-1 text-xs font-medium cursor-pointer ${
                      amenities.includes(a)
                        ? "bg-[#102c26] text-white border-[#102c26]"
                        : "bg-white text-[#334155] border-[#d5cdba] hover:bg-[#ebe6d8]"
                    }`}
                  >
                    {a}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div className="flex flex-wrap justify-end gap-2 pt-4 border-t border-[#dfd8c7]">
            <Button type="button" variant="outline" disabled={submitting} onClick={() => submit(false)}>
              <Save className="h-4 w-4" />
              Save as Draft
            </Button>
            <Button type="button" disabled={submitting} onClick={() => submit(true)}>
              <Send className="h-4 w-4" />
              {submitting ? "Submitting..." : existing?.status === "rejected" ? "Resubmit for Approval" : "Submit for Approval"}
            </Button>
          </div>
        </Card>
      )}
    </div>
  );
}
