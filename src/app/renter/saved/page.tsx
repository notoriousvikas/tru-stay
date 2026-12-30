"use client";

import Link from "next/link";
import Image from "next/image";
import { useEffect, useState } from "react";
import { Bookmark, GitCompareArrows, Trash2 } from "lucide-react";
import { useAppContext } from "@/components/providers/auth-context";
import { Badge, Card, Skeleton } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import type { PropertyDTO } from "@/lib/types";
import { formatINR } from "@/lib/utils";

export default function SavedHomesPage() {
  const { user, loadingUser, toggleSave, compareIds, toggleCompare } = useAppContext();
  const [items, setItems] = useState<PropertyDTO[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (loadingUser) return;
    if (!user) {
      setLoading(false);
      return;
    }
    fetch("/api/user/saved")
      .then((r) => r.json())
      .then((d) => setItems(d.items ?? []))
      .finally(() => setLoading(false));
  }, [user, loadingUser]);

  async function remove(id: string) {
    await toggleSave(id);
    setItems((prev) => prev.filter((p) => p._id !== id));
  }

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="font-display text-2xl font-bold text-[#102c26]">Saved Homes</h1>
          <p className="text-sm text-[#5c665f]">Shortlisted Bengaluru rentals ready to compare.</p>
        </div>
        {compareIds.length >= 2 && (
          <Button asChild size="sm" variant="navy">
            <Link href={`/compare?ids=${compareIds.join(",")}`}>
              <GitCompareArrows className="h-3.5 w-3.5" />
              Compare ({compareIds.length})
            </Link>
          </Button>
        )}
      </div>

      {!user && !loadingUser ? (
        <Card className="p-8 text-center space-y-3">
          <Bookmark className="h-8 w-8 text-[#102c26] mx-auto" />
          <p className="text-sm text-[#5c665f]">Sign in to view and manage your saved homes.</p>
          <Button asChild size="sm"><Link href="/login">Sign in</Link></Button>
        </Card>
      ) : loading ? (
        <div className="grid gap-4 sm:grid-cols-2"><Skeleton className="h-44" /><Skeleton className="h-44" /></div>
      ) : items.length === 0 ? (
        <Card className="p-8 text-center space-y-3">
          <p className="text-sm text-[#5c665f]">You haven&apos;t saved any properties yet.</p>
          <Button asChild size="sm"><Link href="/search">Explore homes</Link></Button>
        </Card>
      ) : (
        <div className={`grid gap-5 ${items.length === 1 ? "grid-cols-1" : "sm:grid-cols-2"}`}>
          {items.map((p) => (
            <Card key={p._id} className={`overflow-hidden flex ${items.length === 1 ? "flex-col sm:flex-row" : "flex-col"}`}>
              <div className={`relative bg-[#e5dfd0] shrink-0 ${items.length === 1 ? "h-52 sm:h-auto sm:w-72" : "h-44"}`}>
                <Image
                  src={p.images[0]?.url || "/images/properties/living-modern-1.jpg"}
                  alt={p.title}
                  fill
                  sizes="(max-width: 640px) 100vw, 50vw"
                  className="object-cover"
                />
                <Badge variant="navy" className="absolute top-2.5 left-2.5">{p.bhk} BHK</Badge>
              </div>
              <div className="p-4 flex flex-1 flex-col justify-between gap-3">
                <div>
                  <Link href={`/properties/${p._id}`} className="font-display font-bold text-[#102c26] hover:text-[#102c26] line-clamp-1">
                    {p.title}
                  </Link>
                  <p className="text-xs text-[#5c665f] mt-0.5">{p.locality} • Base Rent {formatINR(p.rent)} + Maint {formatINR(p.maintenance)}</p>
                </div>
                <div className="flex items-center justify-between gap-2 pt-2 border-t border-[#e7e1d2]">
                  <Button size="sm" variant={compareIds.includes(p._id) ? "navy" : "outline"} onClick={() => toggleCompare(p._id)}>
                    <GitCompareArrows className="h-3.5 w-3.5" />
                    {compareIds.includes(p._id) ? "Added" : "Compare"}
                  </Button>
                  <Button size="sm" variant="ghost" onClick={() => remove(p._id)} className="text-[#b91c1c]">
                    <Trash2 className="h-3.5 w-3.5" /> Remove
                  </Button>
                </div>
              </div>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
