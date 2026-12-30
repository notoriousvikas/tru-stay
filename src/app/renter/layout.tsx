import { DashboardShell, type NavItem } from "@/components/dashboard/dashboard-shell";

const RENTER_NAV: NavItem[] = [
  { href: "/renter", label: "Overview", icon: "dashboard", section: "Discover" },
  { href: "/renter/ai", label: "tru-stay AI", icon: "ai", section: "Discover" },
  { href: "/renter/saved", label: "Saved Homes", icon: "saved", section: "Discover" },
  { href: "/renter/searches", label: "Saved Searches", icon: "searches", section: "Discover" },
  { href: "/renter/messages", label: "Owner Messages", icon: "messages", section: "Connect & Pay" },
  { href: "/renter/payments", label: "Rent Payments", icon: "payments", section: "Connect & Pay" },
  { href: "/renter/help", label: "Help Desk", icon: "help", section: "Connect & Pay" },
  { href: "/renter/subscription", label: "Subscription", icon: "subscription", section: "Account" },
  { href: "/renter/preferences", label: "Preferences", icon: "prefs", section: "Account" },
];

export default function RenterLayout({ children }: { children: React.ReactNode }) {
  return (
    <DashboardShell role="renter" navItems={RENTER_NAV}>
      {children}
    </DashboardShell>
  );
}
