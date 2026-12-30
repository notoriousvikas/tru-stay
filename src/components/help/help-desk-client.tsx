"use client";

import { useEffect, useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import * as Dialog from "@radix-ui/react-dialog";
import { motion } from "framer-motion";
import {
  ArrowLeft,
  CheckCircle2,
  ChevronDown,
  Clock,
  Headphones,
  LifeBuoy,
  MessageSquarePlus,
  Plus,
  RotateCcw,
  Search,
  Send,
  ShieldAlert,
  X,
} from "lucide-react";
import { Card, Badge, Skeleton } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input, Label } from "@/components/ui/input";
import { StyledSelect } from "@/components/ui/select";
import {
  TICKET_CATEGORIES,
  TICKET_CATEGORY_LABELS,
  TICKET_PRIORITIES,
  TICKET_PRIORITY_LABELS,
  TICKET_STATUS_LABELS,
} from "@/schemas/payments-help";
import { formatTimestamp } from "@/lib/utils";
import { toast } from "sonner";

interface TicketMessage {
  id: string;
  senderId: string;
  senderName: string;
  senderRole: "renter" | "owner" | "admin";
  body: string;
  createdAt: string;
}

interface TicketDTO {
  id: string;
  ticketNo: string;
  creatorId: string;
  creatorName: string;
  creatorEmail: string;
  creatorRole: "renter" | "owner";
  category: string;
  priority: "low" | "medium" | "high" | "urgent";
  status: "open" | "in_progress" | "resolved" | "closed";
  subject: string;
  description: string;
  relatedPropertyTitle: string;
  relatedReceiptNo: string;
  messages: TicketMessage[];
  lastActivityAt: string;
  createdAt: string;
}

interface Summary {
  open: number;
  inProgress: number;
  resolved: number;
  urgent: number;
}

const STATUS_TABS = [
  { id: "all", label: "All" },
  { id: "open", label: "Open" },
  { id: "in_progress", label: "In Progress" },
  { id: "resolved", label: "Resolved" },
  { id: "closed", label: "Closed" },
] as const;

const RENTER_FAQS = [
  {
    q: "Are TrueStay online rent payments real money?",
    a: "In this academic demo build, UPI, Card, and NetBanking payments are simulated so you can test the full checkout and HRA-style receipt flow safely without charging any bank account.",
  },
  {
    q: "How do I dispute a rent payment or security deposit?",
    a: "Raise a ticket under 'Rent Payment & Receipt' or 'Lease & Security Deposit' and attach your TS-RENT receipt number. Our support team reviews disputes directly inside your ticket thread.",
  },
  {
    q: "Can I get a printable receipt for my HRA claim?",
    a: "Yes. Open Rent Payments → click 'Receipt' on any paid record → click 'Print / Save PDF'. Receipts generated via the demo gateway are clearly marked as demo records.",
  },
  {
    q: "Why does a listing have a higher rent but lower True Monthly Cost?",
    a: "TrueStay adds recurring maintenance, parking, and your round-trip daily commute cost (one-way fare × 2 × working days). Closer homes often save ₹2,000–₹5,000/mo in travel.",
  },
];

const OWNER_FAQS = [
  {
    q: "How do I collect rent or record an offline bank transfer?",
    a: "Go to Rent Payments → 'Create Rent Invoice' to send a request to your tenant's email. If they pay via cash or NEFT directly, click 'Mark Paid' to log the reference and issue a receipt.",
  },
  {
    q: "How long does listing approval take?",
    a: "Listings submitted for review appear in the Admin queue immediately. If a listing is rejected, check the rejection reason on your dashboard, update it, and resubmit—or open a 'Listing Review / Approval' ticket.",
  },
  {
    q: "Why can't I message a renter before subscribing?",
    a: "Direct Renter ↔ Owner chat requires an active TrueStay subscription plan (Owner Connect for landlords, Plus/Pro for renters) to keep inquiries verified and spam-free.",
  },
  {
    q: "What should I do if a tenant raises a maintenance complaint?",
    a: "Coordinate directly via Renter Messages or respond on the Help Desk ticket. Documenting repairs and payment dates protects both parties.",
  },
];

function statusVariant(status: TicketDTO["status"]) {
  if (status === "resolved") return "success";
  if (status === "in_progress") return "lime";
  if (status === "closed") return "muted";
  return "amber";
}

function priorityVariant(priority: TicketDTO["priority"]) {
  if (priority === "urgent") return "danger";
  if (priority === "high") return "amber";
  if (priority === "low") return "muted";
  return "default";
}

