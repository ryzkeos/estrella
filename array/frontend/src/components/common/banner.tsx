import type { ReactNode } from "react";
import { Icon } from "./icon";

export function Banner({ kind = "info", children }: { kind?: "info" | "warning" | "error" | "success"; children: ReactNode }) {
  return (
    <div className={`banner banner_${kind}`} role={kind === "error" ? "alert" : "status"}>
      <Icon name={kind === "success" ? "check" : kind === "info" ? "help" : "alert"} size={18} />
      <div>{children}</div>
    </div>
  );
}
