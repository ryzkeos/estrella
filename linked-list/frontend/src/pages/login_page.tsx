import { useRef, useState, type FormEvent } from 'react';
import { ThemeToggle } from '../components/app_header';
import { Button } from '../components/button';
import { PasswordField, TextField } from '../components/fields';
import { Icon, type IconName } from '../components/icons';
import { Logo } from '../components/logo';
import { use_auth } from '../context/auth_context';
import { error_message } from '../lib/api';

const chain = ['Cover', 'Product', 'Tips', 'Note'];

const points: { icon: IconName; text: string }[] = [
  { icon: 'link', text: 'Slides Linked By Next Pointers' },
  { icon: 'play', text: 'Full Screen Presenter' },
  { icon: 'memory', text: 'Memory View Of Every Node' },
];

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
      <section className="auth_brand">
        <Logo size="large" />
        <div className="auth_story">
          <h2 className="auth_headline">Frozen Food Presentations, Linked One Slide At A Time</h2>
          <p className="auth_lead">Build, reorder and present decks while every pointer change stays visible.</p>
          <ol className="auth_chain" aria-hidden="true">
            {chain.map((name, index) => (
              <li key={name} className="auth_chain_node" style={{ animationDelay: `${index * 0.6}s` }}>
                {index === 0 ? <em className="auth_chain_tag">Head</em> : null}
                <span>{name}</span>
                <i />
              </li>
            ))}
          </ol>
        </div>
        <ul className="auth_points">
          {points.map((point) => (
            <li key={point.text}>
              <Icon name={point.icon} size={18} />
              <span>{point.text}</span>
            </li>
          ))}
        </ul>
      </section>
      <section className="auth_panel" aria-label="Log In">
        <div className="auth_tools">
          <ThemeToggle />
        </div>
        <form ref={form} className="auth_card" onSubmit={submit} noValidate aria-labelledby="auth_title">
          <div className="auth_card_head">
            <span className="auth_card_logo">
              <Logo />
            </span>
            <h1 id="auth_title" className="auth_title">
              Welcome Back
            </h1>
            <p className="auth_subtitle">Log In To Open Your Presentations</p>
          </div>
          {errors.form ? (
            <p className="form_error" role="alert">
              <Icon name="alert" size={16} />
              {errors.form}
            </p>
          ) : null}
          <TextField name="email" label="Email" type="email" input_mode="email" autocomplete="username" value={email} onChange={set_email} error={errors.email} disabled={busy} />
          <PasswordField name="password" label="Password" autocomplete="current-password" value={password} onChange={set_password} error={errors.password} disabled={busy} show={show} onToggle={() => set_show((value) => !value)} />
          <Button variant="primary" type="submit" icon="arrow_right" loading={busy} loading_label="Logging In..." className="button_wide">
            Log In
          </Button>
        </form>
      </section>
    </main>
  );
}
