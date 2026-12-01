export interface Category {
  id: string;
  name: string;
  description: string;
  image_url: string;
}

export interface Brand {
  id: string;
  category_id: string;
  name: string;
  origin: string;
  founded_year: number | null;
  description: string;
  image_url: string;
}

export interface Product {
  id: string;
  brand_id: string;
  name: string;
  sku: string;
  form: string;
  pack_size_g: number | null;
  price_php: number | null;
  storage_temp_c: number;
  shelf_life_days: number | null;
  allergens: string;
  ingredients: string;
  calories_kcal: number | null;
  protein_g: number | null;
  fat_g: number | null;
  carbs_g: number | null;
  origin: string;
  description: string;
  image_url: string;
}

export type BatchState = 'fresh' | 'expiring' | 'expired';

export interface Batch {
  id: string;
  product_id: string;
  lot_code: string;
  received_on: string;
  expires_on: string;
  quantity: number;
  location: string;
  days_left: number;
  state: BatchState;
}

export interface WatchRow extends Batch {
  product_name: string;
  product_image: string;
  brand_id: string;
  brand_name: string;
  category_id: string;
  category_name: string;
}

export type CategoryListItem = Category & { brand_count: number; product_count: number };
export type BrandListItem = Brand & { product_count: number };
export type ProductListItem = Product & { stock: number; next_expiry: string | null };

export interface CategoryDetail {
  category: Category;
  brands: BrandListItem[];
  watch: WatchRow[];
}

export interface BrandDetail {
  brand: Brand;
  category: Category;
  brands: BrandListItem[];
  products: ProductListItem[];
}

export interface ProductDetail {
  product: Product;
  brand: Brand;
  category: Category;
  brands: BrandListItem[];
  batches: Batch[];
  siblings: ProductListItem[];
}

export interface WatchResult {
  days: number;
  rows: WatchRow[];
}

export interface SearchResults {
  query: string;
  categories: Category[];
  brands: (Brand & { category_name: string })[];
  products: (ProductListItem & { brand_name: string; category_id: string; category_name: string })[];
}

export type SearchType = 'categories' | 'brands' | 'products';

export type UserRole = 'admin' | 'user';

export interface AppUser {
  id: string;
  email: string;
  name: string;
  avatar_url: string;
  role: UserRole;
  created_at: string;
}
