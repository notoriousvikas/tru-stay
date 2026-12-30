"use client";

import { useCallback, useEffect, useState } from "react";
import { CheckCircle2, Trash2, XCircle } from "lucide-react";
import { ConfirmDialog, StatusBadge } from "@/components/dashboard/status-badge";
import { Card, Skeleton } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input, Textarea } from "@/components/ui/input";
import type { PropertyDTO } from "@/lib/types";
import { formatINR } from "@/lib/utils";
import { toast } from "sonner";
import * as Dialog from "@radix-ui/react-dialog";

export default function AdminListingsPage() {
  const [items, setItems] = useState<PropertyDTO[]>([]);
  const [statusFilter, setStatusFilter] = useState("all");
  const [q, setQ] = useState("");
  const [loading, setLoading] = useState(true);

  const [rejectTarget, setRejectTarget] = useState<PropertyDTO | null>(null);
  const [reason, setReason] = useState("");
  const [deleteTarget, setDeleteTarget] = useState<PropertyDTO | null>(null);
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    const params = new URLSearchParams();
    if (statusFilter !== "all") params.set("status", statusFilter);
    if (q.trim()) params.set("q", q.trim());
    const res = await fetch(`/api/admin/listings?${params.toString()}`);
    if (res.ok) {
      const d = await res.json();
      setItems(d.items ?? []);
    }
    setLoading(false);
  }, [statusFilter, q]);

  useEffect(() => {
    void load();
  }, [load]);

  async function approve(id: string) {
    const res = await fetch(`/api/admin/listings/${id}/review`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ decision: "approved" }),
    });
    if (res.ok) {
      toast.success("Listing approved and now visible to renters");
      await load();
    } else toast.error("Failed to approve.");
  }

  async function submitReject() {
    if (!rejectTarget || reason.trim().length < 5) {
      toast.warning("Enter a rejection reason (min 5 characters).");
      return;
    }
    setBusy(true);
    const res = await fetch(`/api/admin/listings/${rejectTarget._id}/review`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ decision: "rejected", rejectionReason: reason.trim() }),
    });
    setBusy(false);
    if (res.ok) {
      toast.info("Listing rejected with feedback");
      setRejectTarget(null);
      setReason("");
      await load();
    } else {
      const d = await res.json().catch(() => ({}));
      toast.error(d.error || "Rejection failed");
    }
  }

  async function confirmDelete() {
    if (!deleteTarget) return;
    setBusy(true);
    const res = await fetch(`/api/admin/listings/${deleteTarget._id}/review`, { method: "DELETE" });
    setBusy(false);
    if (res.ok) {
      toast.success("Listing removed");
      setDeleteTarget(null);
      await load();
    } else toast.error("Could not remove listing.");
  }

  return (
    <div className="space-y-5">
      <div>
        <h1 className="font-display text-2xl font-bold text-[#102c26]">Listing Moderation Queue</h1>
        <p className="text-sm text-[#5c665f]">Pending submissions appear first. Rejections send your feedback to the owner.</p>
      </div>

      <div className="rounded-3xl border border-[#dfd8c7] bg-white p-2.5 shadow-[0_6px_22px_rgba(16,44,38,0.05)] flex flex-col lg:flex-row lg:items-center gap-2.5">
        <Input
          placeholder="Search title, locality, or owner..."
          value={q}
          onChange={(e) => setQ(e.target.value)}
          className="flex-1 min-w-[200px] h-9 rounded-full border-0 bg-[#f5f2e9] px-4 focus-visible:ring-1"
        />
        <div className="flex items-center gap-1 overflow-x-auto pb-0.5 lg:pb-0">
          {[
            { id: "all", label: "All" },
            { id: "pending", label: "Pending" },
            { id: "approved", label: "Approved" },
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
        <Skeleton className="h-72 w-full" />
      ) : items.length === 0 ? (
        <Card className="p-8 text-center text-sm text-[#5c665f]">No listings found for this filter.</Card>
      ) : (
        <Card className="overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead className="bg-[#ebe6d8] text-xs uppercase tracking-wide text-[#5c665f]">
                <tr>
                  <th className="px-4 py-3">Listing</th>
                  <th className="px-4 py-3">Owner</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3 text-right">Rent</th>
                  <th className="px-4 py-3 text-right">Review</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#dfd8c7]">
                {items.map((p) => (
                  <tr key={p._id} className="hover:bg-[#f5f2e9]">
                    <td className="px-4 py-3">
                      <div className="font-semibold text-[#102c26]">{p.title}</div>
                      <div className="text-xs text-[#5c665f]">{p.locality} • {p.bhk} BHK • Deposit {formatINR(p.deposit)}</div>
                      {p.rejectionReason && (
                        <div className="text-xs text-[#991b1b] mt-0.5">Reason: {p.rejectionReason}</div>
                      )}
                    </td>
                    <td className="px-4 py-3 text-xs text-[#5c665f]">{p.ownerName || "Owner"}</td>
                    <td className="px-4 py-3"><StatusBadge status={p.status} /></td>
                    <td className="px-4 py-3 text-right tabular-nums font-medium">{formatINR(p.rent)}</td>
                    <td className="px-4 py-3 text-right">
                      <div className="inline-flex items-center gap-1.5">
                        {p.status !== "approved" && (
                          <Button size="sm" variant="default" onClick={() => approve(p._id)}>
                            <CheckCircle2 className="h-3.5 w-3.5" /> Approve
                          </Button>
                        )}
                        {p.status !== "rejected" && (
                          <Button size="sm" variant="outline" onClick={() => { setRejectTarget(p); setReason(p.rejectionReason || ""); }}>
                            <XCircle className="h-3.5 w-3.5" /> Reject
                          </Button>
                        )}
                        <Button size="icon" variant="ghost" onClick={() => setDeleteTarget(p)} className="text-[#94a3b8] hover:text-[#b91c1c]">
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      )}

      {/* Reject Reason Dialog */}
      <Dialog.Root open={Boolean(rejectTarget)} onOpenChange={(o) => !o && setRejectTarget(null)}>
        <Dialog.Portal>
          <Dialog.Overlay className="fixed inset-0 z-50 bg-[#102c26]/40" />
          <Dialog.Content className="fixed left-1/2 top-1/2 z-50 w-[92vw] max-w-md -translate-x-1/2 -translate-y-1/2 rounded-xl border border-[#dfd8c7] bg-white p-6 shadow-xl space-y-4">
            <Dialog.Title className="font-display text-lg font-semibold text-[#102c26]">
              Reject Listing
            </Dialog.Title>
            <Dialog.Description className="text-xs text-[#5c665f]">
              Explain why &ldquo;{rejectTarget?.title}&rdquo; cannot be approved so the owner can fix and resubmit.
            </Dialog.Description>
            <Textarea
              placeholder="e.g. Missing exact unit address or unclear maintenance charges..."
              value={reason}
              onChange={(e) => setReason(e.target.value)}
            />
            <div className="flex justify-end gap-2">
              <Button size="sm" variant="outline" onClick={() => setRejectTarget(null)}>Cancel</Button>
              <Button size="sm" variant="destructive" onClick={submitReject} disabled={busy}>
                {busy ? "Rejecting..." : "Confirm Rejection"}
              </Button>
            </div>
          </Dialog.Content>
        </Dialog.Portal>
      </Dialog.Root>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onOpenChange={(o) => !o && setDeleteTarget(null)}
        title="Permanently delete listing?"
        description={`This removes "${deleteTarget?.title}" from MongoDB permanently.`}
        confirmLabel="Delete"
        destructive
        loading={busy}
        onConfirm={confirmDelete}
      />
    </div>
  );
}
