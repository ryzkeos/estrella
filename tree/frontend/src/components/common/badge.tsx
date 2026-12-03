import { cx } from "@/shared/utils/cx";
import { format_text } from "@/shared/utils/format_text";
import { Icon, type IconName } from "./icon";
import styles from "./badge.module.css";

interface BadgeProps {
  tone?: "neutral" | "accent" | "success" | "warning" | "error" | "info";
  icon?: IconName;
  children: string;
}

export function Badge({ tone = "neutral", icon, children }: BadgeProps) {
  return (
    <span className={cx(styles.badge, styles[tone])}>
      {icon ? <Icon name={icon} size={14} /> : null}
      {format_text(children)}
    </span>
  );
}
