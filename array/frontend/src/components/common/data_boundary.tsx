import type { ReactNode } from "react";
import { EmptyState } from "./empty_state";
import { ErrorState } from "./error_state";
import { Skeleton } from "./skeleton";

interface DataBoundaryProps {
  status: "loading" | "error" | "success";
  error: string;
  onRetry: () => void;
  is_empty: boolean;
  empty_title: string;
  empty_body?: string;
  empty_action?: ReactNode;
  skeleton_lines?: number;
  children: ReactNode;
}

export function DataBoundary({ status, error, onRetry, is_empty, empty_title, empty_body, empty_action, skeleton_lines, children }: DataBoundaryProps) {
  if (status === "loading") return <Skeleton lines={skeleton_lines} />;
  if (status === "error") return <ErrorState message={error} onRetry={onRetry} />;
  if (is_empty) return <EmptyState title={empty_title} body={empty_body} action={empty_action} />;
  return <>{children}</>;
}
