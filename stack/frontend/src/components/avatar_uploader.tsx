import { useEffect, useId, useRef, useState, type DragEvent } from 'react';
import { use_auth } from '../context/auth_context';
import { use_ui } from '../context/ui_context';
import { error_message } from '../lib/api';
import { Avatar } from './avatar';
import { CameraIcon, TrashIcon } from './icons';

const MAX_BYTES = 2 * 1024 * 1024;
const ACCEPTED = ['image/png', 'image/jpeg', 'image/webp'];

interface AvatarUploaderProps {
  name: string;
  url: string;
}

export function AvatarUploader({ name, url }: AvatarUploaderProps) {
  const { upload_avatar, remove_avatar } = use_auth();
  const { notify, confirm } = use_ui();
  const input_ref = useRef<HTMLInputElement>(null);
  const id = useId();
  const [preview, set_preview] = useState<string | null>(null);
  const [is_busy, set_is_busy] = useState(false);
  const [is_dragging, set_is_dragging] = useState(false);
  const [error, set_error] = useState<string | null>(null);

  useEffect(() => {
    return () => {
      if (preview) URL.revokeObjectURL(preview);
    };
  }, [preview]);

  const handle_file = async (file: File | undefined) => {
    if (!file || is_busy) return;
    if (!ACCEPTED.includes(file.type)) {
      set_error('Use a png, jpg or webp image.');
      return;
    }
    if (file.size > MAX_BYTES) {
      set_error('The image must be 2 MB or smaller.');
      return;
    }
    set_error(null);
    set_is_busy(true);
    set_preview(URL.createObjectURL(file));
    try {
      await upload_avatar(file);
      notify('Profile Picture Updated', 'success');
    } catch (failure) {
      set_error(error_message(failure));
    } finally {
      set_preview(null);
      set_is_busy(false);
      if (input_ref.current) input_ref.current.value = '';
    }
  };

  const handle_remove = async () => {
    if (is_busy) return;
    const accepted = await confirm({
      title: 'Remove Profile Picture',
      message: 'Your picture will be deleted and your initials will show instead. Continue?',
      confirm_label: 'Remove',
    });
    if (!accepted) return;
    set_error(null);
    set_is_busy(true);
    try {
      await remove_avatar();
      notify('Profile Picture Removed', 'success');
    } catch (failure) {
      set_error(error_message(failure));
    } finally {
      set_is_busy(false);
    }
  };

  const handle_drop = (event: DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    set_is_dragging(false);
    void handle_file(event.dataTransfer.files[0]);
  };

  return (
    <div className="avatar_uploader">
      <div
        className={is_dragging ? 'avatar_drop avatar_drop_active' : 'avatar_drop'}
        onDragOver={(event) => {
          event.preventDefault();
          set_is_dragging(true);
        }}
        onDragLeave={() => set_is_dragging(false)}
        onDrop={handle_drop}
      >
        {preview ? (
          <span className="avatar avatar_xl" aria-hidden="true">
            <img src={preview} alt="" />
          </span>
        ) : (
          <Avatar name={name} url={url} size="xl" />
        )}
        {is_busy && (
          <span className="avatar_busy" role="status" aria-label="Uploading">
            <span className="spinner" aria-hidden="true" />
          </span>
        )}
        <button
          type="button"
          className="avatar_camera"
          aria-label={url ? 'Change profile picture' : 'Upload profile picture'}
          title={url ? 'Change picture' : 'Upload picture'}
          disabled={is_busy}
          onClick={() => input_ref.current?.click()}
        >
          <CameraIcon />
        </button>
        <input
          ref={input_ref}
          id={id}
          type="file"
          accept={ACCEPTED.join(',')}
          className="visually_hidden"
          tabIndex={-1}
          aria-hidden="true"
          disabled={is_busy}
          onChange={(event) => void handle_file(event.target.files?.[0])}
        />
      </div>
      <div className="avatar_actions">
        <button type="button" className="button button_primary" disabled={is_busy} onClick={() => input_ref.current?.click()}>
          {url ? 'Change Photo' : 'Upload Photo'}
        </button>
        {url && (
          <button type="button" className="button" disabled={is_busy} onClick={() => void handle_remove()}>
            <TrashIcon />
            Remove
          </button>
        )}
      </div>
      <p className="field_hint">Drop an image here or use the camera. PNG, JPG or WebP, up to 2 MB.</p>
      {error && (
        <p role="alert" className="field_error">
          {error}
        </p>
      )}
    </div>
  );
}
