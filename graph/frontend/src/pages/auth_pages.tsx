import { useState, type FormEvent } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { Eye, EyeOff } from 'lucide-react';
import { use_auth } from '../context/auth_context';
import { ApiError, error_message } from '../lib/api';
import { use_document_title } from '../lib/hooks';
import { GraphArt } from '../components/layout/graph_art';
import { Banner, Spinner } from '../components/ui/feedback';
import { TextField } from '../components/ui/field';

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function PasswordField({ label, value, on_change, error, hint, autocomplete }: { label: string; value: string; on_change: (value: string) => void; error?: string; hint?: string; autocomplete: string }) {
  const [visible, set_visible] = useState(false);
  return (
    <TextField
      label={label}
      type={visible ? 'text' : 'password'}
      value={value}
      onChange={event => on_change(event.target.value)}
      error={error}
      hint={hint}
      autoComplete={autocomplete}
      maxLength={100}
      adornment={
        <button type="button" className="icon-btn" aria-label={visible ? 'Hide password' : 'Show password'} aria-pressed={visible} onClick={() => set_visible(current => !current)}>
          {visible ? <EyeOff size={18} aria-hidden="true" /> : <Eye size={18} aria-hidden="true" />}
        </button>
      }
    />
  );
}

function AuthLayout({ title, subtitle, children, footer }: { title: string; subtitle: string; children: React.ReactNode; footer: React.ReactNode }) {
  return (
    <div className="auth-page container">
      <div className="auth-card card">
        <aside className="auth-art" aria-hidden="false">
          <GraphArt />
          <div className="auth-art-copy">
            <h2>The shortest road to the coldest aisle</h2>
            <p>Cold Route ranks frozen food stores by the real road you will drive or walk.</p>
          </div>
        </aside>
        <div className="auth-form-side">
          <h1 className="auth-title">{title}</h1>
          <p className="auth-subtitle">{subtitle}</p>
          {children}
          <p className="auth-footer">{footer}</p>
        </div>
      </div>
    </div>
  );
}

export function LoginPage() {
  use_document_title('Sign in');
  const { login } = use_auth();
  const navigate = useNavigate();
  const location = useLocation();
  const [email, set_email] = useState('');
  const [password, set_password] = useState('');
  const [errors, set_errors] = useState<Record<string, string>>({});
  const [failure, set_failure] = useState<string | null>(null);
  const [busy, set_busy] = useState(false);

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    if (busy) return;
    const next: Record<string, string> = {};
    if (!EMAIL_PATTERN.test(email.trim())) next.email = 'Enter a valid email address';
    if (!password) next.password = 'Enter your password';
    set_errors(next);
    set_failure(null);
    if (Object.keys(next).length > 0) return;
    set_busy(true);
    try {
      const user = await login(email.trim(), password);
      const from = (location.state as { from?: string } | null)?.from;
      navigate(from ?? (user.role === 'admin' ? '/admin' : '/'), { replace: true });
    } catch (error) {
      set_failure(error_message(error));
    } finally {
      set_busy(false);
    }
  };

  return (
    <AuthLayout title="Welcome back" subtitle="Sign in to save stores and leave reviews." footer={<>New here? <Link to="/register">Create an account</Link></>}>
      <form onSubmit={submit} noValidate className="auth-form">
        {failure && <Banner kind="error">{failure}</Banner>}
        <TextField label="Email" type="email" value={email} onChange={event => set_email(event.target.value)} error={errors.email} autoComplete="email" maxLength={160} />
        <PasswordField label="Password" value={password} on_change={set_password} error={errors.password} autocomplete="current-password" />
        <button type="submit" className="btn btn-primary btn-block" disabled={busy}>
          {busy && <Spinner label="Signing in" />}
          Sign in
        </button>
      </form>
    </AuthLayout>
  );
}

export function RegisterPage() {
  use_document_title('Create account');
  const { register } = use_auth();
  const navigate = useNavigate();
  const [name, set_name] = useState('');
  const [email, set_email] = useState('');
  const [password, set_password] = useState('');
  const [errors, set_errors] = useState<Record<string, string>>({});
  const [failure, set_failure] = useState<string | null>(null);
  const [busy, set_busy] = useState(false);

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    if (busy) return;
    const next: Record<string, string> = {};
    if (name.trim().length < 2) next.name = 'Name must be at least 2 characters';
    if (!EMAIL_PATTERN.test(email.trim())) next.email = 'Enter a valid email address';
    if (password.length < 8) next.password = 'Use at least 8 characters';
    else if (!/[A-Z]/.test(password) || !/[a-z]/.test(password) || !/[0-9]/.test(password)) next.password = 'Include an uppercase letter, a lowercase letter and a number';
    set_errors(next);
    set_failure(null);
    if (Object.keys(next).length > 0) return;
    set_busy(true);
    try {
      await register(name.trim(), email.trim(), password);
      navigate('/', { replace: true });
    } catch (error) {
      if (error instanceof ApiError && error.details) set_errors(error.details);
      else set_failure(error_message(error));
    } finally {
      set_busy(false);
    }
  };

  return (
    <AuthLayout title="Create your account" subtitle="Save the stores you trust and rate what you buy." footer={<>Already have an account? <Link to="/login">Sign in</Link></>}>
      <form onSubmit={submit} noValidate className="auth-form">
        {failure && <Banner kind="error">{failure}</Banner>}
        <TextField label="Full name" value={name} onChange={event => set_name(event.target.value)} error={errors.name} autoComplete="name" maxLength={80} />
        <TextField label="Email" type="email" value={email} onChange={event => set_email(event.target.value)} error={errors.email} autoComplete="email" maxLength={160} />
        <PasswordField label="Password" value={password} on_change={set_password} error={errors.password} hint="At least 8 characters with upper and lower case letters and a number" autocomplete="new-password" />
        <button type="submit" className="btn btn-primary btn-block" disabled={busy}>
          {busy && <Spinner label="Creating account" />}
          Create account
        </button>
      </form>
    </AuthLayout>
  );
}
