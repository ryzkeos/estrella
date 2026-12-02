import type { ButtonHTMLAttributes, ReactNode } from "react";
import { format_text } from "@/shared/utils/format_text";
import { Icon, type IconName } from "./icon";

interface ButtonProps extends Omit<ButtonHTMLAttributes<HTMLButtonElement>, "children"> {
  variant?: "primary" | "secondary" | "danger" | "text";
  loading?: boolean;
  icon?: IconName;
  grow?: boolean;
  children?: ReactNode;
}

export function Button({ variant = "secondary", loading = false, icon, grow = false, children, disabled, className, type = "button", ...rest }: ButtonProps) {
  const classes = ["button", `button_${variant}`, grow ? "button_grow" : "", className ?? ""].filter(Boolean).join(" ");
  return (
    <button {...rest} type={type} className={classes} disabled={disabled || loading} aria-busy={loading || undefined}>
      {loading ? <span className="spinner" aria-hidden="true" /> : icon ? <Icon name={icon} size={18} /> : null}
      <span className="button_label">{typeof children === "string" ? format_text(children) : children}</span>
    </button>
  );
}
