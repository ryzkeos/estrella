import { useId } from "react";
import { format_text } from "@/shared/utils/format_text";
import { Icon } from "./icon";

interface SelectFieldProps {
  label: string;
  value: string;
  onChange: (value: string) => void;
  options: { value: string; label: string }[];
  error?: string;
  disabled?: boolean;
  placeholder?: string;
}

export function SelectField({ label, value, onChange, options, error, disabled, placeholder }: SelectFieldProps) {
  const id = useId();
  const error_id = `${id}_error`;
  return (
    <div className="field field_picker">
      <div className="field_box">
        <select
          id={id}
          value={value}
          disabled={disabled}
          onChange={(event) => onChange(event.target.value)}
          className="field_input field_input_icon field_select"
          aria-invalid={error ? true : undefined}
          aria-describedby={error_id}
        >
          {placeholder !== undefined ? <option value="">{format_text(placeholder)}</option> : null}
          {options.map((option) => (
            <option key={option.value} value={option.value}>{format_text(option.label)}</option>
          ))}
        </select>
        <label htmlFor={id} className="field_label">{format_text(label)}</label>
        <span className="field_action field_action_static" aria-hidden="true"><Icon name="chevron_down" size={18} /></span>
      </div>
      <p id={error_id} className="field_error" role={error ? "alert" : undefined}>{error ? format_text(error) : ""}</p>
    </div>
  );
}
