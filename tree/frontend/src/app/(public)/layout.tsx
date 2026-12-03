"use client";

import { useRouter } from "next/navigation";
import { useEffect, type ReactNode } from "react";
import { use_auth } from "@/state/auth_context";

export default function PublicLayout({ children }: { children: ReactNode }) {
  const { user, ready } = use_auth();
  const router = useRouter();

  useEffect(() => {
    if (ready && user) router.replace("/");
  }, [ready, user, router]);

  return <>{children}</>;
}
