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
}

export type UserRole = 'admin' | 'user';

export interface User {
  id: string;
  email: string;
  name: string;
  avatar_url: string;
  password_hash: string;
  role: UserRole;
  created_at: string;
}

export type PublicUser = Omit<User, 'password_hash'>;
