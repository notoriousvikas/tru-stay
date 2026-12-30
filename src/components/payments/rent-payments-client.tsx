"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import * as Dialog from "@radix-ui/react-dialog";
import { motion } from "framer-motion";
import {
  AlertCircle,
  Banknote,
  Building2,
  CalendarClock,
  CheckCircle2,
  CreditCard,
  FileText,
  HelpCircle,
  Landmark,
  Plus,
  Printer,
  Receipt,
  Search,
  ShieldCheck,
  Smartphone,
  Wallet,
  X,
} from "lucide-react";
import { Card, Badge, Skeleton } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input, Label } from "@/components/ui/input";
import { StyledSelect } from "@/components/ui/select";
import { RENT_METHOD_LABELS } from "@/schemas/payments-help";
import { formatINR } from "@/lib/utils";
import { toast } from "sonner";

interface RentPaymentDTO {
  id: string;
  receiptNo: string;
  propertyId: string;
  propertyTitle: string;
  propertyLocality: string;
  propertyAddress: string;
  propertyImage: string;
  ownerId: string;
  ownerName: string;
  ownerEmail: string;
  renterId: string | null;
  renterName: string;
  renterEmail: string;
  billingMonth: string;
  rentAmount: number;
  maintenanceAmount: number;
  parkingAmount: number;
  depositAmount: number;
  totalAmount: number;
  dueDate: string | null;
  status: "pending" | "paid" | "overdue" | "cancelled";
  paymentMethod: string | null;
  paymentRef: string | null;
  paidAt: string | null;
  notes: string;
  isDemoPayment: boolean;
  createdByRole: string;
  createdAt: string;
}

interface PropertyOption {
  id: string;
  title: string;
  locality: string;
  rent: number;
  maintenance: number;
  parkingFee: number;
  deposit: number;
  ownerName: string;
  image: string;
}

interface Summary {
  paidThisMonth: number;
  pendingAmount: number;
  totalPaid: number;
  receiptCount: number;
  overdueCount: number;
}

const STATUS_TABS = [
  { id: "all", label: "All" },
  { id: "paid", label: "Paid" },
  { id: "pending", label: "Pending" },
  { id: "overdue", label: "Overdue" },
  { id: "cancelled", label: "Cancelled" },
] as const;

const PAYMENT_METHODS = [
  { id: "upi_demo", label: "UPI", sub: "GPay / PhonePe (Demo)", icon: Smartphone },
  { id: "card_demo", label: "Card", sub: "Debit / Credit (Demo)", icon: CreditCard },
  { id: "netbanking_demo", label: "NetBanking", sub: "All Indian Banks (Demo)", icon: Landmark },
] as const;

