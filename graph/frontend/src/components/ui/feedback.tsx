import type { ReactNode } from 'react';
import { AlertTriangle, Info } from 'lucide-react';

export function Spinner({ label = 'Loading' }: { label?: string }) {
  return <span className="spinner" role="status" aria-label={label} />;
}

export function Skeleton({ width = '100%', height = '1rem', radius }: { width?: string; height?: string; radius?: string }) {
  return <span className="skeleton" style={{ width, height, borderRadius: radius }} aria-hidden="true" />;
}

interface EmptyStateProps {
  icon: ReactNode;
  title: string;
  message?: string;
  action?: ReactNode;
}

export function EmptyState({ icon, title, message, action }: EmptyStateProps) {
  return (
    <div className="empty-state">
      <span className="empty-state-icon" aria-hidden="true">
        {icon}
      </span>
      <h3 className="empty-state-title">{title}</h3>
      {message && <p className="empty-state-message">{message}</p>}
      {action}
    </div>
  );
}

interface BannerProps {
  kind?: 'info' | 'error' | 'warning';
  children: ReactNode;
  action?: ReactNode;
}

export function Banner({ kind = 'info', children, action }: BannerProps) {
  return (
    <div className={`banner ${kind === 'info' ? '' : `banner-${kind}`}`} role={kind === 'error' ? 'alert' : 'status'}>
      {kind === 'info' ? <Info size={18} aria-hidden="true" /> : <AlertTriangle size={18} aria-hidden="true" />}
      <div>{children}</div>
      {action}
    </div>
  );
}

export function ErrorState({ message, on_retry }: { message: string; on_retry?: () => void }) {
  return (
    <EmptyState
      icon={<AlertTriangle size={52} strokeWidth={1.5} />}
      title="Something Went Wrong"
      message={message}
      action={
        on_retry && (
          <button type="button" className="btn btn-outline" onClick={on_retry}>
            Try Again
          </button>
        )
      }
    />
  );
}
