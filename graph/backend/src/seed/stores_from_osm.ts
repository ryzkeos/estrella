import { v4 as uuidv4 } from 'uuid';
import { db } from '../db/connection.js';
import { empty_hours, normalize_hours, parse_osm_hours, uniform_hours, type Hours } from '../lib/hours.js';
import { mulberry32, pick, shuffle } from '../lib/rng.js';
import { BRANDS, OSM_KIND_TO_TYPE, PRODUCTS, TYPE_CATEGORIES } from './catalog.js';

interface PlaceRow {
  osm_type: string;
  osm_id: number;
  name: string | null;
  kind: string | null;
  brand: string | null;
  street: string | null;
  phone: string | null;
  opening_hours: string | null;
  lat: number;
  lng: number;
}

const FALLBACK_NAMES: Record<string, string[]> = {
  specialty: ['Frozen Goods Depot', 'Cold Pantry', 'Freezer House'],
  supermarket: ['Neighborhood Market', 'Fresh Mart'],
  convenience: ['Corner Mart', 'Quick Stop'],
  butcher_seafood: ['Meat and Fish Stall', 'Fresh Catch Corner'],
  wholesale: ['Bulk Cold Storage', 'Wholesale Freezer Hub'],
  ice_cream: ['Scoop Corner', 'Ice Cream Stop'],
};

const DESCRIPTIONS: Record<string, string> = {
  specialty: 'A dedicated frozen food shop with walk-in freezers and a wide selection of meat, seafood and ready meals.',
  supermarket: 'A full supermarket with a freezer aisle for everyday frozen groceries.',
  convenience: 'A convenience store with a small freezer section for quick frozen picks.',
  butcher_seafood: 'A butcher and seafood counter selling cuts and catch kept frozen for longer storage.',
  wholesale: 'A wholesale seller of frozen food in bulk packs for families, canteens and small food businesses.',
  ice_cream: 'An ice cream stop with tubs, bars and take-home desserts.',
};

function default_hours(type: string, rng: () => number): Hours {
  if (type === 'convenience' && rng() < 0.3) return uniform_hours('00:00', '24:00');
  const open = type === 'supermarket' ? '08:00' : type === 'ice_cream' ? '11:00' : type === 'butcher_seafood' ? '06:00' : '08:30';
  const close = type === 'supermarket' ? '21:00' : type === 'ice_cream' ? '22:00' : type === 'butcher_seafood' ? '17:00' : '20:00';
  const hours = uniform_hours(open, close);
  if (type === 'wholesale' || type === 'butcher_seafood') hours.sun = rng() < 0.5 ? null : { open: '07:00', close: '12:00' };
  return hours;
}

