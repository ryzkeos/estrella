import type { ReactNode } from 'react';
import { format_text } from '../lib/text_case';

interface EmptyStateProps {
  title: string;
  message: string;
  action?: ReactNode;
}

export function EmptyState({ title, message, action }: EmptyStateProps) {
  return (
    <div className="state_box">
      <h2 className="state_title">{title}</h2>
      <p className="state_text">{format_text(message)}</p>
      {action}
    </div>
  );
}
