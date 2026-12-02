import { useId, type ReactNode } from 'react';
import { IconButton } from './button';
import { Icon } from './icons';

interface BaseProps {
  name: string;
  label: string;
  value: string;
  onChange: (value: string) => void;
  error?: string;
  hint?: string;
  disabled?: boolean;
}

function Message({ id, error, hint }: { id: string; error?: string; hint?: string }) {
  if (error) {
    return (
      <p id={id} className="field_error" role="alert">
        <Icon name="alert" size={14} />
        <span>{error}</span>
      </p>
    );
  }
  return hint ? (
    <p id={id} className="field_hint">
      {hint}
    </p>
  ) : null;
}

interface TextFieldProps extends BaseProps {
  type?: 'text' | 'email' | 'password';
  input_mode?: 'text' | 'numeric' | 'email';
  autocomplete?: string;
  max_length?: number;
  trailing?: ReactNode;
}

export function TextField({ name, label, value, onChange, error, hint, disabled, type = 'text', input_mode, autocomplete, max_length, trailing }: TextFieldProps) {
  const id = useId();
  const message_id = `${id}_message`;
  return (
    <div className="field_group">
      <div className={`field${error ? ' has_error' : ''}${trailing ? ' has_trailing' : ''}`}>
        <input
          id={id}
          name={name}
          type={type}
          value={value}
          onChange={(event) => onChange(event.target.value)}
          placeholder=" "
          inputMode={input_mode}
          autoComplete={autocomplete}
          maxLength={max_length}
          disabled={disabled}
          aria-invalid={error ? true : undefined}
          aria-describedby={error || hint ? message_id : undefined}
          spellCheck={type === 'text' ? undefined : false}
        />
        <label htmlFor={id}>{label}</label>
        {trailing ? <div className="field_trailing">{trailing}</div> : null}
      </div>
      <Message id={message_id} error={error} hint={hint} />
    </div>
  );
}

export function PasswordField({ show, onToggle, ...props }: Omit<TextFieldProps, 'type' | 'trailing'> & { show: boolean; onToggle: () => void }) {
  return (
    <TextField
      {...props}
      type={show ? 'text' : 'password'}
      trailing={<IconButton icon={show ? 'eye_off' : 'eye'} label={show ? 'Hide Password' : 'Show Password'} onClick={onToggle} aria-pressed={show} />}
    />
  );
}

export function TextAreaField({ name, label, value, onChange, error, hint, disabled, max_length, rows = 4 }: BaseProps & { max_length?: number; rows?: number }) {
  const id = useId();
  const message_id = `${id}_message`;
  return (
    <div className="field_group">
      <div className={`field field_area${error ? ' has_error' : ''}`}>
        <textarea
          id={id}
          name={name}
          value={value}
          rows={rows}
          onChange={(event) => onChange(event.target.value)}
          placeholder=" "
          maxLength={max_length}
          disabled={disabled}
          aria-invalid={error ? true : undefined}
          aria-describedby={error || hint ? message_id : undefined}
        />
        <label htmlFor={id}>{label}</label>
      </div>
      <Message id={message_id} error={error} hint={hint} />
    </div>
  );
}

interface SelectFieldProps<T extends string> {
  name: string;
  label: string;
  value: T;
  options: { value: T; label: string; disabled?: boolean }[];
  onChange: (value: T) => void;
  error?: string;
  hint?: string;
  disabled?: boolean;
}

export function SelectField<T extends string>({ name, label, value, options, onChange, error, hint, disabled }: SelectFieldProps<T>) {
  const id = useId();
  const message_id = `${id}_message`;
  return (
    <div className="field_group">
      <div className={`field field_select${error ? ' has_error' : ''}`}>
        <select
          id={id}
          name={name}
          value={value}
          onChange={(event) => onChange(event.target.value as T)}
          disabled={disabled}
          aria-invalid={error ? true : undefined}
          aria-describedby={error || hint ? message_id : undefined}
        >
          {options.map((option) => (
            <option key={option.value} value={option.value} disabled={option.disabled}>
              {option.label}
            </option>
          ))}
        </select>
        <label htmlFor={id}>{label}</label>
        <span className="field_chevron" aria-hidden="true">
          <Icon name="chevron_down" size={18} />
        </span>
      </div>
      <Message id={message_id} error={error} hint={hint} />
    </div>
  );
}
