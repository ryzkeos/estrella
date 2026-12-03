"use client";

import { useRouter } from "next/navigation";
import type { ReactNode } from "react";
import { Button } from "@/components/common/button";
import { EmptyState } from "@/components/common/empty_state";
import { use_auth } from "@/state/auth_context";
import type { Role } from "@/types";

export function RoleGate({ roles, children }: { roles: Role[]; children: ReactNode }) {
  const { user } = use_auth();
  const router = useRouter();
  if (!user) {
    return (
      <EmptyState
        icon="lock"
        title="Log In Required"
        body="Log in to see this page. Guests can still explore the tree and build a summary."
        action={<Button variant="primary" onClick={() => router.push("/login")}>Log In</Button>}
      />
    );
  }
  if (!roles.includes(user.role)) return <EmptyState icon="lock" title="Access Restricted" body="You do not have permission to view this page." />;
  return <>{children}</>;
}
