import { forwardRef, useId, type InputHTMLAttributes, type ReactNode, type TextareaHTMLAttributes } from 'react';

interface BaseProps {
  label: string;
  error?: string;
  hint?: string;
  adornment?: ReactNode;
  wrapper_class?: string;
}

type TextFieldProps = BaseProps & Omit<InputHTMLAttributes<HTMLInputElement>, 'placeholder'>;

export const TextField = forwardRef<HTMLInputElement, TextFieldProps>(function TextField({ label, error, hint, adornment, wrapper_class = '', className = '', id, ...rest }, ref) {
  const generated = useId();
  const field_id = id ?? generated;
  const message_id = `${field_id}_message`;
  const classes = ['field', adornment ? 'field-with-icon' : '', error ? 'field-invalid' : '', wrapper_class].filter(Boolean).join(' ');
  const raise = rest.type === 'number' || rest.type === 'date' || rest.type === 'time';
  return (
    <div className={classes}>
      <input
        ref={ref}
        id={field_id}
        className={`field-control ${className}`}
        placeholder=" "
        aria-invalid={Boolean(error)}
        aria-describedby={error || hint ? message_id : undefined}
        {...rest}
      />
      <label htmlFor={field_id} className={`field-label${raise ? ' field-label-raised' : ''}`}>
        {label}
      </label>
      {adornment && <div className="field-adornment">{adornment}</div>}
      {(error || hint) && (
        <p id={message_id} className={`field-message${error ? ' field-error' : ''}`} role={error ? 'alert' : undefined}>
          {error || hint}
        </p>
      )}
    </div>
  );
});

type TextAreaProps = BaseProps & Omit<TextareaHTMLAttributes<HTMLTextAreaElement>, 'placeholder'>;

export const TextArea = forwardRef<HTMLTextAreaElement, TextAreaProps>(function TextArea({ label, error, hint, wrapper_class = '', className = '', id, ...rest }, ref) {
  const generated = useId();
  const field_id = id ?? generated;
  const message_id = `${field_id}_message`;
  return (
    <div className={`field field-textarea ${error ? 'field-invalid' : ''} ${wrapper_class}`}>
      <textarea
        ref={ref}
        id={field_id}
        className={`field-control ${className}`}
        placeholder=" "
        aria-invalid={Boolean(error)}
        aria-describedby={error || hint ? message_id : undefined}
        {...rest}
      />
      <label htmlFor={field_id} className="field-label">
        {label}
      </label>
      {(error || hint) && (
        <p id={message_id} className={`field-message${error ? ' field-error' : ''}`} role={error ? 'alert' : undefined}>
          {error || hint}
        </p>
      )}
    </div>
  );
});
