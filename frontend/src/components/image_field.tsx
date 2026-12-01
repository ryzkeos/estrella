import { useEffect, useId, useRef, useState } from 'react';
import { format_text } from '../lib/text_case';
import { api, error_message } from '../lib/api';

const ALLOWED_TYPES = ['image/png', 'image/jpeg', 'image/webp'];
const MAX_BYTES = 2 * 1024 * 1024;

interface PickedFile {
  url: string;
  name: string;
  size: number;
}

function format_size(bytes: number | null): string {
  if (bytes === null) return '—';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

function describe_url(value: string): { name: string; path: string } {
  try {
    const url = new URL(value, window.location.origin);
    const is_local = url.origin === window.location.origin;
    const name = decodeURIComponent(url.pathname.split('/').filter(Boolean).pop() ?? '') || '—';
    return { name, path: is_local ? url.pathname : `${url.host}${url.pathname}` };
  } catch {
    return { name: '—', path: value };
  }
}

interface ImageFieldProps {
  label: string;
  value: string;
  on_change: (value: string) => void;
  on_busy_change: (is_busy: boolean) => void;
}

export function ImageField({ label, value, on_change, on_busy_change }: ImageFieldProps) {
  const id = useId();
  const input_ref = useRef<HTMLInputElement>(null);
  const [is_uploading, set_is_uploading] = useState(false);
  const [error, set_error] = useState<string | null>(null);
  const [has_preview_error, set_has_preview_error] = useState(false);
  const [picked, set_picked] = useState<PickedFile | null>(null);
  const [remote_size, set_remote_size] = useState<{ url: string; size: number | null } | null>(null);

  useEffect(() => {
    set_has_preview_error(false);
  }, [value]);

  useEffect(() => {
    if (!value || picked?.url === value || !value.startsWith('/uploads/')) return;
    let is_current = true;
    fetch(value, { method: 'HEAD' })
      .then((response) => {
        const length = Number(response.headers.get('content-length'));
        if (is_current) set_remote_size({ url: value, size: response.ok && length > 0 ? length : null });
      })
      .catch(() => {
        if (is_current) set_remote_size({ url: value, size: null });
      });
    return () => {
      is_current = false;
    };
  }, [value, picked]);

  const handle_file = async (file: File | undefined) => {
    if (!file) return;
    set_error(null);
    if (!ALLOWED_TYPES.includes(file.type)) {
      set_error('Choose a png, jpg or webp image.');
      return;
    }
    if (file.size > MAX_BYTES) {
      set_error('The image must be 2 MB or smaller.');
      return;
    }
    set_is_uploading(true);
    on_busy_change(true);
    try {
      const result = await api.upload_image(file);
      set_has_preview_error(false);
      set_picked({ url: result.url, name: file.name, size: file.size });
      on_change(result.url);
    } catch (failure) {
      set_error(error_message(failure));
    } finally {
      set_is_uploading(false);
      on_busy_change(false);
      if (input_ref.current) input_ref.current.value = '';
    }
  };

  const info = value ? describe_url(value) : null;
  const is_picked = Boolean(value) && picked?.url === value;
  const size = is_picked ? picked!.size : remote_size?.url === value ? remote_size.size : null;
  const rows = info
    ? [
        { label: 'File Name', value: is_picked ? picked!.name : info.name },
        { label: 'File Size', value: format_size(size) },
        { label: 'File Path', value: info.path },
      ]
    : [];

  return (
    <div className="image_field">
      <span className="image_field_label" id={`${id}-label`}>
        {label}
      </span>
      <div className="image_field_card">
        <div className="image_field_row">
          <div className="image_field_preview">
            {value && !has_preview_error ? (
              <img src={value} alt="" referrerPolicy="no-referrer" onError={() => set_has_preview_error(true)} />
            ) : (
              <span className="card_placeholder" aria-hidden="true">
                ?
              </span>
            )}
          </div>
          {info ? (
            <dl className="image_field_details">
              {rows.map((row) => (
                <div key={row.label} className="image_field_detail">
                  <dt>{row.label}</dt>
                  <dd title={row.value}>{row.value}</dd>
                </div>
              ))}
            </dl>
          ) : (
            <div className="image_field_empty">
              <strong>{format_text('No image selected')}</strong>
              <span>{format_text('png, jpg or webp, up to 2 MB')}</span>
            </div>
          )}
        </div>
        <div className="image_field_actions">
          <input
            ref={input_ref}
            id={id}
            type="file"
            accept="image/png,image/jpeg,image/webp"
            className="visually_hidden"
            tabIndex={-1}
            aria-hidden="true"
            disabled={is_uploading}
            onChange={(event) => void handle_file(event.target.files?.[0])}
          />
          <button
            type="button"
            className="button"
            disabled={is_uploading}
            aria-describedby={error ? `${id}-error` : undefined}
            onClick={() => input_ref.current?.click()}
          >
            {is_uploading && <span className="spinner" aria-hidden="true" />}
            {is_uploading ? 'Uploading…' : value ? 'Replace Image' : 'Choose Image'}
          </button>
          {value && !is_uploading && (
            <button type="button" className="button" onClick={() => on_change('')}>
              Remove
            </button>
          )}
        </div>
      </div>
      {error && (
        <p id={`${id}-error`} className="field_error" role="alert">
          {error}
        </p>
      )}
    </div>
  );
}
