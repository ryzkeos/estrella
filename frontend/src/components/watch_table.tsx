import { Link } from 'react-router-dom';
import { format_day } from '../lib/format';
import type { WatchRow } from '../lib/types';
import { StateBadge } from './state_badge';

export function WatchTable({ rows }: { rows: WatchRow[] }) {
  return (
    <div className="table_wrap">
      <table className="data_table watch_table">
        <thead>
          <tr>
            <th scope="col">Product</th>
            <th scope="col">Brand</th>
            <th scope="col">Lot</th>
            <th scope="col" className="cell_center">
              Packs
            </th>
            <th scope="col">Location</th>
            <th scope="col">Expires</th>
            <th scope="col">Status</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr key={row.id} className={`watch_${row.state}`}>
              <td className="cell_truncate" title={row.product_name}>
                <Link to={`/products/${row.product_id}`}>{row.product_name}</Link>
              </td>
              <td className="cell_truncate" title={row.brand_name}>
                <Link to={`/brands/${row.brand_id}`}>{row.brand_name}</Link>
              </td>
              <td>{row.lot_code}</td>
              <td className="cell_center">{row.quantity}</td>
              <td className="cell_truncate" title={row.location}>
                {row.location || '—'}
              </td>
              <td>{format_day(row.expires_on)}</td>
              <td>
                <StateBadge state={row.state} days_left={row.days_left} with_days />
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
