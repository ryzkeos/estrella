import { HttpError, send_json } from '../http_utils.js';
import { get_brand_or_404, get_category_or_404, get_product_or_404 } from '../lookup.js';
import {
  expiry_watch,
  list_batches_of_product,
  list_brands_in_category,
  get_category,
  list_categories,
  list_products_of_brand,
} from '../queries.js';
import type { Router } from '../router.js';

export function register_public_routes(router: Router): void {
  router.add('GET', '/api/health', async ({ res }) => {
    send_json(res, 200, { status: 'ok' });
  });

  router.add('GET', '/api/categories', async ({ res }) => {
    send_json(res, 200, list_categories());
  });

  router.add('GET', '/api/categories/:id', async ({ res, params }) => {
    const category = get_category_or_404(params.id!);
    send_json(res, 200, {
      category,
      brands: list_brands_in_category(category.id),
      watch: expiry_watch(category.id).slice(0, 10),
    });
  });

  router.add('GET', '/api/brands/:id', async ({ res, params }) => {
    const brand = get_brand_or_404(params.id!);
    const category = get_category_or_404(brand.category_id);
    send_json(res, 200, {
      brand,
      category,
      brands: list_brands_in_category(category.id),
      products: list_products_of_brand(brand.id),
    });
  });

  router.add('GET', '/api/products/:id', async ({ res, params }) => {
    const product = get_product_or_404(params.id!);
    const brand = get_brand_or_404(product.brand_id);
    const category = get_category_or_404(brand.category_id);
    send_json(res, 200, {
      product,
      brand,
      category,
      brands: list_brands_in_category(category.id),
      batches: list_batches_of_product(product.id),
      siblings: list_products_of_brand(brand.id).filter((item) => item.id !== product.id),
    });
  });

  router.add('GET', '/api/expiry-watch', async ({ req, res }) => {
    const params = new URL(req.url ?? '/', 'http://localhost').searchParams;
    const category_id = params.get('category_id');
    if (category_id && !get_category(category_id)) throw new HttpError(404, 'category not found');
    const days = Number(params.get('days') ?? 30);
    if (!Number.isInteger(days) || days < 1 || days > 365) throw new HttpError(400, 'days must be a whole number between 1 and 365');
    send_json(res, 200, { days, rows: expiry_watch(category_id, days) });
  });
}
