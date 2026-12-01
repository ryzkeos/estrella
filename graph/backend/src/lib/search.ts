import { db } from '../db/connection.js';
import { haversineM } from '../osm/geo.js';
import { getRoadGraph, reachTargets, snapToRoad, WALK_SPEED_MS, type Mode, type Optimize } from '../osm/roadGraph.js';
import { open_state } from './hours.js';
import { config } from '../config.js';
import { map_product, map_store, parse_hours, type ProductRow, type StoreRow } from './stores.js';

export interface SearchParams {
  q?: string;
  categories: string[];
  types: string[];
  tags: string[];
  open_now: boolean;
  delivery: boolean;
  pickup: boolean;
  cold_chain: boolean;
  in_stock: boolean;
  verified: boolean;
  min_rating: number;
  max_price_level: number;
  favorites_user?: string;
  sort: string;
  page: number;
  page_size: number;
  lat?: number;
  lng?: number;
  mode: Mode;
  optimize: Optimize;
  max_km?: number;
}

const MAX_SNAP_M = 1000;
const like = (value: string) => `%${value.replace(/[%_\\]/g, match => `\\${match}`)}%`;
const snap_cache = new Map<string, number | null>();

function store_snap(graph: NonNullable<ReturnType<typeof getRoadGraph>>, mode: Mode, row: StoreRow) {
  const key = `${graph.version}|${mode}|${row.id}|${row.lat}|${row.lng}`;
  if (snap_cache.size > 50000) snap_cache.clear();
  const cached_node = snap_cache.get(key);
  if (cached_node !== undefined) {
    if (cached_node === null) return null;
    return { node: cached_node, distanceM: haversineM(row.lat, row.lng, graph.lat[cached_node], graph.lng[cached_node]) };
  }
  const snap = snapToRoad(graph, mode, row.lat, row.lng, MAX_SNAP_M);
  snap_cache.set(key, snap ? snap.node : null);
  return snap ? { node: snap.node, distanceM: snap.distanceM } : null;
}

function build_where(params: SearchParams) {
  const where: string[] = ['s.is_active = 1'];
  const values: unknown[] = [];

  if (params.types.length > 0) {
    where.push(`s.store_type IN (${params.types.map(() => '?').join(',')})`);
    values.push(...params.types);
  }
  if (params.delivery) where.push('s.offers_delivery = 1');
  if (params.pickup) where.push('s.offers_pickup = 1');
  if (params.cold_chain) where.push('s.cold_chain = 1');
  if (params.verified) where.push('s.is_verified = 1');
  if (params.min_rating > 0) {
    where.push('s.average_rating >= ?');
    values.push(params.min_rating);
  }
  if (params.max_price_level < 3) {
    where.push('s.price_level <= ?');
    values.push(params.max_price_level);
  }
  if (params.favorites_user) {
    where.push('s.id IN (SELECT store_id FROM favorites WHERE user_id = ?)');
    values.push(params.favorites_user);
  }

  const product_conditions: string[] = [];
  const product_values: unknown[] = [];
  if (params.categories.length > 0) {
    product_conditions.push(`c.slug IN (${params.categories.map(() => '?').join(',')})`);
    product_values.push(...params.categories);
  }
  for (const tag of params.tags) {
    product_conditions.push('p.tags LIKE ?');
    product_values.push(`%"${tag}"%`);
  }
  if (params.in_stock) product_conditions.push('p.in_stock = 1');

  const tokens = (params.q ?? '').split(/\s+/).map(token => token.trim()).filter(Boolean).slice(0, 6);
  const product_token_sql = '(p.name LIKE ? ESCAPE \'\\\' OR p.brand LIKE ? ESCAPE \'\\\' OR c.name LIKE ? ESCAPE \'\\\')';

  if (product_conditions.length > 0 || tokens.length > 0) {
    const all_conditions = [...product_conditions];
    const all_values = [...product_values];
    if (tokens.length > 0) {
      all_conditions.push(`(${tokens.map(() => product_token_sql).join(' AND ')})`);
      for (const token of tokens) all_values.push(like(token), like(token), like(token));
    }
    const exists_sql = `EXISTS (SELECT 1 FROM products p JOIN categories c ON c.id = p.category_id WHERE p.store_id = s.id AND ${all_conditions.join(' AND ')})`;
    if (tokens.length > 0 && product_conditions.length === 0) {
      const store_token_sql = '(s.name LIKE ? ESCAPE \'\\\' OR s.address_street LIKE ? ESCAPE \'\\\')';
      const per_token = tokens.map(() => `(${store_token_sql} OR EXISTS (SELECT 1 FROM products p JOIN categories c ON c.id = p.category_id WHERE p.store_id = s.id AND ${product_token_sql}))`);
      where.push(`(${per_token.join(' AND ')})`);
      for (const token of tokens) values.push(like(token), like(token), like(token), like(token), like(token));
    } else if (tokens.length > 0) {
      const store_clause = tokens.map(() => '(s.name LIKE ? ESCAPE \'\\\' OR s.address_street LIKE ? ESCAPE \'\\\')').join(' AND ');
      where.push(`(${exists_sql} OR (${store_clause} AND EXISTS (SELECT 1 FROM products p JOIN categories c ON c.id = p.category_id WHERE p.store_id = s.id AND ${product_conditions.join(' AND ')})))`);
      values.push(...all_values);
      for (const token of tokens) values.push(like(token), like(token));
      values.push(...product_values);
    } else {
      where.push(exists_sql);
      values.push(...all_values);
    }
  }

  return { sql: where.join(' AND '), values, tokens, product_conditions, product_values };
}

