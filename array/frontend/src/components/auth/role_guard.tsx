"use client";
import { useRouter } from "next/navigation";
import { useEffect, type ReactNode } from "react";
import { Skeleton } from "@/components/common/skeleton";
import { EmptyState } from "@/components/common/empty_state";
import { use_auth } from "@/state/auth_context";
import type { UserRole } from "@/types/api";

export function RoleGuard({ roles, children }: { roles?: UserRole[]; children: ReactNode }) {
  const { user, status } = use_auth();
  const router = useRouter();
  useEffect(() => { if (status === "guest") router.replace("/login"); }, [status, router]);
  if (status !== "authenticated" || !user) return <Skeleton lines={5} />;
  if (roles && !roles.includes(user.role)) {
    return <EmptyState icon="alert" title="Access Not Allowed" body="Your role cannot open this page. Ask an administrator if you need access." />;
  }
  return <>{children}</>;
}
