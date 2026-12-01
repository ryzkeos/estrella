import { db, type Params } from './database.js';
import { add_days, batch_state, days_between, expiring_days, today_iso } from './dates.js';
import type { Batch, BatchState, Brand, Category, Product, PublicUser, User } from './types.js';

function all<T>(sql: string, ...params: Params): T[] {
  return db.prepare(sql).all(...params) as unknown as T[];
}

function one<T>(sql: string, ...params: Params): T | undefined {
  return db.prepare(sql).get(...params) as unknown as T | undefined;
}

function exec(sql: string, ...params: Params): void {
  db.prepare(sql).run(...params);
}

const category_cols = 'id, name, description, image_url';
const brand_cols = 'id, category_id, name, origin, founded_year, description, image_url';
const product_cols =
  'id, brand_id, name, sku, form, pack_size_g, price_php, storage_temp_c, shelf_life_days, allergens, ingredients, calories_kcal, protein_g, fat_g, carbs_g, origin, description, image_url';
const batch_cols = 'id, product_id, lot_code, received_on, expires_on, quantity, location';

export type CategoryListItem = Category & { brand_count: number; product_count: number };
export type BrandListItem = Brand & { product_count: number };
export type BatchView = Batch & { days_left: number; state: BatchState };
export type WatchRow = BatchView & {
  product_name: string;
  product_image: string;
  brand_id: string;
  brand_name: string;
  category_id: string;
  category_name: string;
};
export type ProductListItem = Product & { stock: number; next_expiry: string | null };

function with_state(batch: Batch): BatchView {
  const days_left = days_between(today_iso(), batch.expires_on);
  return { ...batch, days_left, state: batch_state(days_left) };
}

export function list_categories(): CategoryListItem[] {
  return all(
    `SELECT c.id, c.name, c.description, c.image_url,
       (SELECT COUNT(*) FROM brands b WHERE b.category_id = c.id) AS brand_count,
       (SELECT COUNT(*) FROM products p JOIN brands b ON b.id = p.brand_id WHERE b.category_id = c.id) AS product_count
     FROM categories c ORDER BY c.name COLLATE NOCASE`,
  );
}

export function get_category(id: string): Category | undefined {
  return one(`SELECT ${category_cols} FROM categories WHERE id = ?`, id);
}

export function find_category_by_name(name: string): Category | undefined {
  return one(`SELECT ${category_cols} FROM categories WHERE name = ?`, name);
}

export function insert_category(c: Category): void {
  exec(`INSERT INTO categories (${category_cols}) VALUES (?, ?, ?, ?)`, c.id, c.name, c.description, c.image_url);
}

export function update_category(id: string, f: Omit<Category, 'id'>): void {
  exec('UPDATE categories SET name = ?, description = ?, image_url = ? WHERE id = ?', f.name, f.description, f.image_url, id);
}

export function delete_category(id: string): void {
  exec('DELETE FROM categories WHERE id = ?', id);
}

export function list_brands_in_category(category_id: string): BrandListItem[] {
  return all(
    `SELECT b.${brand_cols.split(', ').join(', b.')},
       (SELECT COUNT(*) FROM products p WHERE p.brand_id = b.id) AS product_count
     FROM brands b WHERE b.category_id = ? ORDER BY b.name COLLATE NOCASE`,
    category_id,
  );
}

export function get_brand(id: string): Brand | undefined {
  return one(`SELECT ${brand_cols} FROM brands WHERE id = ?`, id);
}

export function find_brand_by_name(category_id: string, name: string): Brand | undefined {
  return one(`SELECT ${brand_cols} FROM brands WHERE category_id = ? AND name = ?`, category_id, name);
}

export function insert_brand(b: Brand): void {
  exec(`INSERT INTO brands (${brand_cols}) VALUES (?, ?, ?, ?, ?, ?, ?)`, b.id, b.category_id, b.name, b.origin, b.founded_year, b.description, b.image_url);
}

export function update_brand(id: string, f: Omit<Brand, 'id'>): void {
  exec(
    'UPDATE brands SET category_id = ?, name = ?, origin = ?, founded_year = ?, description = ?, image_url = ? WHERE id = ?',
    f.category_id, f.name, f.origin, f.founded_year, f.description, f.image_url, id,
  );
}

export function delete_brand(id: string): void {
  exec('DELETE FROM brands WHERE id = ?', id);
}

