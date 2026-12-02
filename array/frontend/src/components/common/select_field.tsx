"use client";
import { useId, type SelectHTMLAttributes } from "react";
import { format_text } from "@/shared/utils/format_text";
import { Icon } from "./icon";

export interface SelectOption { value: string; label: string; disabled?: boolean }

interface SelectFieldProps extends Omit<SelectHTMLAttributes<HTMLSelectElement>, "onChange"> {
  label: string;
  value: string;
  onChange: (value: string) => void;
  options: SelectOption[];
  error?: string;
  placeholder?: string;
}

export function SelectField({ label, value, onChange, options, error, placeholder = "Select", className, ...rest }: SelectFieldProps) {
  const id = useId();
  const error_id = `${id}_error`;
  return (
    <div className={`text_field select_field ${error ? "text_field_invalid" : ""} ${className ?? ""}`}>
      <div className="text_field_box">
        <select {...rest} id={id} className="text_field_input" value={value} onChange={(event) => onChange(event.target.value)} aria-invalid={error ? true : undefined} aria-describedby={error ? error_id : undefined}>
          <option value="">{format_text(placeholder)}</option>
          {options.map((option) => (
            <option key={option.value} value={option.value} disabled={option.disabled}>{option.label}</option>
          ))}
        </select>
        <label className="text_field_label text_field_label_floated" htmlFor={id}>{format_text(label)}</label>
        <span className="text_field_action text_field_chevron" aria-hidden="true"><Icon name="chevron_down" size={18} /></span>
      </div>
      <p className="field_error" id={error_id} role={error ? "alert" : undefined}>{error ?? ""}</p>
    </div>
  );
}
