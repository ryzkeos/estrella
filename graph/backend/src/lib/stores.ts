import { config } from '../config.js';
import { db } from '../db/connection.js';
import { empty_hours, normalize_hours, open_state, type Hours } from './hours.js';

export interface StoreRow {
  id: string;
  name: string;
  description: string | null;
  store_type: string;
  address_street: string | null;
  address_city: string | null;
  address_state: string | null;
  address_country: string | null;
  lat: number;
  lng: number;
  phone: string | null;
  email: string | null;
  website: string | null;
  hours: string;
  offers_delivery: number;
  offers_pickup: number;
  cold_chain: number;
  price_level: number;
  image_url: string | null;
  is_active: number;
  is_verified: number;
  osm_ref: string | null;
  average_rating: number;
  review_count: number;
  created_at: string;
  updated_at: string;
}

export interface ProductRow {
  id: string;
  store_id: string;
  category_id: string;
  category_name?: string;
  category_slug?: string;
  name: string;
  brand: string | null;
  price: number;
  size_label: string | null;
  in_stock: number;
  tags: string;
}

export function parse_hours(raw: string): Hours {
  try {
    return normalize_hours(JSON.parse(raw));
  } catch {
    return empty_hours();
  }
}

export function map_product(row: ProductRow) {
  let tags: string[] = [];
  try {
    tags = JSON.parse(row.tags);
  } catch {
    tags = [];
  }
  return {
    id: row.id,
    storeId: row.store_id,
    categoryId: row.category_id,
    categoryName: row.category_name ?? null,
    categorySlug: row.category_slug ?? null,
    name: row.name,
    brand: row.brand,
    price: row.price,
    currency: config.currency,
    sizeLabel: row.size_label,
    inStock: Boolean(row.in_stock),
    tags,
  };
}

export function map_store(row: StoreRow, extra: Record<string, unknown> = {}) {
  const hours = parse_hours(row.hours);
  const state = open_state(hours, config.timezone);
  return {
    id: row.id,
    name: row.name,
    description: row.description,
    storeType: row.store_type,
    address: { street: row.address_street, city: row.address_city, state: row.address_state, country: row.address_country },
    coordinates: { lat: row.lat, lng: row.lng },
    phone: row.phone,
    email: row.email,
    website: row.website,
    hours,
    isOpen: state.open,
    openLabel: state.label,
    offersDelivery: Boolean(row.offers_delivery),
    offersPickup: Boolean(row.offers_pickup),
    coldChain: Boolean(row.cold_chain),
    priceLevel: row.price_level,
    imageUrl: row.image_url,
    isActive: Boolean(row.is_active),
    isVerified: Boolean(row.is_verified),
    averageRating: row.average_rating,
    reviewCount: row.review_count,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
    ...extra,
  };
}

export function refresh_rating(store_id: string) {
  db.prepare(`
    UPDATE stores SET
      review_count = (SELECT COUNT(*) FROM reviews WHERE store_id = ?),
      average_rating = COALESCE((SELECT ROUND(AVG(rating), 1) FROM reviews WHERE store_id = ?), 0),
      updated_at = CURRENT_TIMESTAMP
    WHERE id = ?
  `).run(store_id, store_id, store_id);
}

export function store_categories(store_id: string) {
  return db.prepare(`
    SELECT c.id, c.slug, c.name, c.icon, COUNT(p.id) AS product_count
    FROM products p JOIN categories c ON c.id = p.category_id
    WHERE p.store_id = ? GROUP BY c.id ORDER BY c.sort_order
  `).all(store_id) as { id: string; slug: string; name: string; icon: string; product_count: number }[];
}
