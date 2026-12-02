import type { Accent, Layout, Slide, SlideBody } from './types';

export const layout_options: { value: Layout; label: string }[] = [
  { value: 'cover', label: 'Cover' },
  { value: 'product', label: 'Product' },
  { value: 'tips', label: 'Tips' },
  { value: 'note', label: 'Note' },
];

export const accent_options: { value: Accent; label: string }[] = [
  { value: 'ice', label: 'Ice Blue' },
  { value: 'berry', label: 'Berry' },
  { value: 'mint', label: 'Mint' },
  { value: 'citrus', label: 'Citrus' },
  { value: 'flame', label: 'Flame' },
  { value: 'slate', label: 'Slate' },
];

export interface SlideForm {
  layout: Layout;
  accent: Accent;
  title: string;
  subtitle: string;
  body: string;
  temperature_c: string;
  shelf_life_days: string;
  price_php: string;
}

export type FormErrors = Partial<Record<keyof SlideForm, string>>;

export const empty_form: SlideForm = {
  layout: 'product',
  accent: 'ice',
  title: '',
  subtitle: '',
  body: '',
  temperature_c: '-18',
  shelf_life_days: '',
  price_php: '',
};

export function form_from_slide(slide: Slide): SlideForm {
  return {
    layout: slide.layout,
    accent: slide.accent,
    title: slide.title,
    subtitle: slide.subtitle,
    body: slide.body,
    temperature_c: slide.temperature_c === null ? '' : String(slide.temperature_c),
    shelf_life_days: slide.shelf_life_days === null ? '' : String(slide.shelf_life_days),
    price_php: slide.price_php === null ? '' : String(slide.price_php),
  };
}

function check_number(text: string, label: string, min: number, max: number): string | null {
  const trimmed = text.trim();
  if (trimmed === '') return null;
  if (!/^-?\d+$/.test(trimmed)) return `${label} Must Be A Whole Number`;
  const value = Number(trimmed);
  return value < min || value > max ? `${label} Must Be Between ${min} And ${max}` : null;
}

export function validate_form(form: SlideForm): FormErrors {
  const errors: FormErrors = {};
  if (form.title.trim() === '') errors.title = 'Title Is Required';
  else if (form.title.trim().length > 80) errors.title = 'Title Must Be At Most 80 Characters';
  if (form.subtitle.trim().length > 120) errors.subtitle = 'Subtitle Must Be At Most 120 Characters';
  if (form.body.trim().length > 600) errors.body = 'Details Must Be At Most 600 Characters';
  if (form.layout === 'product') {
    const temperature = check_number(form.temperature_c, 'Temperature', -60, 30);
    if (temperature) errors.temperature_c = temperature;
    const shelf = check_number(form.shelf_life_days, 'Shelf Life', 1, 3650);
    if (shelf) errors.shelf_life_days = shelf;
    const price = check_number(form.price_php, 'Price', 0, 1_000_000);
    if (price) errors.price_php = price;
  }
  return errors;
}

function number_or_null(text: string): number | null {
  const trimmed = text.trim();
  return trimmed === '' ? null : Number(trimmed);
}

export function body_from_form(form: SlideForm): SlideBody {
  const is_product = form.layout === 'product';
  return {
    layout: form.layout,
    accent: form.accent,
    title: form.title.trim(),
    subtitle: form.subtitle.trim(),
    body: form.body.trim(),
    temperature_c: is_product ? number_or_null(form.temperature_c) : null,
    shelf_life_days: is_product ? number_or_null(form.shelf_life_days) : null,
    price_php: is_product ? number_or_null(form.price_php) : null,
  };
}

export function same_form(a: SlideForm, b: SlideForm): boolean {
  return (Object.keys(a) as (keyof SlideForm)[]).every((key) => a[key] === b[key]);
}

function safe_number(text: string): number | null {
  const trimmed = text.trim();
  if (!/^-?\d+$/.test(trimmed)) return null;
  return Number(trimmed);
}

export function preview_from_form(base: Slide, form: SlideForm): Slide {
  const is_product = form.layout === 'product';
  return {
    ...base,
    layout: form.layout,
    accent: form.accent,
    title: form.title.trim() || 'Untitled Slide',
    subtitle: form.subtitle.trim(),
    body: form.body.trim(),
    temperature_c: is_product ? safe_number(form.temperature_c) : null,
    shelf_life_days: is_product ? safe_number(form.shelf_life_days) : null,
    price_php: is_product ? safe_number(form.price_php) : null,
  };
}
