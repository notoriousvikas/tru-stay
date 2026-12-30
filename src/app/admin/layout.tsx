import { DashboardShell, type NavItem } from "@/components/dashboard/dashboard-shell";

const ADMIN_NAV: NavItem[] = [
  { href: "/admin", label: "Overview", icon: "dashboard", section: "Moderation" },
  { href: "/admin/listings", label: "Review Listings", icon: "review", section: "Moderation" },
  { href: "/admin/ads", label: "Sponsored Ads", icon: "ads", section: "Moderation" },
  { href: "/admin/payments", label: "Rent Ledger", icon: "payments", section: "Operations" },
  { href: "/admin/help", label: "Help Desk", icon: "help", section: "Operations" },
  { href: "/admin/users", label: "Users", icon: "users", section: "Operations" },
  { href: "/admin/benchmarks", label: "Benchmarks", icon: "benchmark", section: "System" },
  { href: "/admin/logs", label: "API Logs", icon: "logs", section: "System" },
];

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  return (
    <DashboardShell role="admin" navItems={ADMIN_NAV}>
      {children}
    </DashboardShell>
  );
}
