"use client";

import { useId, useState, type InputHTMLAttributes, type TextareaHTMLAttributes } from "react";
import { cx } from "@/shared/utils/cx";
import { format_text } from "@/shared/utils/format_text";
import { IconButton } from "./icon_button";
import styles from "./text_field.module.css";

interface Common {
  label: string;
  error?: string;
  on_help?: () => void;
}

type InputProps = Common & { multiline?: false } & Omit<InputHTMLAttributes<HTMLInputElement>, "placeholder">;
type AreaProps = Common & { multiline: true } & Omit<TextareaHTMLAttributes<HTMLTextAreaElement>, "placeholder">;

export function TextField(props: InputProps | AreaProps) {
  const { label, error, on_help, multiline, ...rest } = props;
  const id = useId();
  const error_id = `${id}_error`;
  const [revealed, set_revealed] = useState(false);
  const input_type = !multiline ? (rest as InputHTMLAttributes<HTMLInputElement>).type : undefined;
  const is_password = input_type === "password";
  const trailing_count = is_password ? (on_help ? 2 : 1) : 0;
  const shared = {
    id,
    placeholder: " ",
    "aria-invalid": error ? true : undefined,
    "aria-describedby": error_id,
    className: styles.control,
  };

  return (
    <div className={cx(styles.root, error && styles.invalid, multiline && styles.multiline)}>
      <div className={cx(styles.box, trailing_count === 1 && styles.has_trailing, trailing_count === 2 && styles.has_two_trailing)}>
        {multiline ? (
          <textarea {...(rest as TextareaHTMLAttributes<HTMLTextAreaElement>)} {...shared} />
        ) : (
          <input
            {...(rest as InputHTMLAttributes<HTMLInputElement>)}
            {...shared}
            type={is_password && revealed ? "text" : input_type}
          />
        )}
        <label className={styles.label} htmlFor={id}>
          {format_text(label)}
        </label>
        {is_password ? (
          <span className={styles.trailing}>
            {on_help ? <IconButton compact icon="help" label="Password Help" onClick={on_help} /> : null}
            <IconButton compact icon={revealed ? "eye_off" : "eye"} label={revealed ? "Hide Password" : "Show Password"} onClick={() => set_revealed((value) => !value)} />
          </span>
        ) : null}
      </div>
      <div className={styles.error_slot} id={error_id}>
        {error ? format_text(error) : null}
      </div>
    </div>
  );
}
