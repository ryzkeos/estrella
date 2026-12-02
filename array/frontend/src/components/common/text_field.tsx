"use client";
import { useId, useState, type InputHTMLAttributes } from "react";
import { format_text } from "@/shared/utils/format_text";
import { Icon } from "./icon";

interface TextFieldProps extends Omit<InputHTMLAttributes<HTMLInputElement>, "onChange" | "placeholder"> {
  label: string;
  value: string;
  onChange: (value: string) => void;
  error?: string;
  compact?: boolean;
}

export function TextField({ label, value, onChange, error, compact = false, type = "text", className, ...rest }: TextFieldProps) {
  const id = useId();
  const [revealed, set_revealed] = useState(false);
  const is_password = type === "password";
  const error_id = `${id}_error`;
  return (
    <div className={`text_field ${error ? "text_field_invalid" : ""} ${className ?? ""}`}>
      <div className="text_field_box">
        <input
          {...rest}
          id={id}
          className="text_field_input"
          type={is_password && revealed ? "text" : type}
          value={value}
          placeholder=" "
          onChange={(event) => onChange(event.target.value)}
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? error_id : undefined}
        />
        <label className="text_field_label" htmlFor={id}>{format_text(label)}</label>
        {is_password && (
          <button type="button" className="text_field_action" aria-label={revealed ? "Hide Password" : "Show Password"} title={revealed ? "Hide Password" : "Show Password"} onClick={() => set_revealed((v) => !v)}>
            <Icon name={revealed ? "eye_off" : "eye"} size={18} />
          </button>
        )}
      </div>
      {!compact && <p className="field_error" id={error_id} role={error ? "alert" : undefined}>{error ?? ""}</p>}
    </div>
  );
}