const product_list_sql = `SELECT ${product_cols.split(', ').map((c) => `p.${c}`).join(', ')},
    COALESCE((SELECT SUM(quantity) FROM batches x WHERE x.product_id = p.id AND x.expires_on >= ?), 0) AS stock,
    (SELECT MIN(expires_on) FROM batches x WHERE x.product_id = p.id AND x.expires_on >= ? AND x.quantity > 0) AS next_expiry
  FROM products p`;

export function list_products_of_brand(brand_id: string): ProductListItem[] {
  const t = today_iso();
  return all(`${product_list_sql} WHERE p.brand_id = ? ORDER BY p.name COLLATE NOCASE`, t, t, brand_id);
}

export function get_product(id: string): Product | undefined {
  return one(`SELECT ${product_cols} FROM products WHERE id = ?`, id);
}

export function find_product_by_name(brand_id: string, name: string): Product | undefined {
  return one(`SELECT ${product_cols} FROM products WHERE brand_id = ? AND name = ?`, brand_id, name);
}

const product_fields = (p: Product) => [
  p.brand_id, p.name, p.sku, p.form, p.pack_size_g, p.price_php, p.storage_temp_c, p.shelf_life_days, p.allergens,
  p.ingredients, p.calories_kcal, p.protein_g, p.fat_g, p.carbs_g, p.origin, p.description, p.image_url,
];

export function insert_product(p: Product): void {
  exec(`INSERT INTO products (${product_cols}) VALUES (?, ${product_fields(p).map(() => '?').join(', ')})`, p.id, ...product_fields(p));
}

export function update_product(id: string, f: Omit<Product, 'id'>): void {
  exec(
    `UPDATE products SET brand_id = ?, name = ?, sku = ?, form = ?, pack_size_g = ?, price_php = ?, storage_temp_c = ?, shelf_life_days = ?,
       allergens = ?, ingredients = ?, calories_kcal = ?, protein_g = ?, fat_g = ?, carbs_g = ?, origin = ?, description = ?, image_url = ? WHERE id = ?`,
    ...product_fields({ id, ...f }), id,
  );
}

export function delete_product(id: string): void {
  exec('DELETE FROM products WHERE id = ?', id);
}

export function list_batches_of_product(product_id: string): BatchView[] {
  return all<Batch>(`SELECT ${batch_cols} FROM batches WHERE product_id = ? ORDER BY expires_on`, product_id).map(with_state);
}

export function get_batch(id: string): Batch | undefined {
  return one(`SELECT ${batch_cols} FROM batches WHERE id = ?`, id);
}

export function find_batch_by_lot(product_id: string, lot_code: string): Batch | undefined {
  return one(`SELECT ${batch_cols} FROM batches WHERE product_id = ? AND lot_code = ?`, product_id, lot_code);
}

export function insert_batch(b: Batch): void {
  exec(`INSERT INTO batches (${batch_cols}) VALUES (?, ?, ?, ?, ?, ?, ?)`, b.id, b.product_id, b.lot_code, b.received_on, b.expires_on, b.quantity, b.location);
}

export function update_batch(id: string, f: Omit<Batch, 'id' | 'product_id'>): void {
  exec('UPDATE batches SET lot_code = ?, received_on = ?, expires_on = ?, quantity = ?, location = ? WHERE id = ?', f.lot_code, f.received_on, f.expires_on, f.quantity, f.location, id);
}

export function delete_batch(id: string): void {
  exec('DELETE FROM batches WHERE id = ?', id);
}

export function expiry_watch(category_id: string | null, window_days: number = expiring_days): WatchRow[] {
  const limit = add_days(today_iso(), window_days);
  const rows = all<Batch & Omit<WatchRow, keyof BatchView>>(
    `SELECT x.id, x.product_id, x.lot_code, x.received_on, x.expires_on, x.quantity, x.location,
       p.name AS product_name, p.image_url AS product_image, b.id AS brand_id, b.name AS brand_name,
       c.id AS category_id, c.name AS category_name
     FROM batches x JOIN products p ON p.id = x.product_id JOIN brands b ON b.id = p.brand_id JOIN categories c ON c.id = b.category_id
     WHERE x.quantity > 0 AND x.expires_on <= ? ${category_id ? 'AND c.id = ?' : ''}
     ORDER BY x.expires_on, p.name COLLATE NOCASE`,
    ...(category_id ? [limit, category_id] : [limit]),
  );
  return rows.map((r) => ({ ...r, ...with_state(r) }));
}

export interface SearchOptions {
  query: string;
  type: 'all' | 'categories' | 'brands' | 'products';
  category_id: string | null;
  limit: number;
}

