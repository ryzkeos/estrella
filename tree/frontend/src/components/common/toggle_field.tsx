import type { InputHTMLAttributes } from "react";
import { format_text } from "@/shared/utils/format_text";
import styles from "./toggle_field.module.css";

interface ToggleFieldProps extends Omit<InputHTMLAttributes<HTMLInputElement>, "type"> {
  label: string;
}

export function ToggleField({ label, ...rest }: ToggleFieldProps) {
  return (
    <label className={styles.toggle}>
      <input {...rest} type="checkbox" className={styles.input} />
      <span className={styles.text}>{format_text(label)}</span>
    </label>
  );
}
