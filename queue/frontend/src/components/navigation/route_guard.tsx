import { useRouter } from "next/router";
import { useEffect, type ReactNode } from "react";
import { Skeleton } from "@/components/common/skeleton";
import { use_auth } from "@/state/auth_context";
import type { UserRole } from "@/types/models";

export function RouteGuard({ roles, children }: { roles?: UserRole[]; children: ReactNode }) {
  const { user, ready } = use_auth();
  const router = useRouter();
  const allowed = Boolean(user) && (!roles || roles.includes(user!.role));

  useEffect(() => {
    if (!ready) return;
    if (!user) void router.replace(`/login?next=${encodeURIComponent(router.asPath)}`);
    else if (!allowed) void router.replace("/home");
  }, [ready, user, allowed, router]);

  if (!ready || !allowed) return <div className="page_frame"><Skeleton rows={5} /></div>;
  return <>{children}</>;
}
