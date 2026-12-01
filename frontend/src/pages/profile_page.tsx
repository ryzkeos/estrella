import { useEffect, useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { AvatarUploader } from '../components/avatar_uploader';
import { AuthField } from '../components/auth_field';
import { BackButton } from '../components/back_button';
import { EmptyState } from '../components/empty_state';
import { PageHead } from '../components/page_head';
import { CardGridSkeleton } from '../components/skeleton';
import { use_auth } from '../context/auth_context';
import { use_ui } from '../context/ui_context';
import { use_document_title } from '../hooks/use_document_title';
import { error_message } from '../lib/api';

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const MIN_PASSWORD_LENGTH = 8;

interface FieldErrors {
  name?: string;
  email?: string;
  new_password?: string;
  current_password?: string;
}

export function ProfilePage() {
  const { user, is_ready, update_profile } = use_auth();
  const { notify } = use_ui();
  const [name, set_name] = useState('');
  const [email, set_email] = useState('');
  const [new_password, set_new_password] = useState('');
  const [current_password, set_current_password] = useState('');
  const [errors, set_errors] = useState<FieldErrors>({});
  const [is_saving, set_is_saving] = useState(false);
  use_document_title('Profile');

  useEffect(() => {
    if (!user) return;
    set_name(user.name);
    set_email(user.email);
  }, [user]);

  if (!is_ready) return <CardGridSkeleton count={2} />;

  if (!user) {
    return (
      <EmptyState
        title="Log In To See Your Profile"
        message="Your profile is only available when you are logged in."
        action={
          <Link to="/login" className="button button_primary">
            Log In
          </Link>
        }
      />
    );
  }

  const change = (field: keyof FieldErrors, set_value: (value: string) => void) => (value: string) => {
    set_value(value);
    set_errors((current) => (current[field] ? { ...current, [field]: undefined } : current));
  };

  const needs_password = email.trim().toLowerCase() !== user.email || new_password.length > 0;

  const handle_submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (is_saving) return;
    const found: FieldErrors = {};
    if (!name.trim()) found.name = 'Enter your name.';
    if (!email.trim()) found.email = 'Enter your email address.';
    else if (!EMAIL_PATTERN.test(email.trim())) found.email = 'Enter a valid email address.';
    if (new_password && new_password.length < MIN_PASSWORD_LENGTH) {
      found.new_password = `Use at least ${MIN_PASSWORD_LENGTH} characters.`;
    }
    if (needs_password && !current_password) found.current_password = 'Enter your current password to confirm.';
    set_errors(found);
    if (Object.keys(found).length > 0) return;

    set_is_saving(true);
    try {
      await update_profile({
        name: name.trim(),
        email: email.trim(),
        ...(needs_password ? { current_password } : {}),
        ...(new_password ? { new_password } : {}),
      });
      set_new_password('');
      set_current_password('');
      notify('Profile Updated', 'success');
    } catch (failure) {
      const message = error_message(failure);
      const target: keyof FieldErrors = /current password/i.test(message)
        ? 'current_password'
        : /email/i.test(message)
          ? 'email'
          : /name/i.test(message)
            ? 'name'
            : 'new_password';
      set_errors({ [target]: message });
    } finally {
      set_is_saving(false);
    }
  };

  return (
    <>
      <PageHead title="Profile" subtitle="Change your name, email or password." actions={<BackButton />} />
      <div className="profile_layout">
        <aside className="profile_hero">
          <AvatarUploader name={user.name || user.email} url={user.avatar_url} />
          <div className="profile_identity">
            <h2 className="profile_name" title={user.name}>
              {user.name}
            </h2>
            <p className="profile_email" title={user.email}>
              {user.email}
            </p>
            <span className="badge">{user.role === 'admin' ? 'Admin' : 'User'}</span>
          </div>
        </aside>
        <form className="profile_form" noValidate onSubmit={handle_submit} aria-busy={is_saving}>
          <h2 className="section_title">Account Details</h2>
          <AuthField label="Name" type="text" value={name} error={errors.name} autocomplete="name" on_change={change('name', set_name)} />
          <AuthField label="Email" type="email" value={email} error={errors.email} autocomplete="email" on_change={change('email', set_email)} />
          <AuthField
            label="New Password (Optional)"
            type="password"
            value={new_password}
            error={errors.new_password}
            autocomplete="new-password"
            on_change={change('new_password', set_new_password)}
          />
          {needs_password && (
            <AuthField
              label="Current Password"
              type="password"
              value={current_password}
              error={errors.current_password}
              autocomplete="current-password"
              on_change={change('current_password', set_current_password)}
            />
          )}
          <button type="submit" className="button button_primary button_block" disabled={is_saving}>
            {is_saving && <span className="spinner" aria-hidden="true" />}
            {is_saving ? 'Saving…' : 'Save Changes'}
          </button>
        </form>
      </div>
    </>
  );
}
