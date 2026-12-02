import type { ButtonHTMLAttributes } from "react";
import { format_text } from "@/shared/utils/format_text";
import { Icon, type IconName } from "./icon";

interface IconButtonProps extends Omit<ButtonHTMLAttributes<HTMLButtonElement>, "children" | "title"> {
  icon: IconName;
  label: string;
  danger?: boolean;
  reason?: string;
}

export function IconButton({ icon, label, danger = false, reason, disabled, className, type = "button", ...rest }: IconButtonProps) {
  const text = format_text(label);
  const title = disabled && reason ? `${text}: ${format_text(reason)}` : text;
  return (
    <button
      {...rest}
      type={type}
      className={["icon_button", danger ? "icon_button_danger" : "", className ?? ""].filter(Boolean).join(" ")}
      aria-label={text}
      title={title}
      disabled={disabled}
    >
      <Icon name={icon} size={18} />
    </button>
  );
}
