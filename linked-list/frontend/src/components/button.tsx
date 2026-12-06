import type { ButtonHTMLAttributes, ReactNode } from 'react';
import { Icon, type IconName } from './icons';

interface ButtonProps extends Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'children'> {
  variant?: 'primary' | 'quiet' | 'danger';
  icon?: IconName;
  loading?: boolean;
  loading_label?: string;
  children: ReactNode;
}

export function Button({ variant = 'quiet', icon, loading = false, loading_label, children, className, disabled, title, type = 'button', ...rest }: ButtonProps) {
  return (
    <button
      {...rest}
      type={type}
      title={title ?? (typeof children === 'string' ? children : undefined)}
      className={['button', `button_${variant}`, className].filter(Boolean).join(' ')}
      disabled={disabled || loading}
      aria-busy={loading || undefined}
    >
      {loading ? <span className="spinner" aria-hidden="true" /> : icon ? <Icon name={icon} size={18} /> : null}
      <span className="button_label">{loading && loading_label ? loading_label : children}</span>
    </button>
  );
}

interface IconButtonProps extends Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'children'> {
  icon: IconName;
  label: string;
  size?: number;
}

export function IconButton({ icon, label, size = 20, className, type = 'button', ...rest }: IconButtonProps) {
  return (
    <button {...rest} type={type} className={['icon_button', className].filter(Boolean).join(' ')} aria-label={label} title={label}>
      <Icon name={icon} size={size} />
    </button>
  );
}
