import type { ButtonHTMLAttributes } from "react";
import { format_text } from "@/shared/utils/format_text";
import { Icon } from "./icon";

interface IconButtonProps extends Omit<ButtonHTMLAttributes<HTMLButtonElement>, "title" | "aria-label"> {
  icon: string;
  label: string;
  danger?: boolean;
}

export function IconButton({ icon, label, danger = false, className, type = "button", ...rest }: IconButtonProps) {
  const text = format_text(label);
  return (
    <button {...rest} type={type} aria-label={text} title={rest.disabled ? text : text} className={`icon_button ${danger ? "icon_button_danger" : ""} ${className ?? ""}`}>
      <Icon name={icon} size={18} />
    </button>
  );
}
