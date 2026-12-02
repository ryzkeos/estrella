import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { Crosshair, List, Map as MapIcon, Search, SearchX, X } from 'lucide-react';
import { use_auth } from '../context/auth_context';
import { use_toast } from '../context/toast_context';
import { error_message, http, query_string } from '../lib/api';
import { active_filter_count, read_params, write_params, type FinderParams } from '../lib/finder_params';
import { use_debounced, use_document_title } from '../lib/hooks';
import { format_distance } from '../lib/format';
import { use_origin } from '../lib/origin';
import type { Category, RouteResult, SearchResult } from '../lib/types';
import { FinderFilters } from '../components/stores/finder_filters';
import { RoutePanel } from '../components/stores/route_panel';
import { StoreCard, StoreCardSkeleton } from '../components/stores/store_card';
import { StoreMap } from '../components/stores/store_map';
import { Banner, EmptyState, ErrorState, Spinner } from '../components/ui/feedback';
import { Pagination } from '../components/ui/pagination';
import { TextField } from '../components/ui/field';
import { SiteFooter } from '../components/layout/app_shell';

interface Facets {
  types: { type: string; count: number }[];
  tags: string[];
  totalStores: number;
}

export function FinderPage() {
  use_document_title('Find frozen food stores');
  const [search, set_search] = useSearchParams();
  const params = useMemo(() => read_params(search), [search]);
  const { user } = use_auth();
  const toast = use_toast();
  const navigate = useNavigate();
  const { origin, locating, geo_error, from_map, from_gps, clear } = use_origin();

  const [categories, set_categories] = useState<Category[]>([]);
  const [facets, set_facets] = useState<Facets>({ types: [], tags: [], totalStores: 0 });
  const [result, set_result] = useState<SearchResult | null>(null);
  const [loading, set_loading] = useState(true);
  const [error, set_error] = useState<string | null>(null);
  const [attempt, set_attempt] = useState(0);
  const [selected_id, set_selected_id] = useState<string | null>(null);
  const [route_store, set_route_store] = useState<string | null>(null);
  const [route, set_route] = useState<RouteResult | null>(null);
  const [view, set_view] = useState<'list' | 'map'>('list');
  const [text, set_text] = useState(params.q);
  const list_ref = useRef<HTMLDivElement>(null);
  const debounced_text = use_debounced(text, 350);

  const update = useCallback(
    (patch: Partial<FinderParams>) => {
      set_search(previous => {
        const next = { ...read_params(previous), page: 1, ...patch };
        return write_params(next);
      }, { replace: true });
    },
    [set_search],
  );

  useEffect(() => {
    if (debounced_text !== params.q) update({ q: debounced_text.trim() });
  }, [debounced_text]);

  useEffect(() => {
    Promise.all([http.get<{ data: Category[] }>('/categories'), http.get<Facets>('/facets')])
      .then(([cats, facet]) => {
        set_categories(cats.data);
        set_facets(facet);
      })
      .catch(() => undefined);
  }, []);

  const query = useMemo(
    () =>
      query_string({
        q: params.q,
        category: params.category,
        type: params.type,
        tag: params.tag,
        open_now: params.open_now,
        delivery: params.delivery,
        pickup: params.pickup,
        cold_chain: params.cold_chain,
        in_stock: params.in_stock,
        min_rating: params.min_rating || undefined,
        max_price_level: params.max_price_level < 3 ? params.max_price_level : undefined,
        sort: params.sort,
        page: params.page > 1 ? params.page : undefined,
        page_size: 20,
        lat: origin?.lat,
        lng: origin?.lng,
        mode: params.mode,
        optimize: params.optimize,
        max_km: origin && params.max_km > 0 ? params.max_km : undefined,
      }),
    [params, origin],
  );

  useEffect(() => {
    const controller = new AbortController();
    set_loading(true);
    set_error(null);
    http
      .get<SearchResult>(`/stores${query}`, controller.signal)
      .then(data => set_result(data))
      .catch(failure => {
        if ((failure as Error).name === 'AbortError') return;
        set_error(error_message(failure));
      })
      .finally(() => !controller.signal.aborted && set_loading(false));
    return () => controller.abort();
  }, [query, attempt]);

  useEffect(() => {
    set_route_store(null);
    set_route(null);
  }, [origin?.lat, origin?.lng, params.mode]);

  const toggle_favorite = async (id: string, next: boolean) => {
    if (!user) {
      toast.info('Sign in to save stores.');
      navigate('/login', { state: { from: '/' } });
      return;
    }
    set_result(current => (current ? { ...current, data: current.data.map(store => (store.id === id ? { ...store, isFavorite: next } : store)) } : current));
    try {
      if (next) await http.put(`/favorites/${id}`);
      else await http.delete(`/favorites/${id}`);
    } catch (failure) {
      set_result(current => (current ? { ...current, data: current.data.map(store => (store.id === id ? { ...store, isFavorite: !next } : store)) } : current));
      toast.error(error_message(failure));
    }
  };

  const select_from_map = (id: string) => {
    set_selected_id(id);
    const node = list_ref.current?.querySelector(`[data-store-id="${id}"]`);
    node?.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
    const index = result?.data.findIndex(store => store.id === id) ?? -1;
    if (index < 0 && result) toast.info('That store is on another page of results.');
  };

  const toggle_route = (id: string) => {
    if (route_store === id) {
      set_route_store(null);
      set_route(null);
    } else {
      set_route_store(id);
      set_selected_id(id);
    }
  };

  const clear_filters = () => {
    set_text('');
    set_search(new URLSearchParams(), { replace: true });
  };

  const filters_active = active_filter_count(params);
  const fit_key = `${query.replace(/page=\d+/, '')}|${result?.markers.length ?? 0}`;
  const origin_status = result?.origin?.status;
  const has_origin = Boolean(origin);
  const route_target = result?.data.find(store => store.id === route_store);

  return (
    <>
      <div className="finder-page">
        <section className="finder-top container">
          <div className="finder-intro">
            <h1 className="finder-title">Frozen food, by the road you will actually take</h1>
            <p className="finder-sub">Search stores or products, then sort by real road distance from where you are.</p>
          </div>
          <div className="finder-search">
            <TextField
              label="Search stores or products, like shrimp or ice cream"
              type="search"
              value={text}
              onChange={event => set_text(event.target.value)}
              maxLength={120}
              adornment={text ? <button type="button" className="icon-btn" aria-label="Clear search" onClick={() => set_text('')}><X size={18} aria-hidden="true" /></button> : <Search size={18} className="field-icon" aria-hidden="true" />}
            />
            <div className="origin-card">
              {origin ? (
                <div className="origin-status">
                  <Crosshair size={18} aria-hidden="true" />
                  <span>{origin.source === 'gps' ? 'Starting from your location' : 'Starting from the point you picked'}</span>
                  <button type="button" className="btn btn-ghost btn-sm" onClick={clear}>
                    Clear
                  </button>
                </div>
              ) : (
                <div className="origin-empty">
                  <button type="button" className="btn btn-route origin-button" onClick={from_gps} disabled={locating}>
                    {locating ? <Spinner label="Locating" /> : <Crosshair size={18} aria-hidden="true" />}
                    {locating ? 'Locating' : 'Use my location'}
                  </button>
                  <div className="origin-or" role="separator" aria-label="or">
                    <span>or</span>
                  </div>
                  <p className="origin-hint">Click the map to set your location</p>
                </div>
              )}
              <div className="segmented" role="group" aria-label="Travel mode">
                <button type="button" aria-pressed={params.mode === 'drive'} onClick={() => update({ mode: 'drive' })}>
                  Drive
                </button>
                <button type="button" aria-pressed={params.mode === 'walk'} onClick={() => update({ mode: 'walk' })}>
                  Walk
                </button>
              </div>
            </div>
          </div>
          {geo_error && <Banner kind="warning">{geo_error}</Banner>}
          {origin_status === 'out_of_coverage' && <Banner kind="warning">Your location is outside the mapped area, so distances are estimated from the straight line. Pick a point on the map inside the area.</Banner>}
          {origin_status === 'no_map_data' && <Banner kind="warning">No road map has been imported yet, so distances are estimated from the straight line.</Banner>}
          <FinderFilters params={params} categories={categories} types={facets.types} tags={facets.tags} has_origin={has_origin} on_change={update} />
        </section>

        <div className="container finder-results-bar">
          <p className="finder-count" aria-live="polite">
            {loading && !result ? 'Loading stores' : result ? `${result.total} ${result.total === 1 ? 'store' : 'stores'}${filters_active > 0 ? ' match your filters' : ''}` : ''}
            {result && result.unreachable > 0 && origin_status === 'routed' ? `, ${result.unreachable} not reachable by road` : ''}
          </p>
          {filters_active > 0 && (
            <button type="button" className="btn btn-ghost btn-sm" onClick={clear_filters}>
              Clear all filters
            </button>
          )}
          <div className="segmented finder-view-toggle" role="group" aria-label="Results view">
            <button type="button" aria-pressed={view === 'list'} onClick={() => set_view('list')}>
              <List size={16} aria-hidden="true" />
              List
            </button>
            <button type="button" aria-pressed={view === 'map'} onClick={() => set_view('map')}>
              <MapIcon size={16} aria-hidden="true" />
              Map
            </button>
          </div>
        </div>

        <div className="container finder-split" data-view={view}>
          <div className="finder-list" ref={list_ref}>
            {route_store && origin && (
              <div className="card card-pad finder-route-card">
                <div className="finder-route-head">
                  <h2>Route to {route_target?.name ?? 'store'}</h2>
                  <button type="button" className="icon-btn" aria-label="Close route" onClick={() => toggle_route(route_store)}>
                    <X size={18} aria-hidden="true" />
                  </button>
                </div>
                <RoutePanel store_id={route_store} origin={origin} mode={params.mode} optimize={params.optimize} on_mode={mode => update({ mode })} on_optimize={optimize => update({ optimize })} on_route={set_route} />
              </div>
            )}

            {error && !result ? (
              <ErrorState message={error} on_retry={() => set_attempt(value => value + 1)} />
            ) : loading && !result ? (
              <div className="store-list" aria-busy="true">
                {Array.from({ length: 4 }).map((_, index) => (
                  <StoreCardSkeleton key={index} />
                ))}
              </div>
            ) : result && result.data.length === 0 ? (
              <EmptyState
                icon={<SearchX size={52} strokeWidth={1.5} />}
                title="No stores match"
                message={filters_active > 0 ? 'Try removing a filter or searching for a different product.' : 'No stores have been added yet. An admin can import map data to fill this list.'}
                action={
                  filters_active > 0 ? (
                    <button type="button" className="btn btn-outline" onClick={clear_filters}>
                      Clear all filters
                    </button>
                  ) : undefined
                }
              />
            ) : (
              result && (
                <>
                  {error && <Banner kind="error" action={<button type="button" className="btn btn-outline btn-sm" onClick={() => set_attempt(value => value + 1)}>Retry</button>}>{error}</Banner>}
                  <div className={`store-list ${loading ? 'is-refreshing' : ''}`}>
                    {result.data.map(store => (
                      <StoreCard
                        key={store.id}
                        store={store}
                        mode={params.mode}
                        has_origin={has_origin}
                        selected={selected_id === store.id}
                        on_select={set_selected_id}
                        on_route={toggle_route}
                        route_active={route_store === store.id}
                        on_favorite={toggle_favorite}
                      />
                    ))}
                  </div>
                  <Pagination
                    page={result.page}
                    pages={result.pages}
                    on_change={page => {
                      set_search(previous => write_params({ ...read_params(previous), page }), { replace: true });
                      window.scrollTo({ top: 0, behavior: 'smooth' });
                    }}
                  />
                </>
              )
            )}
          </div>

          <aside className="finder-map" aria-label="Map of stores">
            <StoreMap
              markers={result?.markers ?? []}
              selected_id={selected_id}
              origin={origin}
              route={route}
              on_select={select_from_map}
              on_pick_origin={from_map}
              fit_key={fit_key}
              label="Map of matching stores. Click to set your starting point."
            />
            {!origin && <p className="map-hint">Click anywhere on the map to set your location</p>}
            {origin && route && <p className="map-hint map-hint-route">{format_distance(route.distanceM)} by road</p>}
          </aside>
        </div>
      </div>
      <SiteFooter />
    </>
  );
}
