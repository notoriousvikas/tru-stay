"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { ArrowRight, Trash2 } from "lucide-react";
import { useAppContext } from "@/components/providers/auth-context";
import { Badge, Card, Skeleton } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { TRANSPORT_MODE_LABELS, type TransportMode } from "@/lib/constants";
import { formatTimestamp } from "@/lib/utils";
import { toast } from "sonner";

interface SavedSearchItem {
  id: string;
  name: string;
  anchor: { placeId: string; label: string };
  mode: TransportMode;
  filters: { maxBudget?: number; maxCommuteMinutes?: number };
  createdAt: string;
}

interface HistoryItem {
  id: string;
  query: string;
  resultCount: number;
  createdAt: string;
}

export default function SavedSearchesPage() {
  const { user, loadingUser } = useAppContext();
  const [saved, setSaved] = useState<SavedSearchItem[]>([]);
  const [history, setHistory] = useState<HistoryItem[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (loadingUser) return;
    if (!user) {
      setLoading(false);
      return;
    }
    Promise.all([
      fetch("/api/user/searches").then((r) => r.json()),
      fetch("/api/user/history").then((r) => r.json()),
    ])
      .then(([s, h]) => {
        setSaved(s.items ?? []);
        setHistory(h.searches ?? []);
      })
      .finally(() => setLoading(false));
  }, [user, loadingUser]);

  async function deleteSearch(id: string) {
    const res = await fetch(`/api/user/searches?id=${id}`, { method: "DELETE" });
    if (res.ok) {
      setSaved((prev) => prev.filter((x) => x.id !== id));
      toast.success("Saved search removed");
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-bold text-[#102c26]">Saved Searches & History</h1>
        <p className="text-sm text-[#5c665f]">Re-run your favourite anchor and commute presets in one click.</p>
      </div>

      {!user && !loadingUser ? (
        <Card className="p-8 text-center space-y-3">
          <p className="text-sm text-[#5c665f]">Sign in to save search presets.</p>
          <Button asChild size="sm"><Link href="/login">Sign in</Link></Button>
        </Card>
      ) : loading ? (
        <Skeleton className="h-48 w-full" />
      ) : (
        <>
          <section className="space-y-3">
            <h2 className="font-display text-lg font-bold text-[#102c26]">Saved Presets</h2>
            {saved.length === 0 ? (
              <Card className="p-6 text-sm text-[#5c665f]">
                No saved searches yet. Click &ldquo;Save&rdquo; on the <Link href="/search" className="text-[#102c26] underline">Search page</Link> or ask tru-stay AI to save one.
              </Card>
            ) : (
              <div className={`grid gap-3 ${saved.length === 1 ? "grid-cols-1" : "sm:grid-cols-2"}`}>
                {saved.map((s) => (
                  <Card key={s.id} className="p-4 flex items-center justify-between gap-3">
                    <div className="min-w-0">
                      <div className="font-display font-semibold text-sm text-[#102c26] truncate">{s.name}</div>
                      <div className="mt-1 flex flex-wrap gap-1.5">
                        <Badge variant="default">{TRANSPORT_MODE_LABELS[s.mode] ?? s.mode}</Badge>
                        <span className="text-xs text-[#5c665f]">{formatTimestamp(s.createdAt)}</span>
                      </div>
                    </div>
                    <div className="flex items-center gap-1.5 shrink-0">
                      <Button asChild size="sm" variant="secondary">
                        <Link href={`/search?anchor=${s.anchor.placeId}&mode=${s.mode}${s.filters.maxBudget ? `&maxBudget=${s.filters.maxBudget}` : ""}`}>
                          Run <ArrowRight className="h-3 w-3" />
                        </Link>
                      </Button>
                      <Button size="icon" variant="ghost" onClick={() => deleteSearch(s.id)} className="text-[#94a3b8] hover:text-[#b91c1c]">
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </div>
                  </Card>
                ))}
              </div>
            )}
          </section>

          <section className="space-y-3">
            <h2 className="font-display text-lg font-bold text-[#102c26]">Recent Search History</h2>
            {history.length === 0 ? (
              <Card className="p-6 text-sm text-[#5c665f]">Your recent searches will appear here.</Card>
            ) : (
              <Card className="divide-y divide-[#dfd8c7]">
                {history.map((h) => (
                  <div key={h.id} className="px-4 py-3 flex items-center justify-between text-sm">
                    <span className="text-[#102c26] font-medium truncate">{h.query}</span>
                    <span className="text-xs text-[#5c665f] shrink-0">{h.resultCount} matches • {formatTimestamp(h.createdAt)}</span>
                  </div>
                ))}
              </Card>
            )}
          </section>
        </>
      )}
    </div>
  );
}
