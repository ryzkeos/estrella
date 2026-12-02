import { format_text } from "@/shared/utils/format_text";

interface CheckboxFieldProps { label: string; checked: boolean; onChange: (checked: boolean) => void; disabled?: boolean }

export function CheckboxField({ label, checked, onChange, disabled }: CheckboxFieldProps) {
  return (
    <label className="checkbox_field">
      <input type="checkbox" checked={checked} disabled={disabled} onChange={(event) => onChange(event.target.checked)} />
      <span>{format_text(label)}</span>
    </label>
  );
}