export function sync_stores_from_osm(): { created: number; total: number } {
  const places = db.prepare('SELECT osm_type, osm_id, name, kind, brand, street, phone, opening_hours, lat, lng FROM osm_places').all() as PlaceRow[];
  const exists = db.prepare('SELECT 1 FROM stores WHERE osm_ref = ?');
  const categories = db.prepare('SELECT id, slug FROM categories').all() as { id: string; slug: string }[];
  const category_id = new Map(categories.map(row => [row.slug, row.id]));

  const insert_store = db.prepare(`
    INSERT INTO stores (id, name, description, store_type, address_street, address_city, address_state, address_country, lat, lng, phone, hours,
      offers_delivery, offers_pickup, cold_chain, price_level, is_verified, osm_ref)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);
  const insert_product = db.prepare('INSERT INTO products (id, store_id, category_id, name, brand, price, size_label, in_stock, tags) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)');

  let created = 0;
  db.transaction(() => {
    for (const place of places) {
      const ref = `${place.osm_type}/${place.osm_id}`;
      if (exists.get(ref)) continue;
      const rng = mulberry32(place.osm_id * 31 + place.osm_type.length);
      const type = OSM_KIND_TO_TYPE[place.kind ?? ''] ?? 'convenience';
      const name = place.name ?? place.brand ?? `${pick(rng, FALLBACK_NAMES[type])} ${place.osm_id % 1000}`;
      const hours = parse_osm_hours(place.opening_hours) ?? default_hours(type, rng);
      const store_id = uuidv4();
      const delivery = type === 'specialty' || type === 'wholesale' ? rng() < 0.75 : rng() < 0.3;
      const price_level = type === 'wholesale' ? 1 : type === 'specialty' ? 2 : 1 + Math.floor(rng() * 3);

      insert_store.run(
        store_id, name, DESCRIPTIONS[type], type, place.street, null, null, null, place.lat, place.lng, place.phone,
        JSON.stringify(normalize_hours(hours ?? empty_hours())), delivery ? 1 : 0, 1, type === 'specialty' || type === 'wholesale' || rng() < 0.4 ? 1 : 0,
        price_level, rng() < 0.6 ? 1 : 0, ref,
      );

      const plan = TYPE_CATEGORIES[type];
      const slugs = [...plan.core, ...shuffle(rng, plan.extra).slice(0, Math.floor(rng() * (plan.extra.length + 1)))];
      const price_factor = price_level === 1 ? 0.92 : price_level === 3 ? 1.12 : 1;
      for (const slug of slugs) {
        const cat = category_id.get(slug);
        if (!cat) continue;
        const templates = shuffle(rng, PRODUCTS[slug]).slice(0, 2 + Math.floor(rng() * 3));
        for (const template of templates) {
          const price = Math.round((template.min + rng() * (template.max - template.min)) * price_factor);
          insert_product.run(uuidv4(), store_id, cat, template.name, pick(rng, BRANDS), price, template.size, rng() < 0.9 ? 1 : 0, JSON.stringify(template.tags));
        }
      }
      created += 1;
    }
  })();
  const total = (db.prepare('SELECT COUNT(*) AS total FROM stores').get() as { total: number }).total;
  return { created, total };
}

export function seed_reviews_and_favorites() {
  const buyer = db.prepare("SELECT id FROM users WHERE role = 'buyer' ORDER BY created_at LIMIT 1").get() as { id: string } | undefined;
  if (!buyer) return 0;
  const reviewed = (db.prepare('SELECT COUNT(*) AS total FROM reviews').get() as { total: number }).total;
  if (reviewed > 0) return 0;

  const stores = db.prepare('SELECT id FROM stores ORDER BY id LIMIT 60').all() as { id: string }[];
  const comments = [
    'Freezers were well stocked and everything was properly frozen.',
    'Good prices on bulk packs. Staff were helpful.',
    'Clean store and the cold chain looked well kept.',
    'Limited choice but the quality was fine.',
    'Easy to find from the main road and quick to shop.',
    'Great selection of seafood and dumplings.',
  ];
  const insert_review = db.prepare('INSERT OR IGNORE INTO reviews (id, store_id, user_id, rating, comment) VALUES (?, ?, ?, ?, ?)');
  const insert_favorite = db.prepare('INSERT OR IGNORE INTO favorites (user_id, store_id) VALUES (?, ?)');
  const rng = mulberry32(20251);
  let count = 0;
  db.transaction(() => {
    stores.forEach((store, index) => {
      if (rng() < 0.55) {
        insert_review.run(uuidv4(), store.id, buyer.id, 3 + Math.floor(rng() * 3), pick(rng, comments));
        count += 1;
      }
      if (index < 5) insert_favorite.run(buyer.id, store.id);
    });
  })();
  refresh_all_ratings();
  return count;
}

export function refresh_all_ratings() {
  db.exec(`
    UPDATE stores SET
      review_count = (SELECT COUNT(*) FROM reviews WHERE reviews.store_id = stores.id),
      average_rating = COALESCE((SELECT ROUND(AVG(rating), 1) FROM reviews WHERE reviews.store_id = stores.id), 0)
  `);
}
