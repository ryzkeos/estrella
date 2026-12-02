import { useId } from "react";
import { format_text } from "@/shared/utils/format_text";

interface CheckboxFieldProps {
  label: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
  error?: string;
}

export function CheckboxField({ label, checked, onChange, error }: CheckboxFieldProps) {
  const id = useId();
  const error_id = `${id}_error`;
  return (
    <div className="checkbox_field">
      <label className="checkbox_row" htmlFor={id}>
        <input id={id} type="checkbox" checked={checked} onChange={(event) => onChange(event.target.checked)} aria-describedby={error_id} />
        <span>{format_text(label)}</span>
      </label>
      <p id={error_id} className="field_error" role={error ? "alert" : undefined}>{error ? format_text(error) : ""}</p>
    </div>
  );
}
