import type { UserRole } from "@/types/api";

export const APP_NAME = "Slot Stage";
export const APP_TAGLINE = "Every seat is a slot in an array. Take an index and keep it.";

export type NavRole = UserRole | "guest";
export interface NavItem { href: string; label: string; icon: string; roles: NavRole[] }

export const NAV_ITEMS: NavItem[] = [
  { href: "/", label: "Concerts", icon: "music", roles: ["guest", "buyer", "staff", "admin"] },
  { href: "/tickets", label: "My Tickets", icon: "ticket", roles: ["buyer", "staff", "admin"] },
  { href: "/check_in", label: "Check-In", icon: "scan", roles: ["staff", "admin"] },
  { href: "/admin/concerts", label: "Manage", icon: "layers", roles: ["admin"] },
  { href: "/admin/orders", label: "Orders", icon: "receipt", roles: ["admin"] },
  { href: "/admin/reports", label: "Reports", icon: "chart", roles: ["admin"] },
  { href: "/users", label: "Users", icon: "users", roles: ["admin"] },
  { href: "/audit_logs", label: "Activity", icon: "clock", roles: ["admin"] },
];