function matching_products(stores: StoreRow[], tokens: string[], product_conditions: string[], product_values: unknown[]) {
  const map = new Map<string, ReturnType<typeof map_product>[]>();
  if (stores.length === 0 || (product_conditions.length === 0 && tokens.length === 0)) return map;
  const conditions = [...product_conditions];
  const values: unknown[] = [...product_values];
  if (tokens.length > 0) {
    conditions.push(`(${tokens.map(() => '(p.name LIKE ? ESCAPE \'\\\' OR p.brand LIKE ? ESCAPE \'\\\' OR c.name LIKE ? ESCAPE \'\\\')').join(' OR ')})`);
    for (const token of tokens) values.push(like(token), like(token), like(token));
  }
  const store_text = new Map(stores.map(store => [store.id, `${store.name} ${store.address_street ?? ''}`.toLowerCase()]));
  const chunk = 400;
  for (let i = 0; i < stores.length; i += chunk) {
    const ids = stores.slice(i, i + chunk).map(store => store.id);
    const rows = db.prepare(`
      SELECT p.*, c.name AS category_name, c.slug AS category_slug
      FROM products p JOIN categories c ON c.id = p.category_id
      WHERE p.store_id IN (${ids.map(() => '?').join(',')}) AND ${conditions.length > 0 ? conditions.join(' AND ') : '1=1'}
      ORDER BY p.in_stock DESC, p.price ASC
    `).all(...ids, ...values) as (ProductRow & { category_name: string })[];
    for (const row of rows) {
      const text = `${row.name} ${row.brand ?? ''} ${row.category_name}`.toLowerCase();
      const store_side = store_text.get(row.store_id) ?? '';
      const covered = tokens.every(token => {
        const lower = token.toLowerCase();
        return text.includes(lower) || store_side.includes(lower);
      });
      if (!covered) continue;
      const list = map.get(row.store_id) ?? [];
      list.push(map_product(row));
      map.set(row.store_id, list);
    }
  }
  return map;
}

