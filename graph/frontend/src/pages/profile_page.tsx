import { useRef, useState, type FormEvent } from 'react';
import { Camera, Trash2 } from 'lucide-react';
import { use_auth } from '../context/auth_context';
import { use_toast } from '../context/toast_context';
import { ApiError, error_message, http } from '../lib/api';
import { format_date } from '../lib/format';
import { use_document_title } from '../lib/hooks';
import type { User } from '../lib/types';
import { SiteFooter, Avatar } from '../components/layout/app_shell';
import { Spinner } from '../components/ui/feedback';
import { TextField } from '../components/ui/field';

const MAX_BYTES = 5 * 1024 * 1024;

export function ProfilePage() {
  use_document_title('Profile');
  const { user, set_user } = use_auth();
  const toast = use_toast();
  const file_input = useRef<HTMLInputElement>(null);
  const [name, set_name] = useState(user?.name ?? '');
  const [phone, set_phone] = useState(user?.phone ?? '');
  const [errors, set_errors] = useState<Record<string, string>>({});
  const [saving, set_saving] = useState(false);
  const [avatar_busy, set_avatar_busy] = useState(false);
  const [current_password, set_current_password] = useState('');
  const [new_password, set_new_password] = useState('');
  const [password_errors, set_password_errors] = useState<Record<string, string>>({});
  const [password_busy, set_password_busy] = useState(false);

  if (!user) return null;

  const save = async (event: FormEvent) => {
    event.preventDefault();
    if (saving) return;
    if (name.trim().length < 2) return set_errors({ name: 'Name must be at least 2 characters' });
    set_errors({});
    set_saving(true);
    try {
      const result = await http.patch<{ user: User }>('/auth/me', { name: name.trim(), phone: phone.trim() || null });
      set_user(result.user);
      toast.success('Profile saved');
    } catch (failure) {
      if (failure instanceof ApiError && failure.details) set_errors(failure.details);
      else toast.error(error_message(failure));
    } finally {
      set_saving(false);
    }
  };

  const choose_avatar = async (file: File | undefined) => {
    if (!file) return;
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) return toast.error('Use a JPEG, PNG or WebP image');
    if (file.size > MAX_BYTES) return toast.error('The image must be 5 MB or smaller');
    set_avatar_busy(true);
    try {
      const result = await http.upload<{ user: User }>('/auth/me/avatar', 'avatar', file);
      set_user(result.user);
      toast.success('Photo updated');
    } catch (failure) {
      toast.error(error_message(failure));
    } finally {
      set_avatar_busy(false);
    }
  };

  const remove_avatar = async () => {
    set_avatar_busy(true);
    try {
      const result = await http.delete<{ user: User }>('/auth/me/avatar');
      set_user(result.user);
      toast.success('Photo removed');
    } catch (failure) {
      toast.error(error_message(failure));
    } finally {
      set_avatar_busy(false);
    }
  };

  const change_password = async (event: FormEvent) => {
    event.preventDefault();
    if (password_busy) return;
    const next: Record<string, string> = {};
    if (!current_password) next.currentPassword = 'Enter your current password';
    if (new_password.length < 8) next.newPassword = 'Use at least 8 characters';
    set_password_errors(next);
    if (Object.keys(next).length > 0) return;
    set_password_busy(true);
    try {
      await http.post('/auth/me/password', { currentPassword: current_password, newPassword: new_password });
      set_current_password('');
      set_new_password('');
      toast.success('Password changed');
    } catch (failure) {
      if (failure instanceof ApiError && failure.details) set_password_errors(failure.details as Record<string, string>);
      else toast.error(error_message(failure));
    } finally {
      set_password_busy(false);
    }
  };

  return (
    <>
      <div className="container page profile-page">
        <div className="page-header">
          <div>
            <h1 className="page-title">Profile</h1>
            <p className="page-subtitle">Your account details.</p>
          </div>
        </div>

        <section className="card profile-hero">
          <Avatar name={user.name} url={user.avatarUrl} large />
          <div className="profile-identity">
            <h2>{user.name}</h2>
            <p className="admin-muted">{user.email}</p>
            <span className={`badge ${user.role === 'admin' ? 'badge-route' : 'badge-info'}`}>{user.role === 'admin' ? 'Administrator' : 'Buyer'}</span>
          </div>
          <dl className="profile-facts">
            <div>
              <dt>Member since</dt>
              <dd>{format_date(user.createdAt)}</dd>
            </div>
          </dl>
          <div className="profile-hero-actions">
            <input ref={file_input} type="file" accept="image/jpeg,image/png,image/webp" className="visually-hidden" id="avatar_input" onChange={event => { void choose_avatar(event.target.files?.[0]); event.target.value = ''; }} />
            <button type="button" className="btn btn-outline btn-sm" onClick={() => file_input.current?.click()} disabled={avatar_busy}>
              {avatar_busy ? <Spinner label="Uploading" /> : <Camera size={16} aria-hidden="true" />}
              {user.avatarUrl ? 'Change photo' : 'Add photo'}
            </button>
            {user.avatarUrl && (
              <button type="button" className="btn btn-ghost btn-sm" onClick={remove_avatar} disabled={avatar_busy}>
                <Trash2 size={16} aria-hidden="true" />
                Remove
              </button>
            )}
          </div>
        </section>

        <div className="profile-columns">
          <form className="card card-pad profile-panel" onSubmit={save} noValidate>
            <div>
              <h2>Personal information</h2>
              <p className="admin-muted">How you appear in reviews.</p>
            </div>
            <div className="profile-fields">
              <TextField label="Full name" value={name} onChange={event => set_name(event.target.value)} error={errors.name} maxLength={80} autoComplete="name" />
              <TextField label="Email" value={user.email} readOnly hint="Email cannot be changed" />
              <TextField label="Phone (optional)" type="tel" value={phone} onChange={event => set_phone(event.target.value)} error={errors.phone} maxLength={30} autoComplete="tel" />
            </div>
            <div className="form-actions">
              <button type="submit" className="btn btn-primary" disabled={saving}>
                {saving && <Spinner label="Saving" />}
                Save changes
              </button>
            </div>
          </form>

          <form className="card card-pad profile-panel" onSubmit={change_password} noValidate>
            <div>
              <h2>Password</h2>
              <p className="admin-muted">Use a strong password you do not use elsewhere.</p>
            </div>
            <div className="profile-fields">
              <TextField label="Current password" type="password" value={current_password} onChange={event => set_current_password(event.target.value)} error={password_errors.currentPassword} autoComplete="current-password" maxLength={100} />
              <TextField label="New password" type="password" value={new_password} onChange={event => set_new_password(event.target.value)} error={password_errors.newPassword} hint="At least 8 characters with upper and lower case letters and a number" autoComplete="new-password" maxLength={100} />
            </div>
            <div className="form-actions">
              <button type="submit" className="btn btn-primary" disabled={password_busy}>
                {password_busy && <Spinner label="Changing password" />}
                Change password
              </button>
            </div>
          </form>
        </div>
      </div>
      <SiteFooter />
    </>
  );
}
