import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Heart } from 'lucide-react';
import { use_toast } from '../context/toast_context';
import { error_message, http, query_string } from '../lib/api';
import { use_document_title } from '../lib/hooks';
import { use_origin } from '../lib/origin';
import type { SearchResult } from '../lib/types';
import { SiteFooter } from '../components/layout/app_shell';
import { StoreCard, StoreCardSkeleton } from '../components/stores/store_card';
import { EmptyState, ErrorState } from '../components/ui/feedback';
import { Pagination } from '../components/ui/pagination';

export function FavoritesPage() {
  use_document_title('Saved stores');
  const toast = use_toast();
  const { origin } = use_origin();
  const [result, set_result] = useState<SearchResult | null>(null);
  const [loading, set_loading] = useState(true);
  const [error, set_error] = useState<string | null>(null);
  const [page, set_page] = useState(1);
  const [attempt, set_attempt] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    set_loading(true);
    http
      .get<SearchResult>(`/stores${query_string({ favorites: true, page, page_size: 12, lat: origin?.lat, lng: origin?.lng, sort: origin ? 'nearest' : 'name' })}`, controller.signal)
      .then(data => {
        set_result(data);
        set_error(null);
      })
      .catch(failure => (failure as Error).name !== 'AbortError' && set_error(error_message(failure)))
      .finally(() => !controller.signal.aborted && set_loading(false));
    return () => controller.abort();
  }, [page, attempt, origin?.lat, origin?.lng]);

  const remove = useCallback(
    async (id: string) => {
      try {
        await http.delete(`/favorites/${id}`);
        toast.success('Removed from saved stores');
        set_attempt(value => value + 1);
      } catch (failure) {
        toast.error(error_message(failure));
      }
    },
    [toast],
  );

  return (
    <>
      <div className="container page">
        <div className="page-header">
          <div>
            <h1 className="page-title">Saved stores</h1>
            <p className="page-subtitle">Stores you saved for quick access.</p>
          </div>
        </div>
        {error && !result ? (
          <ErrorState message={error} on_retry={() => set_attempt(value => value + 1)} />
        ) : loading && !result ? (
          <div className="store-grid" aria-busy="true">
            {Array.from({ length: 3 }).map((_, index) => (
              <StoreCardSkeleton key={index} />
            ))}
          </div>
        ) : result && result.data.length === 0 ? (
          <EmptyState icon={<Heart size={52} strokeWidth={1.5} />} title="No saved stores yet" message="Tap the heart on a store to keep it here." action={<Link to="/" className="btn btn-primary">Find stores</Link>} />
        ) : (
          result && (
            <>
              <div className={`store-grid ${loading ? 'is-refreshing' : ''}`}>
                {result.data.map(store => (
                  <StoreCard key={store.id} store={{ ...store, isFavorite: true }} mode="drive" has_origin={Boolean(origin)} on_favorite={remove} />
                ))}
              </div>
              <Pagination page={result.page} pages={result.pages} on_change={set_page} />
            </>
          )
        )}
      </div>
      <SiteFooter />
    </>
  );
}
