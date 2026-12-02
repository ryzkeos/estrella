import type { ReactNode } from "react";
import { format_text } from "@/shared/utils/format_text";
import { Icon } from "./icon";

export function Banner({ kind = "info", children }: { kind?: "info" | "warning" | "error" | "success"; children: ReactNode }) {
  return (
    <div className={`banner banner_${kind}`} role={kind === "error" ? "alert" : "status"}>
      <Icon name={kind === "error" || kind === "warning" ? "alert" : kind === "success" ? "check" : "info"} size={18} />
      <div className="banner_text">{typeof children === "string" ? format_text(children) : children}</div>
    </div>
  );
}
