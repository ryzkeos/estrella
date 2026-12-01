import { useSearchParams } from 'react-router-dom';
import { AsyncView } from '../components/async_view';
import { EmptyState } from '../components/empty_state';
import { PageHead } from '../components/page_head';
import { CardGridSkeleton } from '../components/skeleton';
import { WatchTable } from '../components/watch_table';
import { use_async } from '../hooks/use_async';
import { use_document_title } from '../hooks/use_document_title';
import { api } from '../lib/api';

const WINDOWS = [7, 30, 90];

export function WatchPage() {
  const [params, set_params] = useSearchParams();
  const category_id = params.get('category_id') ?? '';
  const requested = Number(params.get('days'));
  const days = WINDOWS.includes(requested) ? requested : 30;
  const categories = use_async(() => api.list_categories(), []);
  const state = use_async(() => api.get_expiry_watch(days, category_id), [days, category_id]);
  use_document_title('Expiry Watch');

  const update = (key: string, value: string) => {
    const next = new URLSearchParams(params);
    if (value) next.set(key, value);
    else next.delete(key);
    set_params(next);
  };

  return (
    <>
      <PageHead title="Expiry Watch" subtitle="Batches that are expired or close to their date, soonest first." />
      <div className="filter_row" role="group" aria-label="Time window">
        {WINDOWS.map((value) => (
          <button
            key={value}
            type="button"
            className={`button chip${days === value ? ' chip_active' : ''}`}
            aria-pressed={days === value}
            onClick={() => update('days', value === 30 ? '' : String(value))}
          >
            {`${value} Days`}
          </button>
        ))}
        <label className="filter_select">
          <span className="visually_hidden">Category</span>
          <select value={category_id} onChange={(event) => update('category_id', event.target.value)}>
            <option value="">All Categories</option>
            {(categories.data ?? []).map((category) => (
              <option key={category.id} value={category.id}>
                {category.name}
              </option>
            ))}
          </select>
        </label>
      </div>
      <AsyncView state={state} skeleton={<CardGridSkeleton count={3} />}>
        {({ rows }) =>
          rows.length === 0 ? (
            <EmptyState title="All Clear" message={`No batches expire in the next ${days} days.`} />
          ) : (
            <WatchTable rows={rows} />
          )
        }
      </AsyncView>
    </>
  );
}