export function search_stores(params: SearchParams) {
  const built = build_where(params);
  let rows = db.prepare(`SELECT s.* FROM stores s WHERE ${built.sql}`).all(...built.values) as StoreRow[];

  if (params.open_now) rows = rows.filter(row => open_state(parse_hours(row.hours), config.timezone).open);

  const has_origin = params.lat !== undefined && params.lng !== undefined;
  const graph = has_origin ? getRoadGraph() : null;
  const origin_snap = has_origin && graph ? snapToRoad(graph, params.mode, params.lat!, params.lng!, MAX_SNAP_M) : null;
  const reached = new Map<number, { distanceM: number; durationS: number }>();
  let origin_status: 'none' | 'routed' | 'straight_line' | 'no_map_data' | 'out_of_coverage' = 'none';

  if (has_origin) {
    if (!graph) origin_status = 'no_map_data';
    else if (!origin_snap) origin_status = 'out_of_coverage';
    else origin_status = 'routed';
  }

  const snaps = new Map<string, { node: number; distanceM: number } | null>();
  if (origin_status === 'routed' && graph && origin_snap) {
    const candidates = params.max_km !== undefined ? rows.filter(row => haversineM(params.lat!, params.lng!, row.lat, row.lng) <= params.max_km! * 1000) : rows;
    const targets = new Set<number>();
    for (const row of candidates) {
      const snap = store_snap(graph, params.mode, row);
      snaps.set(row.id, snap);
      if (snap) targets.add(snap.node);
    }
    const speed = params.mode === 'walk' ? WALK_SPEED_MS : 6;
    const limit = params.max_km !== undefined ? (params.optimize === 'distance' ? params.max_km * 3000 : (params.max_km * 3000) / speed) : Infinity;
    const result = reachTargets(graph, params.mode, params.optimize, origin_snap.node, targets, limit);
    for (const [node, hit] of result) reached.set(node, hit);
    if (params.max_km !== undefined) {
      const allowed = new Set(candidates.map(row => row.id));
      rows = rows.filter(row => allowed.has(row.id));
    }
  }

  const matches = matching_products(rows, built.tokens, built.product_conditions, built.product_values);

  interface Entry {
    row: StoreRow;
    distance_m: number | null;
    duration_s: number | null;
    straight_m: number | null;
    routed: boolean;
    cheapest: number | null;
    open: boolean;
  }

  const entries: Entry[] = rows.map(row => {
    const straight = has_origin ? haversineM(params.lat!, params.lng!, row.lat, row.lng) : null;
    let distance_m: number | null = null;
    let duration_s: number | null = null;
    let routed = false;
    if (origin_status === 'routed' && origin_snap) {
      const snap = snaps.get(row.id) ?? (graph ? store_snap(graph, params.mode, row) : null);
      const hit = snap ? reached.get(snap.node) : undefined;
      if (snap && hit) {
        const offset = origin_snap.distanceM + snap.distanceM;
        distance_m = Math.round(hit.distanceM + offset);
        duration_s = Math.round(hit.durationS + offset / WALK_SPEED_MS);
        routed = true;
      }
    }
    if (!routed && straight !== null) {
      distance_m = Math.round(straight * 1.3);
      const speed = params.mode === 'walk' ? WALK_SPEED_MS : 6;
      duration_s = Math.round(distance_m / speed);
    }
    const list = matches.get(row.id);
    const in_stock_prices = list?.filter(item => item.inStock).map(item => item.price) ?? [];
    return {
      row,
      distance_m,
      duration_s,
      straight_m: straight === null ? null : Math.round(straight),
      routed,
      cheapest: in_stock_prices.length > 0 ? Math.min(...in_stock_prices) : null,
      open: open_state(parse_hours(row.hours), config.timezone).open,
    };
  });

  const by_name = (a: Entry, b: Entry) => a.row.name.localeCompare(b.row.name);
  const null_last = (a: number | null, b: number | null) => (a === null ? 1 : b === null ? -1 : a - b);
  const sorters: Record<string, (a: Entry, b: Entry) => number> = {
    nearest: (a, b) => (a.routed === b.routed ? null_last(a.distance_m, b.distance_m) : a.routed ? -1 : 1) || by_name(a, b),
    fastest: (a, b) => (a.routed === b.routed ? null_last(a.duration_s, b.duration_s) : a.routed ? -1 : 1) || by_name(a, b),
    rating: (a, b) => b.row.average_rating - a.row.average_rating || b.row.review_count - a.row.review_count || by_name(a, b),
    reviews: (a, b) => b.row.review_count - a.row.review_count || by_name(a, b),
    price: (a, b) => (a.cheapest !== null || b.cheapest !== null ? null_last(a.cheapest, b.cheapest) : a.row.price_level - b.row.price_level) || by_name(a, b),
    name: by_name,
    open: (a, b) => Number(b.open) - Number(a.open) || by_name(a, b),
  };
  const fallback = has_origin ? 'nearest' : 'rating';
  const sort_key = sorters[params.sort] ? params.sort : fallback;
  entries.sort(sorters[sort_key]);

  const total = entries.length;
  const pages = Math.max(1, Math.ceil(total / params.page_size));
  const page = Math.min(params.page, pages);
  const slice = entries.slice((page - 1) * params.page_size, page * params.page_size);

  const shape = (entry: Entry) => ({
    distanceM: entry.distance_m,
    durationS: entry.duration_s,
    straightM: entry.straight_m,
    routed: entry.routed,
  });

  const data = slice.map(entry => {
    const list = matches.get(entry.row.id) ?? [];
    return map_store(entry.row, {
      ...shape(entry),
      matches: list.slice(0, 3),
      matchCount: list.length,
      cheapestMatch: entry.cheapest,
    });
  });

  const markers = entries.map(entry => ({
    id: entry.row.id,
    name: entry.row.name,
    lat: entry.row.lat,
    lng: entry.row.lng,
    storeType: entry.row.store_type,
    isOpen: entry.open,
    averageRating: entry.row.average_rating,
  }));

  return {
    data,
    markers,
    total,
    page,
    pages,
    pageSize: params.page_size,
    sort: sort_key,
    origin: has_origin
      ? {
          lat: params.lat,
          lng: params.lng,
          status: origin_status,
          snapLat: origin_snap && graph ? graph.lat[origin_snap.node] : null,
          snapLng: origin_snap && graph ? graph.lng[origin_snap.node] : null,
          mode: params.mode,
          optimize: params.optimize,
        }
      : null,
    unreachable: origin_status === 'routed' ? entries.filter(entry => !entry.routed).length : 0,
  };
}
