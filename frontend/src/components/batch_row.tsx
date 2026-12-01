import { format_day, plural } from '../lib/format';
import type { Batch } from '../lib/types';
import { EditIcon, TrashIcon } from './icons';
import { StateBadge } from './state_badge';

interface BatchRowProps {
  batch: Batch;
  is_busy?: boolean;
  on_edit?: () => void;
  on_delete?: () => void;
}

export function BatchRow({ batch, is_busy = false, on_edit, on_delete }: BatchRowProps) {
  const label = `lot ${batch.lot_code}`;
  return (
    <li className={`batch_row batch_${batch.state}`}>
      <div className="batch_date">
        <span>{format_day(batch.expires_on)}</span>
        <StateBadge state={batch.state} days_left={batch.days_left} with_days />
      </div>
      <div className="batch_main">
        <span className="batch_lot" title={batch.lot_code}>
          Lot {batch.lot_code}
        </span>
        <span className="batch_sub">Received {format_day(batch.received_on)}</span>
      </div>
      <div className="batch_side">
        <span className="batch_qty">{plural(batch.quantity, 'pack')}</span>
        <span className="batch_where" title={batch.location}>
          {batch.location}
        </span>
        {on_edit && (
          <button type="button" className="icon_button" onClick={on_edit} disabled={is_busy} aria-label={`Edit ${label}`}>
            <EditIcon />
          </button>
        )}
        {on_delete && (
          <button type="button" className="icon_button" onClick={on_delete} disabled={is_busy} aria-label={`Delete ${label}`}>
            <TrashIcon />
          </button>
        )}
      </div>
    </li>
  );
}
