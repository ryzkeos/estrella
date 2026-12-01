import { format_days_left } from '../lib/format';
import type { BatchState } from '../lib/types';

const labels: Record<BatchState, string> = { fresh: 'Fresh', expiring: 'Expiring', expired: 'Expired' };

export function StateBadge({ state, days_left, with_days = false }: { state: BatchState; days_left: number; with_days?: boolean }) {
  return (
    <span className={`badge badge_small badge_${state}`} title={format_days_left(days_left)}>
      {labels[state]}
      {with_days ? ` · ${format_days_left(days_left)}` : ''}
    </span>
  );
}
