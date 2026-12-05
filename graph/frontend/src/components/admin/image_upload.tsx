import { useEffect, useRef, useState } from 'react';
import { ImagePlus, Trash2, UploadCloud } from 'lucide-react';

const MAX_BYTES = 5 * 1024 * 1024;
const TYPES = ['image/jpeg', 'image/png', 'image/webp'];

interface ImageUploadProps {
  current_url: string | null;
  file: File | null;
  removed: boolean;
  on_file: (file: File | null) => void;
  on_remove: () => void;
  error?: string;
}

export function ImageUpload({ current_url, file, removed, on_file, on_remove, error }: ImageUploadProps) {
  const input = useRef<HTMLInputElement>(null);
  const [preview, set_preview] = useState<string | null>(null);
  const [problem, set_problem] = useState<string | null>(null);

  useEffect(() => {
    if (!file) return set_preview(null);
    const url = URL.createObjectURL(file);
    set_preview(url);
    return () => URL.revokeObjectURL(url);
  }, [file]);

  const choose = (selected: File | undefined) => {
    if (!selected) return;
    if (!TYPES.includes(selected.type)) return set_problem('Use a JPEG, PNG or WebP image');
    if (selected.size > MAX_BYTES) return set_problem('The image must be 5 MB or smaller');
    set_problem(null);
    on_file(selected);
  };

  const shown = preview ?? (removed ? null : current_url);
  const message = problem ?? error;

  return (
    <div className="image-upload">
      <div className="image-upload-preview">{shown ? <img src={shown} alt="Store cover preview" /> : <ImagePlus size={40} strokeWidth={1.5} aria-hidden="true" />}</div>
      <div className="image-upload-actions">
        <input ref={input} id="store_image" type="file" accept={TYPES.join(',')} className="visually-hidden" onChange={event => { choose(event.target.files?.[0]); event.target.value = ''; }} />
        <button type="button" className="btn btn-outline btn-sm" onClick={() => input.current?.click()}>
          <UploadCloud size={16} aria-hidden="true" />
          {shown ? 'Replace Image' : 'Upload Image'}
        </button>
        {(shown || file) && (
          <button
            type="button"
            className="btn btn-ghost btn-sm"
            onClick={() => {
              set_problem(null);
              if (file) on_file(null);
              else on_remove();
            }}
          >
            <Trash2 size={16} aria-hidden="true" />
            {file ? 'Discard New Image' : 'Remove Image'}
          </button>
        )}
        <p className={`field-message ${message ? 'field-error' : ''}`} role={message ? 'alert' : undefined}>
          {message ?? 'JPEG, PNG or WebP, up to 5 MB.'}
        </p>
      </div>
    </div>
  );
}
