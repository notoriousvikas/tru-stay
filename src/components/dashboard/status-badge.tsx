"use client";

import * as Dialog from "@radix-ui/react-dialog";
import { Badge } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import type { ListingStatus } from "@/lib/constants";

export function StatusBadge({ status }: { status: ListingStatus }) {
  const map: Record<ListingStatus, { label: string; variant: "success" | "amber" | "danger" | "muted" | "outline" }> = {
    approved: { label: "Approved", variant: "success" },
    pending: { label: "Pending Review", variant: "amber" },
    rejected: { label: "Rejected", variant: "danger" },
    draft: { label: "Draft", variant: "muted" },
    archived: { label: "Archived", variant: "outline" },
  };
  const cfg = map[status] ?? { label: status, variant: "muted" as const };
  return <Badge variant={cfg.variant}>{cfg.label}</Badge>;
}

export function ConfirmDialog({
  open,
  onOpenChange,
  title,
  description,
  confirmLabel = "Confirm",
  destructive = false,
  loading = false,
  onConfirm,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  description: string;
  confirmLabel?: string;
  destructive?: boolean;
  loading?: boolean;
  onConfirm: () => void | Promise<void>;
}) {
  return (
    <Dialog.Root open={open} onOpenChange={onOpenChange}>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-50 bg-[#102c26]/40 backdrop-blur-[1px]" />
        <Dialog.Content className="fixed left-1/2 top-1/2 z-50 w-[92vw] max-w-md -translate-x-1/2 -translate-y-1/2 rounded-xl border border-[#dfd8c7] bg-white p-6 shadow-xl">
          <Dialog.Title className="font-display text-lg font-semibold text-[#102c26]">
            {title}
          </Dialog.Title>
          <Dialog.Description className="mt-2 text-sm text-[#5c665f] leading-relaxed">
            {description}
          </Dialog.Description>
          <div className="mt-6 flex justify-end gap-2">
            <Button variant="outline" size="sm" onClick={() => onOpenChange(false)} disabled={loading}>
              Cancel
            </Button>
            <Button
              variant={destructive ? "destructive" : "default"}
              size="sm"
              onClick={onConfirm}
              disabled={loading}
            >
              {loading ? "Processing..." : confirmLabel}
            </Button>
          </div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