export function HelpDeskClient({ mode }: { mode: "renter" | "owner" | "admin" }) {
  const searchParams = useSearchParams();
  const presetCategory = searchParams.get("category") || "";
  const presetReceipt = searchParams.get("receipt") || "";

  const [loading, setLoading] = useState(true);
  const [tickets, setTickets] = useState<TicketDTO[]>([]);
  const [summary, setSummary] = useState<Summary>({ open: 0, inProgress: 0, resolved: 0, urgent: 0 });
  const [statusFilter, setStatusFilter] = useState("all");
  const [roleFilter, setRoleFilter] = useState("all");
  const [query, setQuery] = useState("");
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [mobileShowThread, setMobileShowThread] = useState(false);

  // Create ticket modal
  const [createOpen, setCreateOpen] = useState(Boolean(presetCategory || presetReceipt));
  const [category, setCategory] = useState(
    TICKET_CATEGORIES.includes(presetCategory as (typeof TICKET_CATEGORIES)[number])
      ? presetCategory
      : mode === "owner"
        ? "listing_approval"
        : "rent_payment"
  );
  const [priority, setPriority] = useState<"low" | "medium" | "high" | "urgent">("medium");
  const [subject, setSubject] = useState(presetReceipt ? `Issue with rent receipt ${presetReceipt}` : "");
  const [description, setDescription] = useState("");
  const [receiptNo, setReceiptNo] = useState(presetReceipt);
  const [submitting, setSubmitting] = useState(false);

  // Thread reply
  const [replyText, setReplyText] = useState("");
  const [replying, setReplying] = useState(false);

  // FAQ state
  const [openFaq, setOpenFaq] = useState<number | null>(0);

  async function loadTickets() {
    setLoading(true);
    try {
      const res = await fetch("/api/support/tickets");
      const data = await res.json();
      if (res.ok) {
        const list: TicketDTO[] = data.tickets || [];
        setTickets(list);
        setSummary(data.summary || { open: 0, inProgress: 0, resolved: 0, urgent: 0 });
        setSelectedId((prev) => prev || list[0]?.id || null);
      }
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void loadTickets();
  }, []);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return tickets.filter((t) => {
      if (statusFilter !== "all" && t.status !== statusFilter) return false;
      if (mode === "admin" && roleFilter !== "all" && t.creatorRole !== roleFilter) return false;
      if (!q) return true;
      return (
        t.ticketNo.toLowerCase().includes(q) ||
        t.subject.toLowerCase().includes(q) ||
        t.creatorName.toLowerCase().includes(q) ||
        t.relatedReceiptNo.toLowerCase().includes(q) ||
        t.category.toLowerCase().includes(q)
      );
    });
  }, [tickets, statusFilter, roleFilter, mode, query]);

  const activeTicket = useMemo(
    () => tickets.find((t) => t.id === selectedId) || filtered[0] || null,
    [tickets, selectedId, filtered]
  );

  async function handleCreateTicket(e: React.FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    try {
      const res = await fetch("/api/support/tickets", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          category,
          priority,
          subject,
          description,
          relatedReceiptNo: receiptNo.trim() || undefined,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        toast.error(data.error || "Could not submit ticket.");
        return;
      }
      toast.success(data.message || "Ticket submitted!");
      setCreateOpen(false);
      setSubject("");
      setDescription("");
      setReceiptNo("");
      if (data.ticket?.id) {
        setSelectedId(data.ticket.id);
        setMobileShowThread(true);
      }
      await loadTickets();
    } finally {
      setSubmitting(false);
    }
  }

  async function handleSendReply(e: React.FormEvent) {
    e.preventDefault();
    if (!activeTicket || !replyText.trim()) return;
    setReplying(true);
    try {
      const res = await fetch(`/api/support/tickets/${activeTicket.id}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ body: replyText.trim() }),
      });
      const data = await res.json();
      if (!res.ok) {
        toast.error(data.error || "Could not send reply.");
        return;
      }
      setReplyText("");
      if (data.ticket) {
        setTickets((prev) => prev.map((t) => (t.id === data.ticket.id ? data.ticket : t)));
      } else {
        await loadTickets();
      }
    } finally {
      setReplying(false);
    }
  }

  async function handleUpdateTicket(updates: { status?: string; priority?: string }) {
    if (!activeTicket) return;
    const res = await fetch(`/api/support/tickets/${activeTicket.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(updates),
    });
    const data = await res.json();
    if (!res.ok) {
      toast.error(data.error || "Update failed.");
      return;
    }
    toast.success("Ticket updated.");
    await loadTickets();
  }

  const faqs = mode === "owner" ? OWNER_FAQS : RENTER_FAQS;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-1.5 rounded-full bg-[#e6eee9] px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-[#102c26] mb-2">
            <Headphones className="h-3.5 w-3.5" />
            {mode === "admin" ? "Admin Support Queue" : mode === "owner" ? "Owner Help Desk" : "Renter Help Desk"}
          </div>
          <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-[#102c26]">
            {mode === "admin" ? "Help Desk & Resolution Center" : "Support & Help Desk"}
          </h1>
          <p className="text-sm text-[#5c665f] mt-1">
            {mode === "admin"
              ? "Triage renter & owner tickets covering payments, deposits, maintenance, and listing approvals."
              : mode === "owner"
                ? "Get help with rent payouts, tenant invoices, listing reviews, or platform subscriptions."
                : "Need help with rent payments, receipts, deposits, or a property? Open a ticket and chat directly with support."}
          </p>
        </div>

        {mode !== "admin" && (
          <Button variant="lime" size="sm" onClick={() => setCreateOpen(true)} className="rounded-full shadow-sm">
            <Plus className="h-4 w-4" />
            Raise New Ticket
          </Button>
        )}
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        <Card className="p-4 bg-[#102c26] text-white border-[#102c26]">
          <div className="flex items-center justify-between text-[#c7d3cc] text-xs font-semibold">
            <span>Open Tickets</span>
            <LifeBuoy className="h-4 w-4 text-[#d8f36a]" />
          </div>
          <div className="mt-2 font-display text-2xl font-extrabold text-[#d8f36a] tabular-nums">{summary.open}</div>
        </Card>
        <Card className="p-4">
          <div className="flex items-center justify-between text-[#5c665f] text-xs font-semibold">
            <span>In Progress</span>
            <Clock className="h-4 w-4 text-[#c88b52]" />
          </div>
          <div className="mt-2 font-display text-2xl font-extrabold text-[#102c26] tabular-nums">
            {summary.inProgress}
          </div>
        </Card>
        <Card className="p-4">
          <div className="flex items-center justify-between text-[#5c665f] text-xs font-semibold">
            <span>Resolved</span>
            <CheckCircle2 className="h-4 w-4 text-[#166534]" />
          </div>
          <div className="mt-2 font-display text-2xl font-extrabold text-[#102c26] tabular-nums">
            {summary.resolved}
          </div>
        </Card>
        <Card className="p-4">
          <div className="flex items-center justify-between text-[#5c665f] text-xs font-semibold">
            <span>Urgent Active</span>
            <ShieldAlert className="h-4 w-4 text-[#b42318]" />
          </div>
          <div className="mt-2 font-display text-2xl font-extrabold text-[#b42318] tabular-nums">
            {summary.urgent}
          </div>
        </Card>
      </div>

      {/* Modern Pill Filter Dock */}
      <div className="rounded-3xl border border-[#dfd8c7] bg-white p-2.5 shadow-[0_6px_24px_rgba(16,44,38,0.06)] flex flex-col lg:flex-row lg:items-center gap-2.5">
        <div className="relative flex-1 min-w-[200px]">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#5c665f]" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search ticket ID, subject, receipt, or user..."
            className="h-10 w-full rounded-full bg-[#f5f2e9] pl-10 pr-4 text-sm text-[#102c26] placeholder:text-[#7c857e] focus:outline-none focus:ring-2 focus:ring-[#102c26]/20"
          />
        </div>

        <div className="flex items-center gap-1 overflow-x-auto">
          {STATUS_TABS.map((tab) => {
            const active = statusFilter === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setStatusFilter(tab.id)}
                className={`relative rounded-full px-3.5 py-2 text-xs font-bold whitespace-nowrap transition-colors cursor-pointer ${
                  active ? "text-[#d8f36a]" : "text-[#4a544d] hover:bg-[#f5f2e9] hover:text-[#102c26]"
                }`}
              >
                {active && (
                  <motion.span
                    layoutId={`help-status-pill-${mode}`}
                    transition={{ type: "spring", stiffness: 420, damping: 32 }}
                    className="absolute inset-0 rounded-full bg-[#102c26]"
                  />
                )}
                <span className="relative z-10">{tab.label}</span>
              </button>
            );
          })}
        </div>

        {mode === "admin" && (
          <div className="w-full sm:w-40 shrink-0">
            <StyledSelect
              value={roleFilter}
              onValueChange={setRoleFilter}
              options={[
                { value: "all", label: "All Users" },
                { value: "renter", label: "Renters Only" },
                { value: "owner", label: "Owners Only" },
              ]}
            />
          </div>
        )}
      </div>

      {/* Split Inbox View (responsive single-pane on mobile) */}
      {loading ? (
        <Skeleton className="h-[420px] w-full" />
      ) : filtered.length === 0 ? (
        <Card className="p-10 text-center space-y-3 border-dashed">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-[#e6eee9] text-[#102c26]">
            <MessageSquarePlus className="h-6 w-6" />
          </div>
          <h3 className="font-display text-lg font-bold text-[#102c26]">No support tickets found</h3>
          <p className="text-sm text-[#5c665f] max-w-md mx-auto">
            {mode === "admin"
              ? "When renters or owners raise tickets, they will appear right here for triage and reply."
              : "Check the quick answers below or raise a ticket and our support team will respond shortly."}
          </p>
          {mode !== "admin" && (
            <Button variant="lime" size="sm" onClick={() => setCreateOpen(true)} className="rounded-full">
              <Plus className="h-4 w-4" />
              Raise a Ticket
            </Button>
          )}
        </Card>
      ) : (
        <div className="grid gap-4 lg:grid-cols-[340px_1fr] min-h-[480px]">
          {/* Ticket list pane */}
          <Card className={`p-2 overflow-y-auto max-h-[600px] space-y-1.5 ${mobileShowThread ? "hidden lg:block" : "block"}`}>
            {filtered.map((t) => {
              const active = activeTicket?.id === t.id;
              return (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => {
                    setSelectedId(t.id);
                    setMobileShowThread(true);
                  }}
                  className={`w-full text-left rounded-2xl p-3.5 transition-all cursor-pointer border ${
                    active
                      ? "bg-[#102c26] text-white border-[#102c26] shadow-sm"
                      : "bg-white hover:bg-[#f5f2e9] border-transparent text-[#102c26]"
                  }`}
                >
                  <div className="flex items-center justify-between gap-2 mb-1">
                    <span className={`font-mono text-[10px] font-bold ${active ? "text-[#d8f36a]" : "text-[#5c665f]"}`}>
                      {t.ticketNo}
                    </span>
                    <Badge variant={statusVariant(t.status)} className="text-[10px]">
                      {TICKET_STATUS_LABELS[t.status]}
                    </Badge>
                  </div>
                  <div className="text-sm font-bold line-clamp-1">{t.subject}</div>
                  <div className={`text-[11px] mt-1 flex flex-wrap items-center gap-x-2 ${active ? "text-[#c7d3cc]" : "text-[#5c665f]"}`}>
                    <span>{TICKET_CATEGORY_LABELS[t.category as keyof typeof TICKET_CATEGORY_LABELS] || t.category}</span>
                    {mode === "admin" && <span className="capitalize">· {t.creatorRole}</span>}
                    <span>· {t.messages.length} msg</span>
                  </div>
                </button>
              );
            })}
          </Card>

          {/* Ticket conversation pane */}
          {activeTicket && (
            <Card className={`flex flex-col max-h-[600px] overflow-hidden ${mobileShowThread ? "flex" : "hidden lg:flex"}`}>
              {/* Thread header */}
              <div className="border-b border-[#ebe6d8] p-4 space-y-3 bg-[#fbf9f4]">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div className="flex items-start gap-2 min-w-0">
                    <button
                      type="button"
                      onClick={() => setMobileShowThread(false)}
                      className="lg:hidden mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#ebe6d8] text-[#102c26]"
                      aria-label="Back to tickets"
                    >
                      <ArrowLeft className="h-4 w-4" />
                    </button>
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-mono text-xs font-bold text-[#5c665f]">{activeTicket.ticketNo}</span>
                        <Badge variant={priorityVariant(activeTicket.priority)} className="capitalize">
                          {TICKET_PRIORITY_LABELS[activeTicket.priority]}
                        </Badge>
                        <Badge variant={statusVariant(activeTicket.status)}>
                          {TICKET_STATUS_LABELS[activeTicket.status]}
                        </Badge>
                      </div>
                      <h2 className="font-display text-base sm:text-lg font-extrabold text-[#102c26] mt-1">
                        {activeTicket.subject}
                      </h2>
                      <div className="text-xs text-[#5c665f] mt-0.5">
                        {TICKET_CATEGORY_LABELS[activeTicket.category as keyof typeof TICKET_CATEGORY_LABELS] || activeTicket.category}
                        {activeTicket.relatedReceiptNo ? ` · Receipt: ${activeTicket.relatedReceiptNo}` : ""}
                        {mode === "admin" ? ` · From: ${activeTicket.creatorName} (${activeTicket.creatorRole})` : ""}
                      </div>
                    </div>
                  </div>

                  {/* Quick Actions */}
                  <div className="flex flex-wrap items-center gap-2">
                    {mode === "admin" ? (
                      <>
                        <div className="w-36">
                          <StyledSelect
                            value={activeTicket.status}
                            onValueChange={(v) => handleUpdateTicket({ status: v })}
                            options={[
                              { value: "open", label: "Open" },
                              { value: "in_progress", label: "In Progress" },
                              { value: "resolved", label: "Resolved" },
                              { value: "closed", label: "Closed" },
                            ]}
                          />
                        </div>
                        <div className="w-28">
                          <StyledSelect
                            value={activeTicket.priority}
                            onValueChange={(v) => handleUpdateTicket({ priority: v })}
                            options={TICKET_PRIORITIES.map((p) => ({ value: p, label: TICKET_PRIORITY_LABELS[p] }))}
                          />
                        </div>
                      </>
                    ) : activeTicket.status === "resolved" || activeTicket.status === "closed" ? (
                      <Button
                        size="sm"
                        variant="outline"
                        className="rounded-full"
                        onClick={() => handleUpdateTicket({ status: "open" })}
                      >
                        <RotateCcw className="h-3.5 w-3.5" />
                        Reopen
                      </Button>
                    ) : (
                      <Button
                        size="sm"
                        variant="outline"
                        className="rounded-full"
                        onClick={() => handleUpdateTicket({ status: "resolved" })}
                      >
                        <CheckCircle2 className="h-3.5 w-3.5" />
                        Mark Resolved
                      </Button>
                    )}
                  </div>
                </div>
              </div>

              {/* Messages */}
              <div className="flex-1 overflow-y-auto p-4 space-y-3 bg-white">
                {activeTicket.messages.map((m) => {
                  const isAdminMsg = m.senderRole === "admin";
                  const mine =
                    (mode === "admin" && isAdminMsg) ||
                    (mode !== "admin" && !isAdminMsg);
                  return (
                    <div key={m.id} className={`flex ${mine ? "justify-end" : "justify-start"}`}>
                      <div
                        className={`max-w-[82%] rounded-2xl px-4 py-2.5 text-sm shadow-xs ${
                          mine
                            ? "bg-[#102c26] text-white rounded-br-sm"
                            : isAdminMsg
                              ? "bg-[#e6eee9] text-[#102c26] border border-[#c8dacd] rounded-bl-sm"
                              : "bg-[#f5f2e9] text-[#202824] rounded-bl-sm"
                        }`}
                      >
                        <div className={`text-[10px] font-bold mb-1 flex items-center gap-1.5 ${mine ? "text-[#d8f36a]" : "text-[#5c665f]"}`}>
                          <span>{m.senderName}</span>
                          <span className="uppercase">({m.senderRole === "admin" ? "Support" : m.senderRole})</span>
                        </div>
                        <p className="whitespace-pre-wrap leading-relaxed">{m.body}</p>
                        <div className={`text-[10px] mt-1 ${mine ? "text-[#9cb0a5]" : "text-[#7c857e]"}`}>
                          {formatTimestamp(m.createdAt)}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Reply box */}
              <form onSubmit={handleSendReply} className="border-t border-[#ebe6d8] p-3 bg-[#fbf9f4] flex items-center gap-2">
                <input
                  type="text"
                  value={replyText}
                  onChange={(e) => setReplyText(e.target.value)}
                  placeholder="Write a reply..."
                  className="flex-1 h-10 rounded-full bg-white border border-[#dfd8c7] px-4 text-sm text-[#102c26] focus:outline-none focus:ring-2 focus:ring-[#102c26]/20"
                />
                <Button type="submit" variant="lime" size="sm" className="rounded-full h-10 px-4" disabled={replying || !replyText.trim()}>
                  <Send className="h-4 w-4" />
                  <span className="hidden sm:inline">{replying ? "Sending…" : "Send"}</span>
                </Button>
              </form>
            </Card>
          )}
        </div>
      )}

      {/* Tailored Quick Answers / FAQ */}
      {mode !== "admin" && (
        <section className="space-y-3 pt-2">
          <h2 className="font-display text-lg font-extrabold text-[#102c26]">
            {mode === "owner" ? "Owner Quick Answers" : "Renter Quick Answers"}
          </h2>
          <div className="grid gap-2.5 md:grid-cols-2">
            {faqs.map((faq, idx) => {
              const open = openFaq === idx;
              return (
                <Card key={faq.q} className="overflow-hidden">
                  <button
                    type="button"
                    onClick={() => setOpenFaq(open ? null : idx)}
                    className="w-full flex items-center justify-between gap-3 p-4 text-left text-sm font-bold text-[#102c26] cursor-pointer hover:bg-[#fbf9f4]"
                  >
                    <span>{faq.q}</span>
                    <ChevronDown className={`h-4 w-4 shrink-0 transition-transform ${open ? "rotate-180" : ""}`} />
                  </button>
                  {open && (
                    <div className="px-4 pb-4 text-xs leading-relaxed text-[#5c665f] border-t border-[#f0eadb] pt-2.5">
                      {faq.a}
                    </div>
                  )}
                </Card>
              );
            })}
          </div>
        </section>
      )}

      {/* Raise Ticket Modal */}
      <Dialog.Root open={createOpen} onOpenChange={setCreateOpen}>
        <Dialog.Portal>
          <Dialog.Overlay className="fixed inset-0 z-50 bg-[#102c26]/55 backdrop-blur-xs" />
          <Dialog.Content className="fixed left-1/2 top-1/2 z-50 w-[94vw] max-w-lg -translate-x-1/2 -translate-y-1/2 max-h-[90vh] overflow-y-auto rounded-3xl border border-[#dfd8c7] bg-white p-6 shadow-2xl">
            <div className="flex items-start justify-between gap-3 mb-4">
              <div>
                <Dialog.Title className="font-display text-xl font-extrabold text-[#102c26]">
                  Raise a Support Ticket
                </Dialog.Title>
                <Dialog.Description className="text-xs text-[#5c665f] mt-0.5">
                  Our Bengaluru support desk replies directly inside your ticket thread.
                </Dialog.Description>
              </div>
              <Dialog.Close asChild>
                <button
                  type="button"
                  aria-label="Close"
                  className="flex h-8 w-8 items-center justify-center rounded-full bg-[#f5f2e9] text-[#102c26] hover:bg-[#e7e1d2] cursor-pointer"
                >
                  <X className="h-4 w-4" />
                </button>
              </Dialog.Close>
            </div>

            <form onSubmit={handleCreateTicket} className="space-y-4">
              <div className="grid sm:grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <Label htmlFor="t-cat">Category</Label>
                  <StyledSelect
                    id="t-cat"
                    value={category}
                    onValueChange={setCategory}
                    options={TICKET_CATEGORIES.map((c) => ({
                      value: c,
                      label: TICKET_CATEGORY_LABELS[c],
                    }))}
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="t-prio">Priority</Label>
                  <StyledSelect
                    id="t-prio"
                    value={priority}
                    onValueChange={(v) => setPriority(v as "low" | "medium" | "high" | "urgent")}
                    options={TICKET_PRIORITIES.map((p) => ({
                      value: p,
                      label: TICKET_PRIORITY_LABELS[p],
                    }))}
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="t-subject">Subject</Label>
                <Input
                  id="t-subject"
                  value={subject}
                  onChange={(e) => setSubject(e.target.value)}
                  placeholder="Brief summary of the issue"
                  required
                  minLength={5}
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="t-receipt">Related Receipt No. (optional)</Label>
                <Input
                  id="t-receipt"
                  value={receiptNo}
                  onChange={(e) => setReceiptNo(e.target.value)}
                  placeholder="e.g., TS-RENT-202612-ABC123"
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="t-desc">Describe Your Issue</Label>
                <textarea
                  id="t-desc"
                  rows={4}
                  required
                  minLength={10}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Include dates, property name, or what you'd like help resolving..."
                  className="w-full rounded-2xl border border-[#dfd8c7] bg-white px-3.5 py-2.5 text-sm text-[#102c26] focus:outline-none focus:ring-2 focus:ring-[#102c26]/20"
                />
              </div>

              <Button type="submit" variant="lime" className="w-full rounded-full" disabled={submitting}>
                {submitting ? "Submitting…" : "Submit Ticket"}
              </Button>
            </form>
          </Dialog.Content>
        </Dialog.Portal>
      </Dialog.Root>
    </div>
  );
}
