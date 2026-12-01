import { useRef, useState, type FormEvent } from 'react';
import { ThemeToggle } from '../components/app_header';
import { Button } from '../components/button';
import { PasswordField, TextField } from '../components/fields';
import { Icon } from '../components/icons';
import { use_auth } from '../context/auth_context';
import { error_message } from '../lib/api';

export function LoginPage() {
  const { login } = use_auth();
  const [email, set_email] = useState('');
  const [password, set_password] = useState('');
  const [show, set_show] = useState(false);
  const [errors, set_errors] = useState<{ email?: string; password?: string; form?: string }>({});
  const [busy, set_busy] = useState(false);
  const form = useRef<HTMLFormElement>(null);

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    const next: typeof errors = {};
    if (email.trim() === '') next.email = 'Email Is Required';
    if (password === '') next.password = 'Password Is Required';
    set_errors(next);
    if (Object.keys(next).length > 0) {
      window.setTimeout(() => form.current?.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus(), 0);
      return;
    }
    set_busy(true);
    try {
      await login(email.trim(), password);
    } catch (error) {
      set_errors({ form: error_message(error) });
      set_busy(false);
    }
  };

  return (
    <main className="auth_page">
      <div className="auth_tools">
        <ThemeToggle />
      </div>
      <div className="auth_chain" aria-hidden="true">
        {['Cover', 'Product', 'Tips', 'Note'].map((name, index) => (
          <span key={name} className="auth_chain_node" style={{ animationDelay: `${index * 0.6}s` }}>
            <span>{name}</span>
            <i />
          </span>
        ))}
      </div>
      <form ref={form} className="auth_card" onSubmit={submit} noValidate aria-labelledby="auth_title">
        <div className="auth_title_block">
          <span className="auth_mark">
            <Icon name="snowflake" size={32} />
          </span>
          <h1 id="auth_title" className="auth_title">
            Frostline Deck
          </h1>
          <p className="auth_subtitle">Frozen Food Presentation System</p>
        </div>
        {errors.form ? (
          <p className="form_error" role="alert">
            <Icon name="alert" size={16} />
            {errors.form}
          </p>
        ) : null}
        <TextField name="email" label="Email" type="email" input_mode="email" autocomplete="username" value={email} onChange={set_email} error={errors.email} />
        <PasswordField name="password" label="Password" autocomplete="current-password" value={password} onChange={set_password} error={errors.password} show={show} onToggle={() => set_show((value) => !value)} />
        <Button variant="primary" type="submit" icon="arrow_right" loading={busy} loading_label="Logging In..." className="button_wide">
          Log In
        </Button>
      </form>
    </main>
  );
}
