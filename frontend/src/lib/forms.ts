import { parse_temperature, parse_whole_number } from './format';
import type { Payload } from './api';
import type { Batch, Brand, Category, Product } from './types';

export type FieldType = 'text' | 'textarea' | 'url' | 'number' | 'select' | 'image';

export interface SelectOption {
  value: string;
  label: string;
}

export interface FieldDef {
  name: string;
  label: string;
  type: FieldType;
  required?: boolean;
  max_length?: number;
  rows?: number;
  options?: SelectOption[];
}

export type FormValues = Record<string, string>;

export const category_fields: FieldDef[] = [
  { name: 'name', label: 'Category Name', type: 'text', required: true, max_length: 80 },
  { name: 'description', label: 'Description', type: 'textarea', max_length: 1000, rows: 4 },
  { name: 'image_url', label: 'Image', type: 'image' },
];

export function category_initial(category: Category | null): FormValues {
  return { name: category?.name ?? '', description: category?.description ?? '', image_url: category?.image_url ?? '' };
}

export function category_payload(values: FormValues): Payload {
  return { name: values.name, description: values.description, image_url: values.image_url };
}

export const brand_fields: FieldDef[] = [
  { name: 'name', label: 'Brand Name', type: 'text', required: true, max_length: 120 },
  { name: 'origin', label: 'Origin', type: 'text', max_length: 120 },
  { name: 'founded_year', label: 'Founded Year', type: 'number', max_length: 4 },
  { name: 'description', label: 'Description', type: 'textarea', max_length: 4000, rows: 5 },
  { name: 'image_url', label: 'Brand Logo', type: 'image' },
];

export function brand_initial(brand: Brand | null): FormValues {
  return {
    name: brand?.name ?? '',
    origin: brand?.origin ?? '',
    founded_year: brand?.founded_year?.toString() ?? '',
    description: brand?.description ?? '',
    image_url: brand?.image_url ?? '',
  };
}

export function brand_payload(values: FormValues, category_id: string): Payload {
  return {
    category_id,
    name: values.name,
    origin: values.origin,
    founded_year: parse_whole_number(values.founded_year ?? '', 'founded year'),
    description: values.description,
    image_url: values.image_url,
  };
}

export function product_fields(brands: { id: string; name: string }[]): FieldDef[] {
  return [
    { name: 'name', label: 'Product Name', type: 'text', required: true, max_length: 160 },
    { name: 'brand_id', label: 'Brand', type: 'select', options: brands.map((brand) => ({ value: brand.id, label: brand.name })) },
    { name: 'sku', label: 'SKU', type: 'text', max_length: 40 },
    { name: 'form', label: 'Form', type: 'text', max_length: 60 },
    { name: 'pack_size_g', label: 'Pack Size (g)', type: 'number', max_length: 6 },
    { name: 'price_php', label: 'Price (PHP)', type: 'number', max_length: 7 },
    { name: 'storage_temp_c', label: 'Storage Temperature (C)', type: 'text', max_length: 3 },
    { name: 'shelf_life_days', label: 'Shelf Life (days)', type: 'number', max_length: 4 },
    { name: 'allergens', label: 'Allergens', type: 'text', max_length: 200 },
    { name: 'ingredients', label: 'Ingredients', type: 'textarea', max_length: 2000, rows: 3 },
    { name: 'calories_kcal', label: 'Calories (kcal per 100 g)', type: 'number', max_length: 4 },
    { name: 'protein_g', label: 'Protein (g per 100 g)', type: 'number', max_length: 4 },
    { name: 'fat_g', label: 'Fat (g per 100 g)', type: 'number', max_length: 4 },
    { name: 'carbs_g', label: 'Carbs (g per 100 g)', type: 'number', max_length: 4 },
    { name: 'origin', label: 'Origin', type: 'text', max_length: 120 },
    { name: 'description', label: 'Description', type: 'textarea', max_length: 4000, rows: 4 },
    { name: 'image_url', label: 'Photo', type: 'image' },
  ];
}

export function product_initial(product: Product | null, brand_id: string): FormValues {
  const text = (value: number | null | undefined) => value?.toString() ?? '';
  return {
    name: product?.name ?? '',
    brand_id: product?.brand_id ?? brand_id,
    sku: product?.sku ?? '',
    form: product?.form ?? '',
    pack_size_g: text(product?.pack_size_g),
    price_php: text(product?.price_php),
    storage_temp_c: product ? String(product.storage_temp_c) : '-18',
    shelf_life_days: text(product?.shelf_life_days),
    allergens: product?.allergens ?? '',
    ingredients: product?.ingredients ?? '',
    calories_kcal: text(product?.calories_kcal),
    protein_g: text(product?.protein_g),
    fat_g: text(product?.fat_g),
    carbs_g: text(product?.carbs_g),
    origin: product?.origin ?? '',
    description: product?.description ?? '',
    image_url: product?.image_url ?? '',
  };
}

export function product_payload(values: FormValues): Payload {
  const whole = (key: string, label: string) => parse_whole_number(values[key] ?? '', label);
  return {
    brand_id: values.brand_id,
    name: values.name,
    sku: values.sku,
    form: values.form,
    pack_size_g: whole('pack_size_g', 'pack size'),
    price_php: whole('price_php', 'price'),
    storage_temp_c: parse_temperature(values.storage_temp_c ?? '', 'storage temperature'),
    shelf_life_days: whole('shelf_life_days', 'shelf life'),
    allergens: values.allergens,
    ingredients: values.ingredients,
    calories_kcal: whole('calories_kcal', 'calories'),
    protein_g: whole('protein_g', 'protein'),
    fat_g: whole('fat_g', 'fat'),
    carbs_g: whole('carbs_g', 'carbs'),
    origin: values.origin,
    description: values.description,
    image_url: values.image_url,
  };
}

export const batch_fields: FieldDef[] = [
  { name: 'lot_code', label: 'Lot Code', type: 'text', required: true, max_length: 40 },
  { name: 'received_on', label: 'Received On (YYYY-MM-DD)', type: 'text', required: true, max_length: 10 },
  { name: 'expires_on', label: 'Expires On (YYYY-MM-DD)', type: 'text', required: true, max_length: 10 },
  { name: 'quantity', label: 'Quantity (packs)', type: 'number', required: true, max_length: 7 },
  { name: 'location', label: 'Freezer Location', type: 'text', max_length: 80 },
];

export function today_text(): string {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
}

export function batch_initial(batch: Batch | null): FormValues {
  return {
    lot_code: batch?.lot_code ?? '',
    received_on: batch?.received_on ?? today_text(),
    expires_on: batch?.expires_on ?? '',
    quantity: batch?.quantity?.toString() ?? '',
    location: batch?.location ?? '',
  };
}

export function batch_payload(values: FormValues, product_id: string): Payload {
  return {
    product_id,
    lot_code: values.lot_code,
    received_on: values.received_on,
    expires_on: values.expires_on,
    quantity: parse_whole_number(values.quantity ?? '', 'quantity'),
    location: values.location,
  };
}
