import { useEffect, useId, useRef, useState, type KeyboardEvent } from 'react';
import { Check, ChevronDown } from 'lucide-react';

export interface SelectOption {
  value: string;
  label: string;
}

interface SelectProps {
  label: string;
  value: string;
  options: SelectOption[];
  on_change: (value: string) => void;
  compact?: boolean;
  disabled?: boolean;
  error?: string;
  placeholder?: string;
  menu_up?: boolean;
  wrapper_class?: string;
}

export function Select({ label, value, options, on_change, compact, disabled, error, placeholder = 'Choose an Option', menu_up, wrapper_class = '' }: SelectProps) {
  const [open, set_open] = useState(false);
  const [active, set_active] = useState(0);
  const root = useRef<HTMLDivElement>(null);
  const list_id = useId();
  const selected = options.find(option => option.value === value);

  useEffect(() => {
    if (!open) return;
    const close = (event: MouseEvent) => {
      if (root.current && !root.current.contains(event.target as Node)) set_open(false);
    };
    document.addEventListener('mousedown', close);
    return () => document.removeEventListener('mousedown', close);
  }, [open]);

  const toggle = () => {
    if (disabled) return;
    set_active(Math.max(0, options.findIndex(option => option.value === value)));
    set_open(current => !current);
  };

  const choose = (index: number) => {
    const option = options[index];
    if (option) on_change(option.value);
    set_open(false);
  };

  const on_key = (event: KeyboardEvent) => {
    if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      event.preventDefault();
      if (!open) return toggle();
      set_active(index => (event.key === 'ArrowDown' ? Math.min(options.length - 1, index + 1) : Math.max(0, index - 1)));
    } else if (event.key === 'Enter' || event.key === ' ') {
      if (open) {
        event.preventDefault();
        choose(active);
      }
    } else if (event.key === 'Escape' && open) {
      event.stopPropagation();
      set_open(false);
    } else if (event.key === 'Home' && open) {
      event.preventDefault();
      set_active(0);
    } else if (event.key === 'End' && open) {
      event.preventDefault();
      set_active(options.length - 1);
    }
  };

  useEffect(() => {
    if (!open) return;
    root.current?.querySelector('[data-active="true"]')?.scrollIntoView({ block: 'nearest' });
  }, [active, open]);

  return (
    <div ref={root} className={`select ${open ? 'select-open' : ''} ${compact ? 'select-compact' : ''} ${error ? 'field-invalid' : ''} ${wrapper_class}`}>
      <span className="select-label">{label}</span>
      <button
        type="button"
        className="select-trigger"
        role="combobox"
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={list_id}
        aria-label={`${label}: ${selected?.label ?? placeholder}`}
        disabled={disabled}
        onClick={toggle}
        onKeyDown={on_key}
      >
        <span className={`select-value ${selected ? '' : 'select-value-empty'}`}>{selected?.label ?? placeholder}</span>
        <ChevronDown size={18} className="select-chevron" aria-hidden="true" />
      </button>
      {open && (
        <ul id={list_id} role="listbox" aria-label={label} className={`select-menu ${menu_up ? 'select-menu-up' : ''}`}>
          {options.map((option, index) => (
            <li
              key={option.value}
              role="option"
              aria-selected={option.value === value}
              data-active={index === active}
              className="select-option"
              onMouseEnter={() => set_active(index)}
              onMouseDown={event => event.preventDefault()}
              onClick={() => choose(index)}
            >
              <span>{option.label}</span>
              {option.value === value && <Check size={16} aria-hidden="true" />}
            </li>
          ))}
        </ul>
      )}
      {error && (
        <p className="field-message field-error" role="alert">
          {error}
        </p>
      )}
    </div>
  );
}
