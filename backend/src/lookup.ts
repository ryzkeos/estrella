import { HttpError } from './http_utils.js';
import { get_batch, get_brand, get_category, get_product } from './queries.js';
import type { Batch, Brand, Category, Product } from './types.js';

export function get_category_or_404(id: string): Category {
  const category = get_category(id);
  if (!category) throw new HttpError(404, 'category not found');
  return category;
}

export function get_brand_or_404(id: string): Brand {
  const brand = get_brand(id);
  if (!brand) throw new HttpError(404, 'brand not found');
  return brand;
}

export function get_product_or_404(id: string): Product {
  const product = get_product(id);
  if (!product) throw new HttpError(404, 'product not found');
  return product;
}

export function get_batch_or_404(id: string): Batch {
  const batch = get_batch(id);
  if (!batch) throw new HttpError(404, 'batch not found');
  return batch;
}
