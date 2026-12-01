import { Search } from 'lucide-react';
import { TextField } from '../ui/field';

interface SearchFieldProps {
  label: string;
  value: string;
  on_change: (value: string) => void;
}

export function SearchField({ label, value, on_change }: SearchFieldProps) {
  return (
    <TextField
      label={label}
      type="search"
      value={value}
      onChange={event => on_change(event.target.value)}
      wrapper_class="admin-search"
      adornment={<Search size={18} aria-hidden="true" style={{ margin: '0.7rem 0.6rem', color: 'var(--color-text-soft)' }} />}
    />
  );
}
