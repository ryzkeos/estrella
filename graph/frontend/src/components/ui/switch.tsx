interface SwitchProps {
  label: string;
  checked: boolean;
  on_change: (checked: boolean) => void;
  disabled?: boolean;
}

export function Switch({ label, checked, on_change, disabled }: SwitchProps) {
  return (
    <label className="switch">
      <input type="checkbox" className="visually-hidden" checked={checked} disabled={disabled} onChange={event => on_change(event.target.checked)} />
      <span className="switch-track" aria-hidden="true" />
      <span>{label}</span>
    </label>
  );
}
