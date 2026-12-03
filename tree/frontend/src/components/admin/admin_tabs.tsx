"use client";

import { usePathname, useRouter } from "next/navigation";
import { Tabs } from "@/components/common/tabs";

const ITEMS = [
  { id: "/admin", label: "Overview" },
  { id: "/admin/tree", label: "Tree" },
  { id: "/admin/users", label: "Users" },
  { id: "/admin/logs", label: "Activity" },
];

export function AdminTabs() {
  const pathname = usePathname();
  const router = useRouter();
  const value = ITEMS.find((item) => item.id !== "/admin" && pathname.startsWith(item.id))?.id ?? "/admin";
  return <Tabs label="Admin Sections" items={ITEMS} value={value} on_change={(id) => router.push(id)} />;
}
