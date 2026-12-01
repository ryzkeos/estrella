import { useId, useState } from 'react';
import { EyeIcon, EyeOffIcon, HelpIcon } from './icons';
import { format_text } from '../lib/text_case';

interface AuthFieldProps {
  label: string;
  type: 'text' | 'email' | 'password';
  value: string;
  error?: string;
  hint?: string;
  autocomplete: string;
  autofocus?: boolean;
  on_help?: () => void;
  on_change: (value: string) => void;
}

export function AuthField({ label, type, value, error, hint, autocomplete, autofocus, on_help, on_change }: AuthFieldProps) {
  const id = useId();
  const [is_visible, set_is_visible] = useState(false);
  const is_password = type === 'password';
  const described_by = [error ? `${id}-error` : null, hint ? `${id}-hint` : null].filter(Boolean).join(' ');
  const input_class = is_password ? (on_help ? 'field_input_toggle field_input_help' : 'field_input_toggle') : undefined;

  const class_names = ['field'];
  if (error) class_names.push('field_has_error');

  return (
    <div className={class_names.join(' ')}>
      <input
        id={id}
        name={type}
        type={is_password && is_visible ? 'text' : type}
        value={value}
        placeholder=" "
        autoComplete={autocomplete}
        autoCapitalize={type === 'text' ? 'words' : 'none'}
        spellCheck={false}
        maxLength={is_password ? 128 : type === 'text' ? 50 : 254}
        aria-invalid={error ? true : undefined}
        aria-describedby={described_by || undefined}
        className={input_class}
        data-autofocus={autofocus ? '' : undefined}
        onChange={(event) => on_change(event.target.value)}
      />
      <label htmlFor={id}>{label}</label>
      {is_password && on_help && (
        <button
          type="button"
          className="icon_button icon_button_plain field_help"
          onClick={on_help}
          aria-label="Show password rules"
          aria-haspopup="dialog"
        >
          <HelpIcon />
        </button>
      )}
      {is_password && (
        <button
          type="button"
          className="icon_button icon_button_plain field_toggle"
          onClick={() => set_is_visible((current) => !current)}
          aria-label={is_visible ? 'Hide password' : 'Show password'}
          aria-pressed={is_visible}
        >
          {is_visible ? <EyeOffIcon /> : <EyeIcon />}
        </button>
      )}
      {error && (
        <p id={`${id}-error`} className="field_error" role="alert">
          {format_text(error)}
        </p>
      )}
      {hint && !error && (
        <p id={`${id}-hint`} className="field_hint">
          {format_text(hint)}
        </p>
      )}
    </div>
  );
}
