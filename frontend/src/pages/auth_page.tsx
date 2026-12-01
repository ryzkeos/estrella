import { useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { AuthField } from '../components/auth_field';
import { Modal } from '../components/modal';
import { EmptyState } from '../components/empty_state';
import { use_auth } from '../context/auth_context';
import { use_ui } from '../context/ui_context';
import { use_document_title } from '../hooks/use_document_title';
import { error_message } from '../lib/api';
import { format_text } from '../lib/text_case';

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const MIN_PASSWORD_LENGTH = 8;
const MAX_PASSWORD_LENGTH = 128;

interface FieldErrors {
  name?: string;
  email?: string;
  password?: string;
  confirm?: string;
}

export function AuthPage({ mode }: { mode: 'login' | 'signup' }) {
  const is_signup = mode === 'signup';
  const { user, is_ready, login, register } = use_auth();
  const { notify } = use_ui();
  const navigate = useNavigate();
  const [name, set_name] = useState('');
  const [email, set_email] = useState('');
  const [password, set_password] = useState('');
  const [confirm, set_confirm] = useState('');
  const [errors, set_errors] = useState<FieldErrors>({});
  const [is_help_open, set_is_help_open] = useState(false);
  const [is_submitting, set_is_submitting] = useState(false);
  use_document_title(is_signup ? 'Sign Up' : 'Log In');

  const change = (field: keyof FieldErrors, set_value: (value: string) => void) => (value: string) => {
    set_value(value);
    set_errors((current) => (current[field] ? { ...current, [field]: undefined } : current));
  };

  const validate = (): FieldErrors => {
    const found: FieldErrors = {};
    if (is_signup && !name.trim()) found.name = 'Enter your name.';
    else if (is_signup && name.trim().length > 50) found.name = 'Use at most 50 characters.';
    if (!email.trim()) found.email = 'Enter your email address.';
    else if (!EMAIL_PATTERN.test(email.trim())) found.email = 'Enter a valid email address.';
    if (!password) found.password = 'Enter your password.';
    else if (is_signup && password.length < MIN_PASSWORD_LENGTH) {
      found.password = `Use at least ${MIN_PASSWORD_LENGTH} characters.`;
    }
    if (is_signup && password && confirm !== password) found.confirm = 'The passwords do not match.';
    return found;
  };

  const handle_submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (is_submitting) return;
    const found = validate();
    set_errors(found);
    if (Object.keys(found).length > 0) return;

    set_is_submitting(true);
    try {
      if (is_signup) await register(name.trim(), email.trim(), password);
      else await login(email.trim(), password);
      notify(is_signup ? 'Account Created' : 'Logged In', 'success');
      navigate('/browse');
    } catch (failure) {
      const message = error_message(failure);
      const target: keyof FieldErrors = is_signup && /name/i.test(message) ? 'name' : is_signup && /email/i.test(message) ? 'email' : 'password';
      set_errors({ [target]: message });
      set_is_submitting(false);
    }
  };

  if (is_ready && user) {
    return (
      <EmptyState
        title="You Are Logged In"
        message={`You are signed in as ${user.name || user.email}.`}
        action={
          <Link to="/browse" className="button button_primary">
            Go to Genres
          </Link>
        }
      />
    );
  }

  return (
    <form className="auth_card" noValidate onSubmit={handle_submit} aria-busy={is_submitting}>
      <h1 className="auth_title">{is_signup ? 'Create Account' : 'Welcome Back'}</h1>
      <p className="page_subtitle">
        {format_text(
          is_signup
            ? 'Sign up with your email and a password. Browsing never needs an account.'
            : 'Log in with your email and password.',
        )}
      </p>
      {is_signup && (
        <AuthField
          label="Name"
          type="text"
          value={name}
          error={errors.name}
          autocomplete="name"
          autofocus
          on_change={change('name', set_name)}
        />
      )}
      <AuthField
        label="Email"
        type="email"
        value={email}
        error={errors.email}
        autocomplete="email"
        autofocus={!is_signup}
        on_change={change('email', set_email)}
      />
      <AuthField
        label="Password"
        type="password"
        value={password}
        error={errors.password}
        autocomplete={is_signup ? 'new-password' : 'current-password'}
        on_help={is_signup ? () => set_is_help_open(true) : undefined}
        on_change={change('password', set_password)}
      />
      {is_signup && (
        <AuthField
          label="Confirm Password"
          type="password"
          value={confirm}
          error={errors.confirm}
          autocomplete="new-password"
          on_help={() => set_is_help_open(true)}
          on_change={change('confirm', set_confirm)}
        />
      )}
      <button type="submit" className="button button_primary button_block" disabled={is_submitting}>
        {is_submitting && <span className="spinner" aria-hidden="true" />}
        {is_submitting ? (is_signup ? 'Creating Account…' : 'Logging In…') : is_signup ? 'Create Account' : 'Log In'}
      </button>
      <p className="auth_switch">
        {is_signup ? 'Already have an account?' : 'New here?'}{' '}
        <Link to={is_signup ? '/login' : '/signup'}>{is_signup ? 'Log In' : 'Sign Up'}</Link>
      </p>
      {is_help_open && (
        <Modal title="Password Rules" on_close={() => set_is_help_open(false)}>
          <ul className="rule_list">
            {[
              `Use ${MIN_PASSWORD_LENGTH} to ${MAX_PASSWORD_LENGTH} characters.`,
              'Letters, numbers and symbols are all allowed.',
              'Type the same password in both fields.',
              'A longer phrase is easier to remember and harder to guess.',
            ].map((rule) => (
              <li key={rule}>{format_text(rule)}</li>
            ))}
          </ul>
          <div className="modal_footer">
            <button type="button" className="button button_primary" onClick={() => set_is_help_open(false)} data-autofocus>
              Got It
            </button>
          </div>
        </Modal>
      )}
    </form>
  );
}
