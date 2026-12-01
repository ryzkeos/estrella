import { Fragment, useId, useState, type FormEvent } from 'react';
import { error_message } from '../lib/api';
import type { FieldDef, FormValues } from '../lib/forms';
import { ChevronDownIcon } from './icons';
import { ImageField } from './image_field';
import { Modal } from './modal';
import { format_text } from '../lib/text_case';

interface FormModalProps {
  title: string;
  fields: FieldDef[];
  initial: FormValues;
  submit_label: string;
  on_submit: (values: FormValues) => Promise<void>;
  on_close: () => void;
  generate?: { field: string; run: () => Promise<string> };
}

interface FieldProps {
  field: FieldDef;
  value: string;
  error?: string;
  form_id: string;
  is_first: boolean;
  on_change: (value: string) => void;
  on_busy_change: (is_busy: boolean) => void;
}

function Field({ field, value, error, form_id, is_first, on_change, on_busy_change }: FieldProps) {
  if (field.type === 'image') {
    return <ImageField label={field.label} value={value} on_change={on_change} on_busy_change={on_busy_change} />;
  }
  const id = `${form_id}-${field.name}`;
  const error_id = `${id}-error`;
  const shared = {
    id,
    name: field.name,
    value,
    maxLength: field.max_length,
    'aria-required': field.required ? true : undefined,
    'aria-invalid': error ? true : undefined,
    'aria-describedby': error ? error_id : undefined,
    'data-autofocus': is_first ? '' : undefined,
  };

  let control;
  if (field.type === 'textarea') {
    control = (
      <textarea {...shared} rows={field.rows ?? 4} placeholder=" " onChange={(event) => on_change(event.target.value)} />
    );
  } else if (field.type === 'select') {
    control = (
      <select {...shared} onChange={(event) => on_change(event.target.value)}>
        {(field.options ?? []).map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
    );
  } else {
    control = (
      <input
        {...shared}
        type={field.type === 'url' ? 'url' : 'text'}
        inputMode={field.type === 'number' ? 'numeric' : undefined}
        autoComplete="off"
        placeholder=" "
        onChange={(event) => on_change(event.target.value)}
      />
    );
  }

  const class_names = ['field'];
  if (field.type === 'select') class_names.push('field_select');
  if (error) class_names.push('field_has_error');

  return (
    <div className={class_names.join(' ')}>
      {control}
      <label htmlFor={id}>
        {field.label}
        {field.required ? ' *' : ''}
      </label>
      {field.type === 'select' && <ChevronDownIcon className="field_chevron" />}
      {error && (
        <p id={error_id} className="field_error">
          {error}
        </p>
      )}
    </div>
  );
}

export function FormModal({ title, fields, initial, submit_label, on_submit, on_close, generate }: FormModalProps) {
  const form_id = useId();
  const [values, set_values] = useState<FormValues>(() => ({ ...initial }));
  const [field_errors, set_field_errors] = useState<Record<string, string>>({});
  const [form_error, set_form_error] = useState<string | null>(null);
  const [is_submitting, set_is_submitting] = useState(false);
  const [is_uploading, set_is_uploading] = useState(false);
  const [is_generating, set_is_generating] = useState(false);
  const [generate_error, set_generate_error] = useState<string | null>(null);

  const handle_generate = async () => {
    if (!generate || is_generating) return;
    set_is_generating(true);
    set_generate_error(null);
    try {
      const text = await generate.run();
      set_values((current) => ({ ...current, [generate.field]: text }));
    } catch (error) {
      set_generate_error(error_message(error));
    } finally {
      set_is_generating(false);
    }
  };

  const handle_submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (is_submitting) return;
    const errors: Record<string, string> = {};
    for (const field of fields) {
      if (field.required && !(values[field.name] ?? '').trim()) errors[field.name] = 'This field is required';
    }
    set_field_errors(errors);
    set_form_error(null);
    if (Object.keys(errors).length > 0) return;

    set_is_submitting(true);
    try {
      await on_submit(values);
      on_close();
    } catch (error) {
      set_form_error(error_message(error));
      set_is_submitting(false);
    }
  };

  return (
    <Modal title={title} on_close={on_close}>
      <form noValidate onSubmit={handle_submit} aria-busy={is_submitting}>
        {fields.map((field, index) => (
          <Fragment key={field.name}>
            <Field
              field={field}
              value={values[field.name] ?? ''}
              error={field_errors[field.name]}
              form_id={form_id}
              is_first={index === 0}
              on_change={(value) => set_values((current) => ({ ...current, [field.name]: value }))}
              on_busy_change={set_is_uploading}
            />
            {generate?.field === field.name && (
              <div className="field_tools">
                <button type="button" className="button" onClick={() => void handle_generate()} disabled={is_generating || is_submitting}>
                  {is_generating && <span className="spinner" aria-hidden="true" />}
                  {is_generating ? 'Writing…' : 'Write With AI'}
                </button>
                <span className="field_hint">{format_text('Review the text before saving. AI can make mistakes.')}</span>
                {generate_error && (
                  <p role="alert" className="form_error">
                    {generate_error}
                  </p>
                )}
              </div>
            )}
          </Fragment>
        ))}
        {form_error && (
          <p role="alert" className="form_error">
            <strong>Could not save.</strong> {form_error}
          </p>
        )}
        <div className="modal_footer">
          <button type="button" className="button" onClick={on_close}>
            Cancel
          </button>
          <button type="submit" className="button button_primary" disabled={is_submitting || is_uploading}>
            {is_submitting && <span className="spinner" aria-hidden="true" />}
            {is_submitting ? 'Saving…' : submit_label}
          </button>
        </div>
      </form>
    </Modal>
  );
}
