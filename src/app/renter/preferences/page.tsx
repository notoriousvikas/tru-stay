"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { BENGALURU_ANCHORS, TRANSPORT_MODE_LABELS, type TransportMode } from "@/lib/constants";
import { useAppContext } from "@/components/providers/auth-context";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input, Label } from "@/components/ui/input";
import { StyledSelect } from "@/components/ui/select";
import { toast } from "sonner";

export default function PreferencesPage() {
  const { user, loadingUser, refreshUser } = useAppContext();
  const [anchorPlaceId, setAnchorPlaceId] = useState(BENGALURU_ANCHORS[0]!.placeId);
  const [mode, setMode] = useState<TransportMode>("metro");
  const [maxBudget, setMaxBudget] = useState("25000");
  const [maxCommute, setMaxCommute] = useState("40");
  const [days, setDays] = useState("22");
  const [fuelPrice, setFuelPrice] = useState("103");
  const [bikeMileage, setBikeMileage] = useState("45");
  const [carMileage, setCarMileage] = useState("15");
  const [dailyTolls, setDailyTolls] = useState("0");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!user?.preferences) return;
    const p = user.preferences;
    if (p.anchor?.placeId) setAnchorPlaceId(p.anchor.placeId);
    if (p.transportMode) setMode(p.transportMode);
    if (p.maxTrueMonthlyBudget) setMaxBudget(String(p.maxTrueMonthlyBudget));
    if (p.maxCommuteMinutes) setMaxCommute(String(p.maxCommuteMinutes));
    if (p.commutingDaysPerMonth) setDays(String(p.commutingDaysPerMonth));
    if (p.fuelPricePerLitre) setFuelPrice(String(p.fuelPricePerLitre));
    if (p.bikeMileageKmPerLitre) setBikeMileage(String(p.bikeMileageKmPerLitre));
    if (p.carMileageKmPerLitre) setCarMileage(String(p.carMileageKmPerLitre));
    if (p.dailyTolls !== undefined) setDailyTolls(String(p.dailyTolls));
  }, [user]);

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    try {
      const preset = BENGALURU_ANCHORS.find((a) => a.placeId === anchorPlaceId) ?? BENGALURU_ANCHORS[0]!;
      const res = await fetch("/api/user/preferences", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          anchor: { placeId: preset.placeId, label: preset.label, lat: preset.lat, lng: preset.lng },
          transportMode: mode,
          maxTrueMonthlyBudget: Number(maxBudget) || 25000,
          maxCommuteMinutes: Number(maxCommute) || 40,
          commutingDaysPerMonth: Math.max(1, Math.min(31, Number(days) || 22)),
          fuelPricePerLitre: Number(fuelPrice) || 103,
          bikeMileageKmPerLitre: Number(bikeMileage) || 45,
          carMileageKmPerLitre: Number(carMileage) || 15,
          dailyTolls: Number(dailyTolls) || 0,
        }),
      });
      if (res.ok) {
        await refreshUser();
        toast.success("Preferences updated");
      } else {
        const d = await res.json().catch(() => ({}));
        toast.error(d.error || "Could not save preferences.");
      }
    } finally {
      setSaving(false);
    }
  }

  if (!user && !loadingUser) {
    return (
      <Card className="p-8 text-center space-y-3">
        <p className="text-sm text-[#5c665f]">Sign in to save your default anchor and travel-cost assumptions.</p>
        <Button asChild size="sm"><Link href="/login">Sign in</Link></Button>
      </Card>
    );
  }

  return (
    <div className="space-y-5 w-full max-w-5xl">
      <div>
        <h1 className="font-display text-2xl font-bold text-[#102c26]">Travel & Budget Preferences</h1>
        <p className="text-sm text-[#5c665f]">Used as defaults in tru-stay Search, Recommendations, and AI Assistant.</p>
      </div>
      <Card className="p-6">
        <form onSubmit={handleSave} className="space-y-4">
          <div className="space-y-1.5">
            <Label htmlFor="pref-anchor">Default Workplace / College Anchor</Label>
            <StyledSelect
              id="pref-anchor"
              value={anchorPlaceId}
              onValueChange={setAnchorPlaceId}
              options={BENGALURU_ANCHORS.map((a) => ({
                value: a.placeId,
                label: a.shortName,
                description: a.label,
                badge: a.category.replace("-", " "),
              }))}
            />
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="pref-mode">Default Transport Mode</Label>
              <StyledSelect
                id="pref-mode"
                value={mode}
                onValueChange={(v) => setMode(v as TransportMode)}
                options={(Object.keys(TRANSPORT_MODE_LABELS) as TransportMode[]).map((m) => ({
                  value: m,
                  label: TRANSPORT_MODE_LABELS[m],
                }))}
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="pref-days">Commuting Days / Month</Label>
              <Input id="pref-days" type="number" min={1} max={31} value={days} onChange={(e) => setDays(e.target.value)} />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="pref-budget">Max True Monthly Budget (₹)</Label>
              <Input id="pref-budget" type="number" value={maxBudget} onChange={(e) => setMaxBudget(e.target.value)} />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="pref-commute">Max One-Way Commute (min)</Label>
              <Input id="pref-commute" type="number" value={maxCommute} onChange={(e) => setMaxCommute(e.target.value)} />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="pref-fuel">Fuel Price (₹/L)</Label>
              <Input id="pref-fuel" type="number" value={fuelPrice} onChange={(e) => setFuelPrice(e.target.value)} />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="pref-tolls">Daily Tolls (₹)</Label>
              <Input id="pref-tolls" type="number" value={dailyTolls} onChange={(e) => setDailyTolls(e.target.value)} />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="pref-bike">Bike Mileage (km/L)</Label>
              <Input id="pref-bike" type="number" value={bikeMileage} onChange={(e) => setBikeMileage(e.target.value)} />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="pref-car">Car Mileage (km/L)</Label>
              <Input id="pref-car" type="number" value={carMileage} onChange={(e) => setCarMileage(e.target.value)} />
            </div>
          </div>
          <Button type="submit" disabled={saving}>{saving ? "Saving..." : "Save Preferences"}</Button>
        </form>
      </Card>
    </div>
  );
}
