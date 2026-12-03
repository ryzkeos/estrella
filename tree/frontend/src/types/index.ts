export type Role = "admin" | "user";

export interface User {
  id: number;
  first_name: string;
  last_name: string;
  email: string;
  role: Role;
  status: "active" | "inactive";
  created_at: string;
  last_login_at: string | null;
  avatar_version: string | null;
}

export interface UserRow extends User {
  summaries_count: number;
}

export interface Product {
  id: number;
  product_name: string;
  price: number;
  net_weight_g: number;
  serving_size_g: number;
  storage_temp_c: number;
  shelf_life_months: number;
  cook_method: string | null;
  cook_minutes: number | null;
  calories_100: number;
  protein_100: number;
  fat_100: number;
  carbs_100: number;
  sodium_100: number;
  allergens: string[];
  ingredients: string | null;
  origin: string | null;
}

export interface TreeNode {
  id: number;
  parent_id: number | null;
  level: number;
  name: string;
  description: string | null;
  icon: string | null;
  position: number;
  product_count: number;
  product: Product | null;
}

export interface LevelInfo {
  level: number;
  label: string;
}

export interface SummaryItem {
  id: number;
  name: string;
  path: string[];
  category: string;
  pack: string;
  net_weight_g: number;
  price: number;
  serving_size_g: number;
  servings_per_pack: number;
  calories_per_serving: number;
  calories_per_pack: number;
  storage_temp_c: number;
  shelf_life_months: number;
  cook_method: string | null;
  cook_minutes: number | null;
  allergens: string[];
}

export interface SummaryTotals {
  count: number;
  category_count: number;
  total_weight_g: number;
  total_price: number;
  total_calories: number;
  total_protein_g: number;
  total_fat_g: number;
  total_carbs_g: number;
  total_sodium_mg: number;
  shortest_shelf_life_months: number | null;
  coldest_storage_c: number | null;
  longest_cook_minutes: number | null;
  allergens: string[];
}

export interface SummaryResult {
  items: SummaryItem[];
  totals: SummaryTotals;
  categories: { name: string; count: number }[];
  text: string;
}

export interface SavedSummaryRow {
  id: number;
  title: string;
  note: string | null;
  item_count: number;
  total_price: number;
  created_at: string;
  categories: string[];
}

export interface SavedSummary {
  id: number;
  title: string;
  note: string | null;
  created_at: string;
  product_ids: number[];
  result: SummaryResult;
}

export interface ProductPayload {
  product_name: string;
  price: number;
  net_weight_g: number;
  serving_size_g: number;
  storage_temp_c: number;
  shelf_life_months: number;
  cook_method: string;
  cook_minutes: number | null;
  calories_100: number;
  protein_100: number;
  fat_100: number;
  carbs_100: number;
  sodium_100: number;
  allergens: string[];
  ingredients: string;
  origin: string;
}

export interface NodePayload {
  name: string;
  description: string;
  icon?: string | null;
  product?: ProductPayload;
}

export interface AdminStats {
  stats: { products: number; categories: number; nodes: number; users: number; summaries: number };
  levels: { level: number; label: string; count: number }[];
  top_products: { id: number; name: string; saves: number }[];
}

export interface Page<T> {
  items: T[];
  total: number;
  page: number;
  size: number;
}

export interface LogRow {
  id: number;
  action: string;
  entity_type: string | null;
  entity_id: number | null;
  details: string | null;
  created_at: string;
  first_name: string | null;
  last_name: string | null;
  role: Role | null;
}
