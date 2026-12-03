import type { ButtonHTMLAttributes } from "react";
import { cx } from "@/shared/utils/cx";
import { format_text } from "@/shared/utils/format_text";
import { Icon, type IconName } from "./icon";
import styles from "./icon_button.module.css";

interface IconButtonProps extends Omit<ButtonHTMLAttributes<HTMLButtonElement>, "aria-label"> {
  icon: IconName;
  label: string;
  tone?: "default" | "danger";
  outlined?: boolean;
  compact?: boolean;
}

export function IconButton({ icon, label, tone = "default", outlined = false, compact = false, className, type = "button", title, ...rest }: IconButtonProps) {
  const text = format_text(label);
  return (
    <button
      type={type}
      aria-label={text}
      title={title ?? text}
      className={cx(styles.icon_button, tone === "danger" && styles.danger, outlined && styles.outlined, compact && styles.compact, className)}
      {...rest}
    >
      <Icon name={icon} size={compact ? 16 : 20} />
    </button>
  );
}
