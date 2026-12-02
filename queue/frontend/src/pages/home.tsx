import { useRouter } from "next/router";
import { useEffect } from "react";
import { Skeleton } from "@/components/common/skeleton";
import { PublicLayout } from "@/layouts/public_layout";
import { use_auth } from "@/state/auth_context";

const HOME_BY_ROLE = { teller: "/counter", admin: "/admin" } as const;

export default function HomePage() {
  const { user, ready } = use_auth();
  const router = useRouter();

  useEffect(() => {
    if (!ready) return;
    void router.replace(user ? HOME_BY_ROLE[user.role] : "/login");
  }, [ready, user, router]);

  return <PublicLayout bar={false}><Skeleton rows={4} /></PublicLayout>;
}
