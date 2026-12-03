import Link from "next/link";
import { EmptyState } from "@/components/common/empty_state";

export default function NotFound() {
  return (
    <div style={{ minHeight: "100dvh", display: "grid", placeItems: "center", padding: "1rem" }}>
      <EmptyState
        icon="help"
        title="Page Not Found"
        body="The page you are looking for does not exist or was moved."
        action={
          <Link href="/" style={{ color: "var(--accent)", fontWeight: 600 }}>
            Back To Dashboard
          </Link>
        }
      />
    </div>
  );
}