function currentMonthValue() {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`;
}

function formatMonthLabel(ym: string) {
  const [y, m] = ym.split("-").map(Number);
  if (!y || !m) return ym;
  return new Intl.DateTimeFormat("en-IN", { month: "long", year: "numeric" }).format(new Date(y, m - 1, 1));
}

function statusBadgeVariant(status: RentPaymentDTO["status"]) {
  if (status === "paid") return "success";
  if (status === "overdue") return "danger";
  if (status === "cancelled") return "muted";
  return "amber";
}

export function RentPaymentsClient({ mode }: { mode: "renter" | "owner" | "admin" }) {
  const searchParams = useSearchParams();
  const initialPropertyId = searchParams.get("propertyId") || "";

  const [loading, setLoading] = useState(true);
  const [payments, setPayments] = useState<RentPaymentDTO[]>([]);
  const [properties, setProperties] = useState<PropertyOption[]>([]);
  const [summary, setSummary] = useState<Summary>({
    paidThisMonth: 0,
    pendingAmount: 0,
    totalPaid: 0,
    receiptCount: 0,
    overdueCount: 0,
  });

  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [query, setQuery] = useState("");

  // Create / Pay modal
  const [createOpen, setCreateOpen] = useState(Boolean(initialPropertyId && mode === "renter"));
  const [selectedPropertyId, setSelectedPropertyId] = useState(initialPropertyId);
  const [billingMonth, setBillingMonth] = useState(currentMonthValue());
  const [parkingAmount, setParkingAmount] = useState("0");
  const [includeDeposit, setIncludeDeposit] = useState(false);
  const [method, setMethod] = useState<"upi_demo" | "card_demo" | "netbanking_demo">("upi_demo");
  const [notes, setNotes] = useState("");
  // Owner-only invoice fields
  const [renterEmail, setRenterEmail] = useState("renter@truestay.demo");
  const [renterName, setRenterName] = useState("");
  const [dueDate, setDueDate] = useState(() => {
    const d = new Date(Date.now() + 5 * 86400000);
    return d.toISOString().slice(0, 10);
  });
  const [submitting, setSubmitting] = useState(false);

  // Pay existing pending invoice modal
  const [payingInvoice, setPayingInvoice] = useState<RentPaymentDTO | null>(null);
  const [payMethod, setPayMethod] = useState<"upi_demo" | "card_demo" | "netbanking_demo">("upi_demo");

  // Receipt modal
  const [receipt, setReceipt] = useState<RentPaymentDTO | null>(null);

  // Mark offline paid modal (owner)
  const [offlineTarget, setOfflineTarget] = useState<RentPaymentDTO | null>(null);
  const [offlineMethod, setOfflineMethod] = useState<"bank_transfer" | "offline_cash">("bank_transfer");
  const [offlineRef, setOfflineRef] = useState("");

  const loadPayments = useCallback(async () => {
    setLoading(true);
    try {
      const qs = initialPropertyId ? `?propertyId=${encodeURIComponent(initialPropertyId)}` : "";
      const res = await fetch(`/api/payments${qs}`);
      const data = await res.json();
      if (res.ok) {
        setPayments(data.payments || []);
        setSummary(
          data.summary || { paidThisMonth: 0, pendingAmount: 0, totalPaid: 0, receiptCount: 0, overdueCount: 0 }
        );
        const propList: PropertyOption[] = data.properties || [];
        setProperties(propList);
        if (propList.length > 0) {
          setSelectedPropertyId((prev) => {
            if (prev && propList.some((p) => p.id === prev)) return prev;
            if (initialPropertyId && propList.some((p) => p.id === initialPropertyId)) return initialPropertyId;
            return propList[0]!.id;
          });
        }
      }
    } finally {
      setLoading(false);
    }
  }, [initialPropertyId]);

  useEffect(() => {
    void loadPayments();
  }, [loadPayments]);

  const activeProperty = useMemo(
    () => properties.find((p) => p.id === selectedPropertyId) || properties[0] || null,
    [properties, selectedPropertyId]
  );

  const computedTotal = useMemo(() => {
    if (!activeProperty) return 0;
    return (
      activeProperty.rent +
      activeProperty.maintenance +
      Math.max(0, Number(parkingAmount) || 0) +
      (includeDeposit ? activeProperty.deposit : 0)
    );
  }, [activeProperty, parkingAmount, includeDeposit]);

  const filteredPayments = useMemo(() => {
    const q = query.trim().toLowerCase();
    return payments.filter((p) => {
      if (statusFilter !== "all" && p.status !== statusFilter) return false;
      if (!q) return true;
      return (
        p.receiptNo.toLowerCase().includes(q) ||
        p.propertyTitle.toLowerCase().includes(q) ||
        p.propertyLocality.toLowerCase().includes(q) ||
        p.renterName.toLowerCase().includes(q) ||
        p.renterEmail.toLowerCase().includes(q) ||
        p.ownerName.toLowerCase().includes(q) ||
        p.billingMonth.includes(q)
      );
    });
  }, [payments, statusFilter, query]);

  async function handleCreateSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!activeProperty) return;
    setSubmitting(true);
    try {
      const payload =
        mode === "owner"
          ? {
              propertyId: activeProperty.id,
              billingMonth,
              renterEmail,
              renterName: renterName || undefined,
              dueDate,
              rentAmount: activeProperty.rent,
              maintenanceAmount: activeProperty.maintenance,
              parkingAmount: Number(parkingAmount) || 0,
              includeDeposit,
              depositAmount: includeDeposit ? activeProperty.deposit : 0,
              notes,
            }
          : {
              propertyId: activeProperty.id,
              billingMonth,
              parkingAmount: Number(parkingAmount) || 0,
              includeDeposit,
              payNow: true,
              paymentMethod: method,
              notes,
            };

      const res = await fetch("/api/payments", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) {
        toast.error(data.error || "Could not process request.");
        return;
      }
      toast.success(data.message || "Success!");
      setCreateOpen(false);
      setNotes("");
      setIncludeDeposit(false);
      setParkingAmount("0");
      if (mode === "renter" && data.payment) {
        setReceipt(data.payment);
      }
      await loadPayments();
    } finally {
      setSubmitting(false);
    }
  }

  async function handlePayPending() {
    if (!payingInvoice) return;
    setSubmitting(true);
    try {
      const res = await fetch(`/api/payments/${payingInvoice.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "pay_demo", paymentMethod: payMethod }),
      });
      const data = await res.json();
      if (!res.ok) {
        toast.error(data.error || "Payment failed.");
        return;
      }
      toast.success(data.message || "Rent paid!");
      const paidCopy: RentPaymentDTO = {
        ...payingInvoice,
        status: "paid",
        paymentMethod: payMethod,
        paymentRef: data.payment?.paymentRef || "DEMO-PAID",
        paidAt: new Date().toISOString(),
        isDemoPayment: true,
      };
      setPayingInvoice(null);
      setReceipt(paidCopy);
      await loadPayments();
    } finally {
      setSubmitting(false);
    }
  }

  async function handleMarkOfflinePaid() {
    if (!offlineTarget) return;
    setSubmitting(true);
    try {
      const res = await fetch(`/api/payments/${offlineTarget.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "mark_offline_paid",
          paymentMethod: offlineMethod,
          paymentRef: offlineRef || undefined,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        toast.error(data.error || "Could not update invoice.");
        return;
      }
      toast.success("Marked as paid!");
      setOfflineTarget(null);
      setOfflineRef("");
      await loadPayments();
    } finally {
      setSubmitting(false);
    }
  }

  async function handleCancelInvoice(id: string) {
    const res = await fetch(`/api/payments/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "cancel" }),
    });
    const data = await res.json();
    if (!res.ok) {
      toast.error(data.error || "Could not cancel invoice.");
      return;
    }
    toast.success("Invoice cancelled.");
    await loadPayments();
  }

  const helpBase = mode === "owner" ? "/owner/help" : mode === "admin" ? "/admin/help" : "/renter/help";

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-1.5 rounded-full bg-[#e6eee9] px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-[#102c26] mb-2">
            <ShieldCheck className="h-3.5 w-3.5" />
            {mode === "owner" ? "Owner Rent Ledger" : mode === "admin" ? "Platform Rent Ledger" : "Simulated Demo Checkout"}
          </div>
          <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-[#102c26]">
            {mode === "owner" ? "Rent Collection & Invoices" : mode === "admin" ? "All Rent Payments" : "Rent Payments & Receipts"}
          </h1>
          <p className="text-sm text-[#5c665f] mt-1">
            {mode === "owner"
              ? "Send monthly rent requests, track incoming payments, mark offline transfers, and issue HRA-ready receipts."
              : mode === "admin"
                ? "Audit all simulated and offline rent payment records across renters and property owners."
                : "Pay monthly rent & maintenance securely in demo mode and download HRA-ready rent receipts instantly."}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button asChild variant="outline" size="sm" className="rounded-full">
            <Link href={`${helpBase}?category=rent_payment`}>
              <HelpCircle className="h-4 w-4" />
              Payment Help
            </Link>
          </Button>
          {mode !== "admin" && (
            <Button
              size="sm"
              variant="lime"
              onClick={() => setCreateOpen(true)}
              disabled={properties.length === 0}
              className="rounded-full shadow-sm"
            >
              <Plus className="h-4 w-4" />
              {mode === "owner" ? "Create Rent Invoice" : "Pay Rent Now"}
            </Button>
          )}
        </div>
      </div>

      {/* Honest Demo Notice */}
      <div className="flex items-start gap-2.5 rounded-2xl border border-[#e5c9a8] bg-[#f7ebde]/70 px-4 py-3 text-xs text-[#6f4219]">
        <AlertCircle className="h-4 w-4 shrink-0 mt-0.5 text-[#c88b52]" />
        <span>
          <strong>Academic Demo Payment Gateway:</strong> Online UPI, Card, and NetBanking options are simulated
          inside this project — no real bank accounts or cards are charged. Receipts are clearly stamped as demo records.
        </span>
      </div>

      {/* Summary KPI Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        <Card className="p-4 bg-[#102c26] text-white border-[#102c26]">
          <div className="flex items-center justify-between text-[#c7d3cc] text-xs font-semibold">
            <span>{mode === "owner" ? "Collected This Month" : "Paid This Month"}</span>
            <Wallet className="h-4 w-4 text-[#d8f36a]" />
          </div>
          <div className="mt-2 font-display text-2xl font-extrabold tabular-nums text-[#d8f36a]">
            {formatINR(summary.paidThisMonth)}
          </div>
          <div className="text-[11px] text-[#9cb0a5] mt-0.5">{formatMonthLabel(currentMonthValue())}</div>
        </Card>

        <Card className="p-4">
          <div className="flex items-center justify-between text-[#5c665f] text-xs font-semibold">
            <span>{mode === "owner" ? "Pending Invoices" : "Pending Due"}</span>
            <CalendarClock className="h-4 w-4 text-[#c88b52]" />
          </div>
          <div className="mt-2 font-display text-2xl font-extrabold tabular-nums text-[#102c26]">
            {formatINR(summary.pendingAmount)}
          </div>
          <div className="text-[11px] text-[#5c665f] mt-0.5">
            {summary.overdueCount > 0 ? `${summary.overdueCount} overdue` : "No overdue dues"}
          </div>
        </Card>

        <Card className="p-4">
          <div className="flex items-center justify-between text-[#5c665f] text-xs font-semibold">
            <span>{mode === "owner" ? "Total Collected" : "Total Paid"}</span>
            <Banknote className="h-4 w-4 text-[#166534]" />
          </div>
          <div className="mt-2 font-display text-2xl font-extrabold tabular-nums text-[#102c26]">
            {formatINR(summary.totalPaid)}
          </div>
          <div className="text-[11px] text-[#5c665f] mt-0.5">All-time verified ledger</div>
        </Card>

        <Card className="p-4">
          <div className="flex items-center justify-between text-[#5c665f] text-xs font-semibold">
            <span>HRA Receipts</span>
            <Receipt className="h-4 w-4 text-[#102c26]" />
          </div>
          <div className="mt-2 font-display text-2xl font-extrabold tabular-nums text-[#102c26]">
            {summary.receiptCount}
          </div>
          <div className="text-[11px] text-[#5c665f] mt-0.5">Ready to view or print</div>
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
            placeholder="Search receipt ID, home, locality, or email..."
            className="h-10 w-full rounded-full bg-[#f5f2e9] pl-10 pr-4 text-sm text-[#102c26] placeholder:text-[#7c857e] focus:outline-none focus:ring-2 focus:ring-[#102c26]/20"
          />
        </div>

        <div className="flex items-center gap-1 overflow-x-auto pb-0.5 lg:pb-0">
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
                    layoutId={`payment-status-pill-${mode}`}
                    transition={{ type: "spring", stiffness: 420, damping: 32 }}
                    className="absolute inset-0 rounded-full bg-[#102c26]"
                  />
                )}
                <span className="relative z-10">{tab.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Ledger List */}
      {loading ? (
        <div className="space-y-3">
          <Skeleton className="h-24 w-full" />
          <Skeleton className="h-24 w-full" />
        </div>
      ) : filteredPayments.length === 0 ? (
        <Card className="p-10 text-center space-y-3 border-dashed">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-[#e6eee9] text-[#102c26]">
            <Receipt className="h-6 w-6" />
          </div>
          <h3 className="font-display text-lg font-bold text-[#102c26]">No rent records yet</h3>
          <p className="text-sm text-[#5c665f] max-w-md mx-auto">
            {mode === "owner"
              ? "Send your first rent invoice to a tenant so they can pay online and receive an instant receipt."
              : "Make a simulated rent payment for any approved home to test checkout and generate an HRA-ready receipt."}
          </p>
          {mode !== "admin" && properties.length > 0 && (
            <Button variant="lime" size="sm" onClick={() => setCreateOpen(true)} className="rounded-full">
              <Plus className="h-4 w-4" />
              {mode === "owner" ? "Create First Invoice" : "Pay Rent Now"}
            </Button>
          )}
        </Card>
      ) : (
        <div className="space-y-3">
          {filteredPayments.map((p) => (
            <Card key={p.id} className="p-4 sm:p-5 hover:border-[#102c26]/30 transition-colors">
              <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                <div className="flex items-start gap-3.5 min-w-0">
                  <div className="h-14 w-14 rounded-2xl overflow-hidden bg-[#ebe6d8] shrink-0">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={p.propertyImage} alt={p.propertyTitle} className="h-full w-full object-cover" />
                  </div>
                  <div className="min-w-0 space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-display text-sm sm:text-base font-bold text-[#102c26] truncate">
                        {p.propertyTitle}
                      </span>
                      <Badge variant={statusBadgeVariant(p.status)} className="capitalize">
                        {p.status}
                      </Badge>
                      {p.isDemoPayment && (
                        <span className="rounded-full bg-[#f5f2e9] border border-[#dfd8c7] px-2 py-0.5 text-[10px] font-semibold text-[#5c665f]">
                          Demo
                        </span>
                      )}
                    </div>
                    <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-[#5c665f]">
                      <span className="inline-flex items-center gap-1">
                        <Building2 className="h-3.5 w-3.5" />
                        {p.propertyLocality}
                      </span>
                      <span>• {formatMonthLabel(p.billingMonth)}</span>
                      <span className="font-mono text-[11px]">{p.receiptNo}</span>
                    </div>
                    <div className="text-xs text-[#4a544d]">
                      {mode === "owner" ? (
                        <>
                          Tenant: <strong>{p.renterName}</strong> ({p.renterEmail})
                        </>
                      ) : mode === "admin" ? (
                        <>
                          <strong>{p.renterName}</strong> → <strong>{p.ownerName}</strong>
                        </>
                      ) : (
                        <>
                          Landlord: <strong>{p.ownerName}</strong>
                          {p.paymentMethod ? ` · ${RENT_METHOD_LABELS[p.paymentMethod] || p.paymentMethod}` : ""}
                        </>
                      )}
                    </div>
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-between lg:justify-end gap-3 pt-2 lg:pt-0 border-t lg:border-t-0 border-[#ebe6d8]">
                  <div className="text-left lg:text-right">
                    <div className="font-display text-xl font-extrabold text-[#102c26] tabular-nums">
                      {formatINR(p.totalAmount)}
                    </div>
                    <div className="text-[11px] text-[#5c665f]">
                      Rent {formatINR(p.rentAmount)}
                      {p.maintenanceAmount > 0 ? ` + ${formatINR(p.maintenanceAmount)} maint.` : ""}
                      {p.depositAmount > 0 ? ` + ${formatINR(p.depositAmount)} dep.` : ""}
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    {mode === "renter" && (p.status === "pending" || p.status === "overdue") && (
                      <Button
                        size="sm"
                        variant="lime"
                        className="rounded-full"
                        onClick={() => setPayingInvoice(p)}
                      >
                        <CreditCard className="h-3.5 w-3.5" />
                        Pay Now
                      </Button>
                    )}

                    {mode === "owner" && (p.status === "pending" || p.status === "overdue") && (
                      <>
                        <Button
                          size="sm"
                          variant="default"
                          className="rounded-full"
                          onClick={() => setOfflineTarget(p)}
                        >
                          <CheckCircle2 className="h-3.5 w-3.5" />
                          Mark Paid
                        </Button>
                        <Button
                          size="sm"
                          variant="outline"
                          className="rounded-full"
                          onClick={() => handleCancelInvoice(p.id)}
                        >
                          Cancel
                        </Button>
                      </>
                    )}

                    {p.status === "paid" && (
                      <Button
                        size="sm"
                        variant="outline"
                        className="rounded-full"
                        onClick={() => setReceipt(p)}
                      >
                        <FileText className="h-3.5 w-3.5" />
                        Receipt
                      </Button>
                    )}

                    <Button asChild size="sm" variant="ghost" className="rounded-full">
                      <Link href={`${helpBase}?category=rent_payment&receipt=${encodeURIComponent(p.receiptNo)}`}>
                        <HelpCircle className="h-3.5 w-3.5" />
                        Help
                      </Link>
                    </Button>
                  </div>
                </div>
              </div>
            </Card>
          ))}
        </div>
      )}

      {/* Create Rent Invoice (Owner) / Pay Rent Now (Renter) Modal */}
      <Dialog.Root open={createOpen} onOpenChange={setCreateOpen}>
        <Dialog.Portal>
          <Dialog.Overlay className="fixed inset-0 z-50 bg-[#102c26]/55 backdrop-blur-xs" />
          <Dialog.Content className="fixed left-1/2 top-1/2 z-50 w-[94vw] max-w-lg -translate-x-1/2 -translate-y-1/2 max-h-[90vh] overflow-y-auto rounded-3xl border border-[#dfd8c7] bg-white p-6 shadow-2xl">
            <div className="flex items-start justify-between gap-3 mb-4">
              <div>
                <Dialog.Title className="font-display text-xl font-extrabold text-[#102c26]">
                  {mode === "owner" ? "Create Rent Invoice" : "Pay Monthly Rent"}
                </Dialog.Title>
                <Dialog.Description className="text-xs text-[#5c665f] mt-0.5">
                  {mode === "owner"
                    ? "Send a payment request to your tenant. They can pay online (demo) or you can record an offline transfer."
                    : "Choose a property and simulated payment method. No real card or bank account is charged."}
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

            <form onSubmit={handleCreateSubmit} className="space-y-4">
              <div className="space-y-1.5">
                <Label htmlFor="rent-prop">Property</Label>
                <StyledSelect
                  id="rent-prop"
                  value={selectedPropertyId}
                  onValueChange={setSelectedPropertyId}
                  options={properties.map((p) => ({
                    value: p.id,
                    label: p.title,
                    description: `${p.locality} · Rent ${formatINR(p.rent)}`,
                    badge: formatINR(p.rent + p.maintenance),
                  }))}
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <Label htmlFor="rent-month">Billing Month</Label>
                  <Input
                    id="rent-month"
                    type="month"
                    value={billingMonth}
                    onChange={(e) => setBillingMonth(e.target.value)}
                    required
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="rent-parking">Parking Fee (₹)</Label>
                  <Input
                    id="rent-parking"
                    type="number"
                    min={0}
                    value={parkingAmount}
                    onChange={(e) => setParkingAmount(e.target.value)}
                  />
                </div>
              </div>

              {mode === "owner" && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div className="space-y-1.5">
                    <Label htmlFor="inv-email">Tenant Email</Label>
                    <Input
                      id="inv-email"
                      type="email"
                      value={renterEmail}
                      onChange={(e) => setRenterEmail(e.target.value)}
                      placeholder="renter@example.com"
                      required
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="inv-due">Due Date</Label>
                    <Input
                      id="inv-due"
                      type="date"
                      value={dueDate}
                      onChange={(e) => setDueDate(e.target.value)}
                      required
                    />
                  </div>
                  <div className="space-y-1.5 sm:col-span-2">
                    <Label htmlFor="inv-name">Tenant Name (optional)</Label>
                    <Input
                      id="inv-name"
                      type="text"
                      value={renterName}
                      onChange={(e) => setRenterName(e.target.value)}
                      placeholder="Auto-filled if registered on TrueStay"
                    />
                  </div>
                </div>
              )}

              {activeProperty && (
                <label className="flex items-center justify-between gap-3 rounded-2xl border border-[#dfd8c7] bg-[#f5f2e9] px-3.5 py-2.5 cursor-pointer">
                  <div className="flex items-center gap-2.5">
                    <input
                      type="checkbox"
                      checked={includeDeposit}
                      onChange={(e) => setIncludeDeposit(e.target.checked)}
                      className="h-4 w-4 accent-[#102c26]"
                    />
                    <span className="text-xs font-semibold text-[#102c26]">
                      Include refundable security deposit
                    </span>
                  </div>
                  <span className="text-xs font-bold text-[#102c26] tabular-nums">
                    {formatINR(activeProperty.deposit)}
                  </span>
                </label>
              )}

              {mode === "renter" && (
                <div className="space-y-2">
                  <Label>Payment Method (Demo Gateway)</Label>
                  <div className="grid grid-cols-3 gap-2">
                    {PAYMENT_METHODS.map((pm) => {
                      const Icon = pm.icon;
                      const active = method === pm.id;
                      return (
                        <button
                          key={pm.id}
                          type="button"
                          onClick={() => setMethod(pm.id)}
                          className={`rounded-2xl border p-2.5 text-left transition-all cursor-pointer ${
                            active
                              ? "border-[#102c26] bg-[#102c26] text-white shadow-sm"
                              : "border-[#dfd8c7] bg-white text-[#102c26] hover:bg-[#f5f2e9]"
                          }`}
                        >
                          <Icon className={`h-4 w-4 mb-1.5 ${active ? "text-[#d8f36a]" : "text-[#102c26]"}`} />
                          <div className="text-xs font-bold">{pm.label}</div>
                          <div className={`text-[10px] leading-tight ${active ? "text-[#c7d3cc]" : "text-[#5c665f]"}`}>
                            {pm.sub}
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              <div className="space-y-1.5">
                <Label htmlFor="rent-notes">Note (optional)</Label>
                <Input
                  id="rent-notes"
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="e.g., Includes water & balcony maintenance"
                />
              </div>

              {activeProperty && (
                <div className="rounded-2xl bg-[#102c26] text-white p-4 space-y-1.5 text-xs">
                  <div className="flex justify-between text-[#c7d3cc]">
                    <span>Base Rent</span>
                    <span className="tabular-nums">{formatINR(activeProperty.rent)}</span>
                  </div>
                  <div className="flex justify-between text-[#c7d3cc]">
                    <span>Maintenance</span>
                    <span className="tabular-nums">{formatINR(activeProperty.maintenance)}</span>
                  </div>
                  {Number(parkingAmount) > 0 && (
                    <div className="flex justify-between text-[#c7d3cc]">
                      <span>Parking</span>
                      <span className="tabular-nums">{formatINR(Number(parkingAmount))}</span>
                    </div>
                  )}
                  {includeDeposit && (
                    <div className="flex justify-between text-[#d8f36a]">
                      <span>Security Deposit (refundable)</span>
                      <span className="tabular-nums">{formatINR(activeProperty.deposit)}</span>
                    </div>
                  )}
                  <div className="flex justify-between pt-2 border-t border-white/15 font-display text-base font-extrabold text-[#d8f36a]">
                    <span>Total {mode === "owner" ? "Invoice" : "Payable"}</span>
                    <span className="tabular-nums">{formatINR(computedTotal)}</span>
                  </div>
                </div>
              )}

              <Button type="submit" variant="lime" className="w-full rounded-full" disabled={submitting}>
                {submitting
                  ? "Processing…"
                  : mode === "owner"
                    ? "Send Rent Invoice"
                    : `Pay ${formatINR(computedTotal)} (Demo)`}
              </Button>
            </form>
          </Dialog.Content>
        </Dialog.Portal>
      </Dialog.Root>

      {/* Pay Pending Invoice Modal */}
      <Dialog.Root open={Boolean(payingInvoice)} onOpenChange={(o) => !o && setPayingInvoice(null)}>
        <Dialog.Portal>
          <Dialog.Overlay className="fixed inset-0 z-50 bg-[#102c26]/55 backdrop-blur-xs" />
          <Dialog.Content className="fixed left-1/2 top-1/2 z-50 w-[92vw] max-w-md -translate-x-1/2 -translate-y-1/2 rounded-3xl border border-[#dfd8c7] bg-white p-6 shadow-2xl space-y-4">
            <Dialog.Title className="font-display text-xl font-extrabold text-[#102c26]">
              Pay Pending Invoice
            </Dialog.Title>
            {payingInvoice && (
              <>
                <div className="rounded-2xl bg-[#f5f2e9] p-3.5 text-xs space-y-1">
                  <div className="font-bold text-[#102c26] text-sm">{payingInvoice.propertyTitle}</div>
                  <div className="text-[#5c665f]">
                    {formatMonthLabel(payingInvoice.billingMonth)} · Receipt {payingInvoice.receiptNo}
                  </div>
                  <div className="pt-2 font-display text-2xl font-extrabold text-[#102c26] tabular-nums">
                    {formatINR(payingInvoice.totalAmount)}
                  </div>
                </div>
                <div className="grid grid-cols-3 gap-2">
                  {PAYMENT_METHODS.map((pm) => {
                    const Icon = pm.icon;
                    const active = payMethod === pm.id;
                    return (
                      <button
                        key={pm.id}
                        type="button"
                        onClick={() => setPayMethod(pm.id)}
                        className={`rounded-2xl border p-2.5 text-left transition-all cursor-pointer ${
                          active
                            ? "border-[#102c26] bg-[#102c26] text-white"
                            : "border-[#dfd8c7] bg-white text-[#102c26] hover:bg-[#f5f2e9]"
                        }`}
                      >
                        <Icon className={`h-4 w-4 mb-1 ${active ? "text-[#d8f36a]" : "text-[#102c26]"}`} />
                        <div className="text-xs font-bold">{pm.label}</div>
                      </button>
                    );
                  })}
                </div>
                <p className="text-[11px] text-[#5c665f]">
                  Simulated Demo Checkout — completes instantly with a downloadable rent receipt.
                </p>
                <div className="flex gap-2">
                  <Button variant="outline" className="flex-1 rounded-full" onClick={() => setPayingInvoice(null)}>
                    Cancel
                  </Button>
                  <Button variant="lime" className="flex-1 rounded-full" disabled={submitting} onClick={handlePayPending}>
                    {submitting ? "Paying…" : `Pay ${formatINR(payingInvoice.totalAmount)}`}
                  </Button>
                </div>
              </>
            )}
          </Dialog.Content>
        </Dialog.Portal>
      </Dialog.Root>

      {/* Owner Mark Offline Paid Modal */}
      <Dialog.Root open={Boolean(offlineTarget)} onOpenChange={(o) => !o && setOfflineTarget(null)}>
        <Dialog.Portal>
          <Dialog.Overlay className="fixed inset-0 z-50 bg-[#102c26]/55 backdrop-blur-xs" />
          <Dialog.Content className="fixed left-1/2 top-1/2 z-50 w-[92vw] max-w-md -translate-x-1/2 -translate-y-1/2 rounded-3xl border border-[#dfd8c7] bg-white p-6 shadow-2xl space-y-4">
            <Dialog.Title className="font-display text-lg font-extrabold text-[#102c26]">
              Record Offline Payment
            </Dialog.Title>
            {offlineTarget && (
              <>
                <p className="text-xs text-[#5c665f]">
                  Confirm you received <strong>{formatINR(offlineTarget.totalAmount)}</strong> from{" "}
                  <strong>{offlineTarget.renterName}</strong> for {formatMonthLabel(offlineTarget.billingMonth)}.
                </p>
                <div className="space-y-1.5">
                  <Label>Mode</Label>
                  <StyledSelect
                    value={offlineMethod}
                    onValueChange={(v) => setOfflineMethod(v as "bank_transfer" | "offline_cash")}
                    options={[
                      { value: "bank_transfer", label: "Bank Transfer / NEFT / IMPS" },
                      { value: "offline_cash", label: "Cash Receipt" },
                    ]}
                  />
                </div>
                <div className="space-y-1.5">
                  <Label>UTR / Reference No. (optional)</Label>
                  <Input
                    value={offlineRef}
                    onChange={(e) => setOfflineRef(e.target.value)}
                    placeholder="e.g., UTR1234567890"
                  />
                </div>
                <div className="flex gap-2">
                  <Button variant="outline" className="flex-1 rounded-full" onClick={() => setOfflineTarget(null)}>
                    Cancel
                  </Button>
                  <Button className="flex-1 rounded-full" disabled={submitting} onClick={handleMarkOfflinePaid}>
                    {submitting ? "Saving…" : "Confirm Paid"}
                  </Button>
                </div>
              </>
            )}
          </Dialog.Content>
        </Dialog.Portal>
      </Dialog.Root>

      {/* Printable HRA-Friendly Receipt Modal */}
      <Dialog.Root open={Boolean(receipt)} onOpenChange={(o) => !o && setReceipt(null)}>
        <Dialog.Portal>
          <Dialog.Overlay className="fixed inset-0 z-50 bg-[#102c26]/60 backdrop-blur-xs print:hidden" />
          <Dialog.Content className="fixed left-1/2 top-1/2 z-50 w-[94vw] max-w-lg -translate-x-1/2 -translate-y-1/2 rounded-3xl border border-[#dfd8c7] bg-white p-6 shadow-2xl receipt-print-area">
            {receipt && (
              <div className="space-y-5">
                <div className="flex items-start justify-between gap-3 border-b border-[#ebe6d8] pb-4">
                  <div>
                    <div className="font-display text-2xl font-extrabold tracking-tight text-[#102c26]">
                      tru<span className="text-[#c88b52]">-</span>stay<span className="text-[#c88b52]">.</span>
                    </div>
                    <div className="text-xs font-semibold uppercase tracking-wider text-[#5c665f] mt-0.5">
                      Rent Payment Receipt (HRA Format)
                    </div>
                  </div>
                  <Badge variant="success" className="px-3 py-1">
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    PAID
                  </Badge>
                </div>

                <div className="grid grid-cols-2 gap-3 text-xs">
                  <div>
                    <div className="text-[#5c665f]">Receipt No.</div>
                    <div className="font-mono font-bold text-[#102c26]">{receipt.receiptNo}</div>
                  </div>
                  <div className="text-right">
                    <div className="text-[#5c665f]">Billing Month</div>
                    <div className="font-bold text-[#102c26]">{formatMonthLabel(receipt.billingMonth)}</div>
                  </div>
                  <div>
                    <div className="text-[#5c665f]">Received From (Tenant)</div>
                    <div className="font-bold text-[#102c26]">{receipt.renterName}</div>
                    <div className="text-[#5c665f]">{receipt.renterEmail}</div>
                  </div>
                  <div className="text-right">
                    <div className="text-[#5c665f]">Paid To (Landlord)</div>
                    <div className="font-bold text-[#102c26]">{receipt.ownerName}</div>
                    <div className="text-[#5c665f]">{receipt.ownerEmail}</div>
                  </div>
                </div>

                <div className="rounded-2xl bg-[#f5f2e9] p-3.5 text-xs">
                  <div className="text-[#5c665f]">Property Address</div>
                  <div className="font-bold text-[#102c26] mt-0.5">{receipt.propertyTitle}</div>
                  <div className="text-[#4a544d]">
                    {receipt.propertyAddress || `${receipt.propertyLocality}, Bengaluru, Karnataka`}
                  </div>
                </div>

                <div className="space-y-2 text-sm border-t border-b border-[#ebe6d8] py-3">
                  <div className="flex justify-between">
                    <span className="text-[#5c665f]">Monthly Rent</span>
                    <span className="font-semibold tabular-nums">{formatINR(receipt.rentAmount)}</span>
                  </div>
                  {receipt.maintenanceAmount > 0 && (
                    <div className="flex justify-between">
                      <span className="text-[#5c665f]">Maintenance</span>
                      <span className="font-semibold tabular-nums">{formatINR(receipt.maintenanceAmount)}</span>
                    </div>
                  )}
                  {receipt.parkingAmount > 0 && (
                    <div className="flex justify-between">
                      <span className="text-[#5c665f]">Parking</span>
                      <span className="font-semibold tabular-nums">{formatINR(receipt.parkingAmount)}</span>
                    </div>
                  )}
                  {receipt.depositAmount > 0 && (
                    <div className="flex justify-between">
                      <span className="text-[#5c665f]">Refundable Security Deposit</span>
                      <span className="font-semibold tabular-nums">{formatINR(receipt.depositAmount)}</span>
                    </div>
                  )}
                  <div className="flex justify-between pt-2 border-t border-[#dfd8c7] font-display text-lg font-extrabold text-[#102c26]">
                    <span>Total Paid</span>
                    <span className="tabular-nums">{formatINR(receipt.totalAmount)}</span>
                  </div>
                </div>

                <div className="flex flex-wrap justify-between gap-2 text-[11px] text-[#5c665f]">
                  <span>
                    Method: <strong>{receipt.paymentMethod ? RENT_METHOD_LABELS[receipt.paymentMethod] || receipt.paymentMethod : "—"}</strong>
                  </span>
                  <span>
                    Ref: <strong className="font-mono">{receipt.paymentRef || "—"}</strong>
                  </span>
                </div>

                {receipt.isDemoPayment && (
                  <div className="rounded-xl bg-[#f7ebde] px-3 py-2 text-[11px] text-[#8c5420]">
                    <strong>Demo Record:</strong> Generated via simulated TrueStay payment gateway for academic demonstration. Not valid as a tax filing document.
                  </div>
                )}

                <div className="flex gap-2 print:hidden">
                  <Button variant="outline" className="flex-1 rounded-full" onClick={() => setReceipt(null)}>
                    Close
                  </Button>
                  <Button variant="lime" className="flex-1 rounded-full" onClick={() => window.print()}>
                    <Printer className="h-4 w-4" />
                    Print / Save PDF
                  </Button>
                </div>
              </div>
            )}
          </Dialog.Content>
        </Dialog.Portal>
      </Dialog.Root>
    </div>
  );
}
