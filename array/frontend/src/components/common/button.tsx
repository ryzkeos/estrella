import type { ButtonHTMLAttributes, ReactNode } from "react";
import { format_text } from "@/shared/utils/format_text";
import { Icon } from "./icon";

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: "primary" | "secondary" | "danger" | "text";
  loading?: boolean;
  icon?: string;
  children?: ReactNode;
}

export function Button({ variant = "secondary", loading = false, icon, disabled, children, className, type = "button", ...rest }: ButtonProps) {
  const classes = ["button", `button_${variant}`, className ?? ""].filter(Boolean).join(" ");
  return (
    <button {...rest} type={type} className={classes} disabled={disabled || loading} aria-busy={loading || undefined}>
      {loading ? <span className="button_spinner" aria-hidden="true" /> : icon ? <Icon name={icon} size={18} /> : null}
      {children !== undefined && <span className="button_label">{typeof children === "string" ? format_text(children) : children}</span>}
    </button>
  );
}
