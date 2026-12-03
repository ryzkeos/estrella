import type { ReactNode } from "react";
import { cx } from "@/shared/utils/cx";
import { format_text } from "@/shared/utils/format_text";
import { Icon } from "./icon";
import styles from "./banner.module.css";

interface BannerProps {
  tone?: "info" | "success" | "warning" | "error";
  children: ReactNode;
}

export function Banner({ tone = "info", children }: BannerProps) {
  return (
    <div className={cx(styles.banner, styles[tone])} role={tone === "error" ? "alert" : "status"}>
      <Icon name={tone === "success" ? "check" : tone === "info" ? "info" : "alert"} size={20} />
      <div className={styles.text}>{typeof children === "string" ? format_text(children) : children}</div>
    </div>
  );
}
