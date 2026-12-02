import type { Optimize, TravelMode } from './types';

export interface FinderParams {
  q: string;
  category: string[];
  type: string[];
  tag: string[];
  open_now: boolean;
  delivery: boolean;
  pickup: boolean;
  cold_chain: boolean;
  in_stock: boolean;
  min_rating: number;
  max_price_level: number;
  max_km: number;
  sort: string;
  page: number;
  mode: TravelMode;
  optimize: Optimize;
}

const list = (value: string | null) => (value ? value.split(',').filter(Boolean) : []);
const flag = (value: string | null) => value === '1';

export function read_params(search: URLSearchParams): FinderParams {
  return {
    q: search.get('q') ?? '',
    category: list(search.get('category')),
    type: list(search.get('type')),
    tag: list(search.get('tag')),
    open_now: flag(search.get('open_now')),
    delivery: flag(search.get('delivery')),
    pickup: flag(search.get('pickup')),
    cold_chain: flag(search.get('cold_chain')),
    in_stock: flag(search.get('in_stock')),
    min_rating: Number(search.get('min_rating')) || 0,
    max_price_level: Number(search.get('max_price_level')) || 3,
    max_km: Number(search.get('max_km')) || 0,
    sort: search.get('sort') ?? '',
    page: Math.max(1, Number(search.get('page')) || 1),
    mode: search.get('mode') === 'walk' ? 'walk' : 'drive',
    optimize: search.get('optimize') === 'time' ? 'time' : 'distance',
  };
}

export function write_params(params: FinderParams): URLSearchParams {
  const search = new URLSearchParams();
  if (params.q) search.set('q', params.q);
  if (params.category.length) search.set('category', params.category.join(','));
  if (params.type.length) search.set('type', params.type.join(','));
  if (params.tag.length) search.set('tag', params.tag.join(','));
  for (const key of ['open_now', 'delivery', 'pickup', 'cold_chain', 'in_stock'] as const) if (params[key]) search.set(key, '1');
  if (params.min_rating > 0) search.set('min_rating', String(params.min_rating));
  if (params.max_price_level < 3) search.set('max_price_level', String(params.max_price_level));
  if (params.max_km > 0) search.set('max_km', String(params.max_km));
  if (params.sort) search.set('sort', params.sort);
  if (params.page > 1) search.set('page', String(params.page));
  if (params.mode !== 'drive') search.set('mode', params.mode);
  if (params.optimize !== 'distance') search.set('optimize', params.optimize);
  return search;
}

export function active_filter_count(params: FinderParams): number {
  return (
    (params.q ? 1 : 0) +
    params.category.length +
    params.type.length +
    params.tag.length +
    ['open_now', 'delivery', 'pickup', 'cold_chain', 'in_stock'].filter(key => params[key as keyof FinderParams]).length +
    (params.min_rating > 0 ? 1 : 0) +
    (params.max_price_level < 3 ? 1 : 0) +
    (params.max_km > 0 ? 1 : 0)
  );
}
