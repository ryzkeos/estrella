import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Pencil, Plus, Store as StoreIcon, Trash2 } from 'lucide-react';
import { AdminHeader, TableSkeleton, Toolbar } from '../../components/admin/page_header';
import { SearchField } from '../../components/admin/search_field';
import { use_load } from '../../components/admin/use_load';
import { EmptyState, ErrorState } from '../../components/ui/feedback';
import { use_confirm } from '../../components/ui/modal';
import { Pagination } from '../../components/ui/pagination';
import { Select } from '../../components/ui/select';
import { use_toast } from '../../context/toast_context';
import { error_message, http, query_string } from '../../lib/api';
import { format_address, format_rating, STORE_TYPE_LABELS } from '../../lib/format';
import { use_debounced, use_document_title } from '../../lib/hooks';
import type { Paged, Store } from '../../lib/types';

const STATUS_OPTIONS = [
  { value: 'all', label: 'All stores' },
  { value: 'active', label: 'Visible' },
  { value: 'hidden', label: 'Hidden' },
];

const TYPE_OPTIONS = [{ value: '', label: 'All types' }, ...Object.entries(STORE_TYPE_LABELS).map(([value, label]) => ({ value, label }))];

export default function AdminStoresPage() {
  use_document_title('Manage stores');
  const toast = use_toast();
  const confirm = use_confirm();
  const [search, set_search] = useState('');
  const [status, set_status] = useState('all');
  const [type, set_type] = useState('');
  const [page, set_page] = useState(1);
  const [busy_id, set_busy_id] = useState<string | null>(null);
  const q = use_debounced(search);

  const { data, loading, error, reload } = use_load(
    signal => http.get<Paged<Store>>(`/admin/stores${query_string({ q, status, type, page, page_size: 15 })}`, signal),
    [q, status, type, page],
  );

  const remove = async (store: Store) => {
    const ok = await confirm({ title: 'Delete store', message: `Delete ${store.name} and all of its products and reviews? This cannot be undone.`, confirm_label: 'Delete store', danger: true });
    if (!ok) return;
    set_busy_id(store.id);
    try {
      await http.delete(`/admin/stores/${store.id}`);
      toast.success('Store deleted');
      reload();
    } catch (err) {
      toast.error(error_message(err));
    } finally {
      set_busy_id(null);
    }
  };

  const filtered = Boolean(q || type || status !== 'all');

  return (
    <>
      <AdminHeader
        title="Stores"
        subtitle="Add, edit and hide the stores buyers can find."
        actions={
          <Link to="/admin/stores/new" className="btn btn-primary">
            <Plus size={18} aria-hidden="true" />
            Add store
          </Link>
        }
      />
      <Toolbar>
        <SearchField
          label="Search stores"
          value={search}
          on_change={value => {
            set_search(value);
            set_page(1);
          }}
        />
        <Select
          label="Status"
          value={status}
          options={STATUS_OPTIONS}
          on_change={value => {
            set_status(value);
            set_page(1);
          }}
        />
        <Select
          label="Type"
          value={type}
          options={TYPE_OPTIONS}
          on_change={value => {
            set_type(value);
            set_page(1);
          }}
        />
      </Toolbar>

      {error ? (
        <ErrorState message={error} on_retry={reload} />
      ) : loading && !data ? (
        <TableSkeleton cols={6} />
      ) : data && data.data.length === 0 ? (
        <EmptyState
          icon={<StoreIcon size={52} strokeWidth={1.5} />}
          title={filtered ? 'No stores match these filters' : 'No stores yet'}
          message={filtered ? 'Try a different search or clear the filters.' : 'Import map data to create stores from OpenStreetMap, or add one by hand.'}
          action={
            <Link to="/admin/stores/new" className="btn btn-primary">
              Add store
            </Link>
          }
        />
      ) : (
        data && (
          <div className={loading ? 'is-refreshing' : ''}>
            <div className="table-wrap">
              <table className="table">
                <thead>
                  <tr>
                    <th>Store</th>
                    <th>Type</th>
                    <th>Address</th>
                    <th className="num">Products</th>
                    <th>Rating</th>
                    <th>Status</th>
                    <th>
                      <span className="visually-hidden">Actions</span>
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {data.data.map(store => (
                    <tr key={store.id}>
                      <td>
                        <Link to={`/admin/stores/${store.id}`} className="cell-truncate cell-link" title={store.name}>
                          {store.name}
                        </Link>
                      </td>
                      <td>{STORE_TYPE_LABELS[store.storeType] ?? store.storeType}</td>
                      <td>
                        <span className="cell-truncate" title={format_address(store.address)}>
                          {format_address(store.address)}
                        </span>
                      </td>
                      <td className="num">{store.productCount ?? 0}</td>
                      <td>{format_rating(store.averageRating, store.reviewCount)}</td>
                      <td>
                        <span className="badge-row">
                          <span className={`badge ${store.isActive ? 'badge-success' : ''}`}>{store.isActive ? 'Visible' : 'Hidden'}</span>
                          {store.isVerified && <span className="badge badge-info">Verified</span>}
                        </span>
                      </td>
                      <td>
                        <div className="table-actions">
                          <Link to={`/admin/stores/${store.id}`} className="icon-btn" aria-label={`Edit ${store.name}`}>
                            <Pencil size={18} aria-hidden="true" />
                          </Link>
                          <button type="button" className="icon-btn" aria-label={`Delete ${store.name}`} disabled={busy_id === store.id} onClick={() => remove(store)}>
                            <Trash2 size={18} aria-hidden="true" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <Pagination page={data.page} pages={data.pages} on_change={set_page} />
          </div>
        )
      )}
    </>
  );
}
