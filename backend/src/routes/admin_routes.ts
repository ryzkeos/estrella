import { randomUUID } from 'node:crypto';
import { HttpError, send_empty, send_json, type Body } from '../http_utils.js';
import { get_batch_or_404, get_brand_or_404, get_category_or_404, get_product_or_404 } from '../lookup.js';
import {
  delete_batch,
  delete_brand,
  delete_category,
  delete_product,
  find_batch_by_lot,
  find_brand_by_name,
  find_category_by_name,
  find_product_by_name,
  insert_batch,
  insert_brand,
  insert_category,
  insert_product,
  update_batch,
  update_brand,
  update_category,
  update_product,
} from '../queries.js';
import type { Router } from '../router.js';
import type { Batch, Brand, Category, Product } from '../types.js';
import { opt_image, opt_int, opt_text, req_date, req_int, req_text } from '../validate.js';

const admin = { admin: true };

function parse_category_fields(body: Body): Omit<Category, 'id'> {
  return {
    name: req_text(body, 'name', 80),
    description: opt_text(body, 'description', 1000),
    image_url: opt_image(body, 'image_url'),
  };
}

function parse_brand_fields(body: Body): Omit<Brand, 'id'> {
  const category = get_category_or_404(req_text(body, 'category_id', 64));
  return {
    category_id: category.id,
    name: req_text(body, 'name', 120),
    origin: opt_text(body, 'origin', 120),
    founded_year: opt_int(body, 'founded_year', 1800, 3000),
    description: opt_text(body, 'description', 4000),
    image_url: opt_image(body, 'image_url'),
  };
}

function parse_product_fields(body: Body): Omit<Product, 'id'> {
  const brand = get_brand_or_404(req_text(body, 'brand_id', 64));
  return {
    brand_id: brand.id,
    name: req_text(body, 'name', 160),
    sku: opt_text(body, 'sku', 40),
    form: opt_text(body, 'form', 60),
    pack_size_g: opt_int(body, 'pack_size_g', 1, 100000),
    price_php: opt_int(body, 'price_php', 0, 1000000),
    storage_temp_c: opt_int(body, 'storage_temp_c', -60, 10) ?? -18,
    shelf_life_days: opt_int(body, 'shelf_life_days', 1, 3650),
    allergens: opt_text(body, 'allergens', 200),
    ingredients: opt_text(body, 'ingredients', 2000),
    calories_kcal: opt_int(body, 'calories_kcal', 0, 5000),
    protein_g: opt_int(body, 'protein_g', 0, 1000),
    fat_g: opt_int(body, 'fat_g', 0, 1000),
    carbs_g: opt_int(body, 'carbs_g', 0, 1000),
    origin: opt_text(body, 'origin', 120),
    description: opt_text(body, 'description', 4000),
    image_url: opt_image(body, 'image_url'),
  };
}

function parse_batch_fields(body: Body): Omit<Batch, 'id' | 'product_id'> {
  const received_on = req_date(body, 'received_on');
  const expires_on = req_date(body, 'expires_on');
  if (expires_on < received_on) throw new HttpError(400, 'expires_on cannot be before received_on');
  return {
    lot_code: req_text(body, 'lot_code', 40),
    received_on,
    expires_on,
    quantity: req_int(body, 'quantity', 0, 1000000),
    location: opt_text(body, 'location', 80),
  };
}

export function register_admin_routes(router: Router): void {
  router.add('POST', '/api/categories', async ({ res, body }) => {
    const fields = parse_category_fields(body);
    if (find_category_by_name(fields.name)) throw new HttpError(409, 'a category with that name already exists');
    const category: Category = { id: randomUUID(), ...fields };
    insert_category(category);
    send_json(res, 201, category);
  }, admin);

  router.add('PUT', '/api/categories/:id', async ({ res, params, body }) => {
    const category = get_category_or_404(params.id!);
    const fields = parse_category_fields(body);
    const existing = find_category_by_name(fields.name);
    if (existing && existing.id !== category.id) throw new HttpError(409, 'a category with that name already exists');
    update_category(category.id, fields);
    send_json(res, 200, { ...category, ...fields });
  }, admin);

  router.add('DELETE', '/api/categories/:id', async ({ res, params }) => {
    delete_category(get_category_or_404(params.id!).id);
    send_empty(res);
  }, admin);

  router.add('POST', '/api/brands', async ({ res, body }) => {
    const fields = parse_brand_fields(body);
    if (find_brand_by_name(fields.category_id, fields.name)) throw new HttpError(409, 'this category already has a brand with that name');
    const brand: Brand = { id: randomUUID(), ...fields };
    insert_brand(brand);
    send_json(res, 201, brand);
  }, admin);

  router.add('PUT', '/api/brands/:id', async ({ res, params, body }) => {
    const brand = get_brand_or_404(params.id!);
    const fields = parse_brand_fields(body);
    const existing = find_brand_by_name(fields.category_id, fields.name);
    if (existing && existing.id !== brand.id) throw new HttpError(409, 'this category already has a brand with that name');
    update_brand(brand.id, fields);
    send_json(res, 200, { ...brand, ...fields });
  }, admin);

  router.add('DELETE', '/api/brands/:id', async ({ res, params }) => {
    delete_brand(get_brand_or_404(params.id!).id);
    send_empty(res);
  }, admin);

  router.add('POST', '/api/products', async ({ res, body }) => {
    const fields = parse_product_fields(body);
    if (find_product_by_name(fields.brand_id, fields.name)) throw new HttpError(409, 'this brand already has a product with that name');
    const product: Product = { id: randomUUID(), ...fields };
    insert_product(product);
    send_json(res, 201, product);
  }, admin);

  router.add('PUT', '/api/products/:id', async ({ res, params, body }) => {
    const product = get_product_or_404(params.id!);
    const fields = parse_product_fields(body);
    const existing = find_product_by_name(fields.brand_id, fields.name);
    if (existing && existing.id !== product.id) throw new HttpError(409, 'this brand already has a product with that name');
    update_product(product.id, fields);
    send_json(res, 200, { ...product, ...fields });
  }, admin);

  router.add('DELETE', '/api/products/:id', async ({ res, params }) => {
    delete_product(get_product_or_404(params.id!).id);
    send_empty(res);
  }, admin);

  router.add('POST', '/api/batches', async ({ res, body }) => {
    const product = get_product_or_404(req_text(body, 'product_id', 64));
    const fields = parse_batch_fields(body);
    if (find_batch_by_lot(product.id, fields.lot_code)) throw new HttpError(409, 'this product already has a batch with that lot code');
    const batch: Batch = { id: randomUUID(), product_id: product.id, ...fields };
    insert_batch(batch);
    send_json(res, 201, batch);
  }, admin);

  router.add('PUT', '/api/batches/:id', async ({ res, params, body }) => {
    const batch = get_batch_or_404(params.id!);
    const fields = parse_batch_fields(body);
    const existing = find_batch_by_lot(batch.product_id, fields.lot_code);
    if (existing && existing.id !== batch.id) throw new HttpError(409, 'this product already has a batch with that lot code');
    update_batch(batch.id, fields);
    send_json(res, 200, { ...batch, ...fields });
  }, admin);

  router.add('DELETE', '/api/batches/:id', async ({ res, params }) => {
    delete_batch(get_batch_or_404(params.id!).id);
    send_empty(res);
  }, admin);
}