export function like_pattern(query: string): string {
  return `%${query.replace(/[\\%_]/g, (m) => `\\${m}`)}%`;
}

export function search_all(o: SearchOptions) {
  const pattern = like_pattern(o.query);
  const want = (t: SearchOptions['type']) => o.type === 'all' || o.type === t;
  const t = today_iso();
  const categories = want('categories') && !o.category_id
    ? all<Category>(`SELECT ${category_cols} FROM categories WHERE name LIKE ? ESCAPE '\\' OR description LIKE ? ESCAPE '\\' ORDER BY name COLLATE NOCASE LIMIT ?`, pattern, pattern, o.limit)
    : [];
  const brands = want('brands')
    ? all<Brand & { category_name: string }>(
        `SELECT b.${brand_cols.split(', ').join(', b.')}, c.name AS category_name FROM brands b JOIN categories c ON c.id = b.category_id
         WHERE (b.name LIKE ? ESCAPE '\\' OR b.origin LIKE ? ESCAPE '\\') ${o.category_id ? 'AND c.id = ?' : ''} ORDER BY b.name COLLATE NOCASE LIMIT ?`,
        ...(o.category_id ? [pattern, pattern, o.category_id, o.limit] : [pattern, pattern, o.limit]),
      )
    : [];
  const products = want('products')
    ? all<ProductListItem & { brand_name: string; category_id: string; category_name: string }>(
        `SELECT ${product_cols.split(', ').map((c) => `p.${c}`).join(', ')}, b.name AS brand_name, c.id AS category_id, c.name AS category_name,
           COALESCE((SELECT SUM(quantity) FROM batches x WHERE x.product_id = p.id AND x.expires_on >= ?), 0) AS stock,
           (SELECT MIN(expires_on) FROM batches x WHERE x.product_id = p.id AND x.expires_on >= ? AND x.quantity > 0) AS next_expiry
         FROM products p JOIN brands b ON b.id = p.brand_id JOIN categories c ON c.id = b.category_id
         WHERE (p.name LIKE ? ESCAPE '\\' OR p.sku LIKE ? ESCAPE '\\' OR p.form LIKE ? ESCAPE '\\' OR p.ingredients LIKE ? ESCAPE '\\' OR b.name LIKE ? ESCAPE '\\')
         ${o.category_id ? 'AND c.id = ?' : ''} ORDER BY p.name COLLATE NOCASE LIMIT ?`,
        ...(o.category_id ? [t, t, pattern, pattern, pattern, pattern, pattern, o.category_id, o.limit] : [t, t, pattern, pattern, pattern, pattern, pattern, o.limit]),
      )
    : [];
  return { categories, brands, products };
}

export function list_users(): PublicUser[] {
  return all('SELECT id, email, name, avatar_url, role, created_at FROM users ORDER BY created_at, email');
}

export function find_user_by_email(email: string): User | undefined {
  return one('SELECT id, email, name, avatar_url, password_hash, role, created_at FROM users WHERE email = ?', email);
}

export function find_user_by_id(id: string): User | undefined {
  return one('SELECT id, email, name, avatar_url, password_hash, role, created_at FROM users WHERE id = ?', id);
}

export function insert_user(user: User): void {
  exec(
    'INSERT INTO users (id, email, name, avatar_url, password_hash, role, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)',
    user.id,
    user.email,
    user.name ?? '',
    user.avatar_url ?? '',
    user.password_hash,
    user.role,
    user.created_at,
  );
}

export function update_user_info(id: string, name: string, email: string): void {
  exec('UPDATE users SET name = ?, email = ? WHERE id = ?', name, email, id);
}

export function set_user_avatar(id: string, avatar_url: string): void {
  exec('UPDATE users SET avatar_url = ? WHERE id = ?', avatar_url, id);
}

export function set_user_password(id: string, password_hash: string): void {
  exec('UPDATE users SET password_hash = ? WHERE id = ?', password_hash, id);
}

export function set_user_role(id: string, role: string): void {
  exec('UPDATE users SET role = ? WHERE id = ?', role, id);
}

export function delete_user(id: string): void {
  exec('DELETE FROM users WHERE id = ?', id);
}

export function count_admins(): number {
  return one<{ total: number }>("SELECT COUNT(*) AS total FROM users WHERE role = 'admin'")?.total ?? 0;
}

export function count_rows(table: 'categories' | 'brands' | 'products' | 'batches' | 'users'): number {
  return one<{ total: number }>(`SELECT COUNT(*) AS total FROM ${table}`)?.total ?? 0;
}
