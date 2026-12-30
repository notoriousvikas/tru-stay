import { DashboardShell, type NavItem } from "@/components/dashboard/dashboard-shell";

const OWNER_NAV: NavItem[] = [
  { href: "/owner", label: "My Listings", icon: "listings", section: "Portfolio" },
  { href: "/owner/listings/new", label: "Add Listing", icon: "add", section: "Portfolio" },
  { href: "/owner/ads", label: "Sponsored Ads", icon: "ads", section: "Growth & Earnings" },
  { href: "/owner/wallet", label: "Owner Wallet", icon: "payments", section: "Growth & Earnings" },
  { href: "/owner/payments", label: "Rent Collection", icon: "receipt", section: "Growth & Earnings" },
  { href: "/owner/messages", label: "Renter Messages", icon: "messages", section: "Support" },
  { href: "/owner/help", label: "Help Desk", icon: "help", section: "Support" },
  { href: "/owner/subscription", label: "Subscription", icon: "subscription", section: "Support" },
];

export default function OwnerLayout({ children }: { children: React.ReactNode }) {
  return (
    <DashboardShell role="owner" navItems={OWNER_NAV}>
      {children}
    </DashboardShell>
  );
}
