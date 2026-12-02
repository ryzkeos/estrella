"use client";
import { format_text } from "@/shared/utils/format_text";
import { Icon } from "./icon";

interface FilterSelectProps { label: string; value: string; onChange: (value: string) => void; options: { value: string; label: string }[] }

export function FilterSelect({ label, value, onChange, options }: FilterSelectProps) {
  return (
    <div className="filter_select">
      <span className="filter_select_icon" aria-hidden="true"><Icon name="filter" size={18} /></span>
      <select aria-label={format_text(label)} title={format_text(label)} value={value} onChange={(event) => onChange(event.target.value)}>
        {options.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}
      </select>
      <span className="filter_select_chevron" aria-hidden="true"><Icon name="chevron_down" size={16} /></span>
    </div>
  );
}
