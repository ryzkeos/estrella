import { useId, type SelectHTMLAttributes } from "react";
import { cx } from "@/shared/utils/cx";
import { format_text } from "@/shared/utils/format_text";
import { Icon } from "./icon";
import styles from "./select_field.module.css";

interface SelectFieldProps extends Omit<SelectHTMLAttributes<HTMLSelectElement>, "children"> {
  label: string;
  options: { value: string; label: string }[];
  error?: string;
  compact?: boolean;
}

export function SelectField({ label, options, error, compact = false, ...rest }: SelectFieldProps) {
  const id = useId();
  const error_id = `${id}_error`;
  return (
    <div className={cx(styles.root, error && styles.invalid, compact && styles.compact)}>
      <div className={styles.box}>
        <select {...rest} id={id} className={styles.control} aria-invalid={error ? true : undefined} aria-describedby={compact ? undefined : error_id} aria-label={compact ? format_text(label) : undefined}>
          {options.map((option) => (
            <option key={option.value} value={option.value}>
              {format_text(option.label)}
            </option>
          ))}
        </select>
        {compact ? null : (
          <label className={styles.label} htmlFor={id}>
            {format_text(label)}
          </label>
        )}
        <span className={styles.chevron}>
          <Icon name="chevron_down" size={18} />
        </span>
      </div>
      {compact ? null : (
        <div className={styles.error_slot} id={error_id}>
          {error ? format_text(error) : null}
        </div>
      )}
    </div>
  );
}
