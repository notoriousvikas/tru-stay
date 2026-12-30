import { z } from "zod";

export const RENT_PAYMENT_METHODS = [
  "upi_demo",
  "card_demo",
  "netbanking_demo",
  "offline_cash",
  "bank_transfer",
] as const;

export const DEMO_ONLINE_METHODS = ["upi_demo", "card_demo", "netbanking_demo"] as const;

export const createRentPaymentSchema = z.object({
  propertyId: z.string().min(1, "Please select a property"),
  billingMonth: z.string().regex(/^\d{4}-\d{2}$/, "Billing month must be YYYY-MM"),
  // For owner-initiated rent requests / invoices
  renterEmail: z.string().email("Enter a valid tenant email").optional(),
  renterName: z.string().trim().min(2).max(80).optional(),
  dueDate: z.string().optional(),
  // Amounts (for renter direct pay we validate/derive safely from property or allowed deposit)
  rentAmount: z.number().min(0).max(500000).optional(),
  maintenanceAmount: z.number().min(0).max(100000).optional(),
  parkingAmount: z.number().min(0).max(50000).optional(),
  includeDeposit: z.boolean().optional(),
  depositAmount: z.number().min(0).max(5000000).optional(),
  payNow: z.boolean().optional(),
  paymentMethod: z.enum(DEMO_ONLINE_METHODS).optional(),
  notes: z.string().trim().max(500).optional(),
});

export const updateRentPaymentSchema = z.discriminatedUnion("action", [
  z.object({
    action: z.literal("pay_demo"),
    paymentMethod: z.enum(DEMO_ONLINE_METHODS),
    notes: z.string().trim().max(500).optional(),
  }),
  z.object({
    action: z.literal("mark_offline_paid"),
    paymentMethod: z.enum(["offline_cash", "bank_transfer"]).default("bank_transfer"),
    paymentRef: z.string().trim().max(80).optional(),
    notes: z.string().trim().max(500).optional(),
  }),
  z.object({
    action: z.literal("cancel"),
    notes: z.string().trim().max(500).optional(),
  }),
]);

export const TICKET_CATEGORIES = [
  "rent_payment",
  "lease_deposit",
  "property_issue",
  "maintenance",
  "listing_approval",
  "account_billing",
  "safety_fraud",
  "other",
] as const;

export const TICKET_PRIORITIES = ["low", "medium", "high", "urgent"] as const;
export const TICKET_STATUSES = ["open", "in_progress", "resolved", "closed"] as const;

export const TICKET_CATEGORY_LABELS: Record<(typeof TICKET_CATEGORIES)[number], string> = {
  rent_payment: "Rent Payment & Receipt",
  lease_deposit: "Lease & Security Deposit",
  property_issue: "Property Condition",
  maintenance: "Maintenance & Repairs",
  listing_approval: "Listing Review / Approval",
  account_billing: "Account & Subscription",
  safety_fraud: "Safety / Fraud Report",
  other: "General Question",
};

export const TICKET_PRIORITY_LABELS: Record<(typeof TICKET_PRIORITIES)[number], string> = {
  low: "Low",
  medium: "Medium",
  high: "High",
  urgent: "Urgent",
};

export const TICKET_STATUS_LABELS: Record<(typeof TICKET_STATUSES)[number], string> = {
  open: "Open",
  in_progress: "In Progress",
  resolved: "Resolved",
  closed: "Closed",
};

export const createTicketSchema = z.object({
  category: z.enum(TICKET_CATEGORIES),
  priority: z.enum(TICKET_PRIORITIES).default("medium"),
  subject: z.string().trim().min(5, "Subject must be at least 5 characters").max(140),
  description: z.string().trim().min(10, "Please describe the issue (10+ characters)").max(2000),
  relatedPropertyId: z.string().optional(),
  relatedPaymentId: z.string().optional(),
  relatedReceiptNo: z.string().trim().max(40).optional(),
});

export const replyTicketSchema = z.object({
  body: z.string().trim().min(2, "Reply cannot be empty").max(2000),
});

export const updateTicketSchema = z.object({
  status: z.enum(TICKET_STATUSES).optional(),
  priority: z.enum(TICKET_PRIORITIES).optional(),
});

export const RENT_METHOD_LABELS: Record<string, string> = {
  upi_demo: "UPI (Demo)",
  card_demo: "Card (Demo)",
  netbanking_demo: "Net Banking (Demo)",
  offline_cash: "Cash (Offline)",
  bank_transfer: "Bank Transfer / NEFT",
};
