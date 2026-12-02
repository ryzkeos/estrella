import type { ReactNode } from 'react';
import { Icon, type IconName } from './icons';

interface StatePanelProps {
  kind: 'empty' | 'error';
  title: string;
  message: string;
  action?: ReactNode;
}

const icons: Record<StatePanelProps['kind'], IconName> = { empty: 'snowflake', error: 'alert' };

export function StatePanel({ kind, title, message, action }: StatePanelProps) {
  return (
    <div className={`state_panel state_${kind}`} role={kind === 'error' ? 'alert' : undefined}>
      <span className="state_icon">
        <Icon name={icons[kind]} size={28} />
      </span>
      <h2 className="state_title">{title}</h2>
      <p className="state_text">{message}</p>
      {action ? <div className="state_action">{action}</div> : null}
    </div>
  );
}

export function Skeleton({ height = '1rem', width = '100%', className }: { height?: string; width?: string; className?: string }) {
  return <span className={['skeleton', className].filter(Boolean).join(' ')} style={{ height, width }} aria-hidden="true" />;
}

export function ChainSkeleton() {
  return (
    <div className="chain_skeleton" role="status" aria-label="Loading Slides">
      {[0, 1, 2, 3].map((item) => (
        <Skeleton key={item} height="7.5rem" />
      ))}
    </div>
  );
}
