"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { Archive, Bookmark, Eye, Pencil, PlusCircle } from "lucide-react";
import { useAppContext } from "@/components/providers/auth-context";
import { ConfirmDialog, StatusBadge } from "@/components/dashboard/status-badge";
import { Card, Skeleton } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import type { PropertyDTO } from "@/lib/types";
import { formatINR } from "@/lib/utils";
import { toast } from "sonner";

export default function OwnerDashboardPage() {
  const { user, loadingUser } = useAppContext();
  const [items, setItems] = useState<PropertyDTO[]>([]);
  const [totals, setTotals] = useState({ total: 0, approved: 0, pending: 0, rejected: 0, totalViews: 0, totalSaves: 0 });
  const [statusFilter, setStatusFilter] = useState("all");
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [archiveTarget, setArchiveTarget] = useState<PropertyDTO | null>(null);
  const [archiving, setArchiving] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/owner/properties");
      if (res.ok) {
        const d = await res.json();
        setItems(d.items ?? []);
        if (d.totals) setTotals(d.totals);
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (loadingUser) return;
    if (!user || (user.role !== "owner" && user.role !== "admin")) {
      setLoading(false);
      return;
    }
    void load();
  }, [user, loadingUser, load]);

  async function confirmArchive() {
    if (!archiveTarget) return;
    setArchiving(true);
    try {
      const res = await fetch(`/api/owner/properties/${archiveTarget._id}`, { method: "DELETE" });
      if (res.ok) {
        toast.success("Listing archived");
        setArchiveTarget(null);
        await load();
      } else {
        toast.error("Could not archive listing.");
      }
    } finally {
      setArchiving(false);
    }
  }

  if (!loadingUser && (!user || (user.role !== "owner" && user.role !== "admin"))) {
    return (
      <Card className="p-8 text-center space-y-3">
        <h1 className="font-display text-xl font-bold text-[#102c26]">Owner Portal Access</h1>
        <p className="text-sm text-[#5c665f]">Sign in with a Property Owner account to submit and manage listings.</p>
        <Button asChild size="sm"><Link href="/login">Sign in</Link></Button>
      </Card>
    );
  }

  const visible = items.filter((i) => {
    if (statusFilter !== "all" && i.status !== statusFilter) return false;
    if (search.trim()) {
      const q = search.toLowerCase();
      return i.title.toLowerCase().includes(q) || i.locality.toLowerCase().includes(q);
    }
    return true;
  });

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#102c26]">Owner Listings & Analytics</h1>
          <p className="text-sm text-[#5c665f] mt-1">Track approval status, rejection feedback, real views, and saves.</p>
        </div>
        <Button asChild>
          <Link href="/owner/listings/new">
            <PlusCircle className="h-4 w-4" />
            Add New Listing
          </Link>
        </Button>
      </div>

      {/* Real analytics summary */}
      <div className="grid gap-4 grid-cols-2 lg:grid-cols-4">
        <Card className="p-4">
          <div className="text-xs text-[#5c665f] font-medium">Total Listings</div>
          <div className="mt-1 font-display text-2xl font-extrabold text-[#102c26] tabular-nums">{totals.total}</div>
          <div className="text-[11px] text-[#5c665f] mt-0.5">{totals.approved} approved • {totals.pending} pending</div>
        </Card>
        <Card className="p-4">
          <div className="text-xs text-[#5c665f] font-medium">Needs Attention</div>
          <div className="mt-1 font-display text-2xl font-extrabold text-[#b91c1c] tabular-nums">{totals.rejected}</div>
          <div className="text-[11px] text-[#5c665f] mt-0.5">Rejected listings</div>
        </Card>
        <Card className="p-4">
          <div className="text-xs text-[#5c665f] font-medium flex items-center gap-1"><Eye className="h-3.5 w-3.5" /> Recorded Views</div>
          <div className="mt-1 font-display text-2xl font-extrabold text-[#102c26] tabular-nums">{totals.totalViews}</div>
        </Card>
        <Card className="p-4">
          <div className="text-xs text-[#5c665f] font-medium flex items-center gap-1"><Bookmark className="h-3.5 w-3.5" /> Recorded Saves</div>
          <div className="mt-1 font-display text-2xl font-extrabold text-[#102c26] tabular-nums">{totals.totalSaves}</div>
        </Card>
      </div>

      {/* Modern Pill Search & Status Tabs */}
      <div className="rounded-3xl border border-[#dfd8c7] bg-white p-2.5 shadow-[0_6px_22px_rgba(16,44,38,0.05)] flex flex-col lg:flex-row lg:items-center gap-2.5">
        <Input
          placeholder="Search listings by title or locality..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="flex-1 min-w-[200px] h-9 rounded-full border-0 bg-[#f5f2e9] px-4 focus-visible:ring-1"
        />
        <div className="flex items-center gap-1 overflow-x-auto pb-0.5 lg:pb-0">
          {[
            { id: "all", label: "All" },
            { id: "approved", label: "Approved" },
            { id: "pending", label: "Pending" },
            { id: "rejected", label: "Rejected" },
            { id: "draft", label: "Draft" },
            { id: "archived", label: "Archived" },
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setStatusFilter(tab.id)}
              className={`shrink-0 rounded-full px-3.5 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
                statusFilter === tab.id
                  ? "bg-[#102c26] text-[#d8f36a]"
                  : "text-[#5c665f] hover:bg-[#f5f2e9] hover:text-[#102c26]"
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {loading ? (
        <Skeleton className="h-64 w-full" />
      ) : visible.length === 0 ? (
        <Card className="p-8 text-center text-sm text-[#5c665f]">No listings match the current filter.</Card>
      ) : (
        <Card className="overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead className="bg-[#ebe6d8] text-xs uppercase tracking-wide text-[#5c665f]">
                <tr>
                  <th className="px-4 py-3">Property</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3 text-right">Rent</th>
                  <th className="px-4 py-3 text-right">Views</th>
                  <th className="px-4 py-3 text-right">Saves</th>
                  <th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#dfd8c7]">
                {visible.map((p) => (
                  <tr key={p._id} className="hover:bg-[#f5f2e9]">
                    <td className="px-4 py-3">
                      <div className="font-semibold text-[#102c26]">{p.title}</div>
                      <div className="text-xs text-[#5c665f]">{p.locality} • {p.bhk} BHK</div>
                      {p.status === "rejected" && p.rejectionReason && (
                        <div className="mt-1 text-xs text-[#991b1b] bg-[#fef2f2] border border-[#fecaca] rounded px-2 py-1">
                          <strong>Reason:</strong> {p.rejectionReason}
                        </div>
                      )}
                    </td>
                    <td className="px-4 py-3"><StatusBadge status={p.status} /></td>
                    <td className="px-4 py-3 text-right tabular-nums font-medium">{formatINR(p.rent)}</td>
                    <td className="px-4 py-3 text-right tabular-nums">{p.viewsCount}</td>
                    <td className="px-4 py-3 text-right tabular-nums">{p.savesCount}</td>
                    <td className="px-4 py-3 text-right">
                      <div className="inline-flex items-center gap-1.5">
                        <Button asChild size="sm" variant="outline">
                          <Link href={`/owner/listings/${p._id}/edit`}>
                            <Pencil className="h-3.5 w-3.5" />
                            Edit
                          </Link>
                        </Button>
                        {p.status !== "archived" && (
                          <Button size="sm" variant="ghost" onClick={() => setArchiveTarget(p)} className="text-[#5c665f] hover:text-[#b91c1c]">
                            <Archive className="h-3.5 w-3.5" />
                          </Button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      )}

      <ConfirmDialog
        open={Boolean(archiveTarget)}
        onOpenChange={(open) => !open && setArchiveTarget(null)}
        title="Archive this listing?"
        description={`"${archiveTarget?.title}" will be hidden from renters and marked as archived.`}
        confirmLabel="Archive"
        destructive
        loading={archiving}
        onConfirm={confirmArchive}
      />
    </div>
  );
}
