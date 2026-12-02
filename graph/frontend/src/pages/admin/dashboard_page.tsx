import { Link } from 'react-router-dom';
import { MapPinned } from 'lucide-react';
import { AdminHeader } from '../../components/admin/page_header';
import { use_load } from '../../components/admin/use_load';
import { ErrorState, Skeleton } from '../../components/ui/feedback';
import { Stars } from '../../components/ui/stars';
import { http } from '../../lib/api';
import { format_date, format_number, STORE_TYPE_LABELS } from '../../lib/format';
import { use_document_title } from '../../lib/hooks';
import type { GraphStatus } from '../../lib/types';

interface Stats {
  totals: Record<string, number>;
  byType: { type: string; total: number }[];
  byCategory: { name: string; total: number }[];
  recentReviews: { id: string; rating: number; comment: string | null; createdAt: string; storeName: string; userName: string }[];
  topStores: { id: string; name: string; averageRating: number; reviewCount: number }[];
  osm: GraphStatus;
}

const TILES: { key: string; label: string }[] = [
  { key: 'stores', label: 'Stores' },
  { key: 'activeStores', label: 'Visible Stores' },
  { key: 'verifiedStores', label: 'Verified Stores' },
  { key: 'products', label: 'Products' },
  { key: 'outOfStock', label: 'Out of Stock' },
  { key: 'buyers', label: 'Buyers' },
  { key: 'reviews', label: 'Reviews' },
  { key: 'storesWithoutProducts', label: 'Stores Without Products' },
];

function BarList({ rows }: { rows: { label: string; value: number }[] }) {
  const max = Math.max(1, ...rows.map(row => row.value));
  return (
    <ul className="bar-list">
      {rows.map(row => (
        <li key={row.label}>
          <span className="bar-label" title={row.label}>
            {row.label}
          </span>
          <span className="bar-track">
            <span className="bar-fill" style={{ width: `${(row.value / max) * 100}%` }} />
          </span>
          <span className="bar-value">{format_number(row.value)}</span>
        </li>
      ))}
    </ul>
  );
}

export default function DashboardPage() {
  use_document_title('Admin Dashboard');
  const { data, loading, error, reload } = use_load(signal => http.get<Stats>('/admin/stats', signal), []);

  return (
    <>
      <AdminHeader title="Dashboard" subtitle="A quick look at stores, products and buyers." />
      {error && <ErrorState message={error} on_retry={reload} />}
      {!error && (
        <>
          <div className="stat-grid">
            {TILES.map(tile => (
              <div key={tile.key} className="card stat-card">
                <span className="stat-label">{tile.label}</span>
                {loading || !data ? <Skeleton width="4rem" height="2rem" /> : <span className="stat-value">{format_number(data.totals[tile.key] ?? 0)}</span>}
              </div>
            ))}
          </div>

          <div className="admin-grid">
            <section className="card card-pad">
              <h2 className="admin-section-title">Stores by Type</h2>
              {loading || !data ? <Skeleton height="8rem" /> : data.byType.length === 0 ? <p className="admin-muted">No stores yet.</p> : <BarList rows={data.byType.map(row => ({ label: STORE_TYPE_LABELS[row.type] ?? row.type, value: row.total }))} />}
            </section>
            <section className="card card-pad">
              <h2 className="admin-section-title">Products by Category</h2>
              {loading || !data ? <Skeleton height="8rem" /> : <BarList rows={data.byCategory.map(row => ({ label: row.name, value: row.total }))} />}
            </section>
            <section className="card card-pad">
              <h2 className="admin-section-title">Top Rated Stores</h2>
              {loading || !data ? (
                <Skeleton height="8rem" />
              ) : data.topStores.length === 0 ? (
                <p className="admin-muted">No reviews yet.</p>
              ) : (
                <ul className="plain-list">
                  {data.topStores.map(store => (
                    <li key={store.id}>
                      <Link to={`/admin/stores/${store.id}`} className="cell-truncate" title={store.name}>
                        {store.name}
                      </Link>
                      <span className="inline-meta">
                        <Stars value={store.averageRating} size={14} />
                        <span className="admin-muted">({store.reviewCount})</span>
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </section>
            <section className="card card-pad">
              <h2 className="admin-section-title">Recent Reviews</h2>
              {loading || !data ? (
                <Skeleton height="8rem" />
              ) : data.recentReviews.length === 0 ? (
                <p className="admin-muted">No reviews yet.</p>
              ) : (
                <ul className="plain-list plain-list-stack">
                  {data.recentReviews.map(review => (
                    <li key={review.id}>
                      <div className="inline-meta">
                        <Stars value={review.rating} size={14} />
                        <span className="admin-muted">{format_date(review.createdAt)}</span>
                      </div>
                      <p className="cell-truncate" title={review.comment ?? ''}>
                        {review.comment || 'No comment'}
                      </p>
                      <p className="admin-muted cell-truncate" title={`${review.userName} on ${review.storeName}`}>
                        {review.userName} on {review.storeName}
                      </p>
                    </li>
                  ))}
                </ul>
              )}
            </section>
            <section className="card card-pad admin-span">
              <div className="inline-meta admin-between">
                <h2 className="admin-section-title">
                  <MapPinned size={18} aria-hidden="true" /> Map data
                </h2>
                <Link to="/admin/map-data" className="btn btn-outline btn-sm">
                  Manage Map Data
                </Link>
              </div>
              {loading || !data ? (
                <Skeleton height="3rem" />
              ) : (
                <p>
                  <span className={`badge ${data.osm.ready ? 'badge-success' : 'badge-error'}`}>{data.osm.ready ? 'Road Network Ready' : 'No Map Data'}</span>{' '}
                  <span className="admin-muted">
                    {format_number(data.osm.nodes)} nodes, {format_number(data.osm.segments)} road segments, {format_number(data.osm.places)} places
                    {data.osm.pendingFiles.length > 0 ? `, ${data.osm.pendingFiles.length} file${data.osm.pendingFiles.length === 1 ? '' : 's'} waiting to import` : ''}
                  </span>
                </p>
              )}
            </section>
          </div>
        </>
      )}
    </>
  );
}
