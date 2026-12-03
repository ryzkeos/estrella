export const ROLES = ["admin", "user"] as const;
export type Role = (typeof ROLES)[number];

export const MAX_LEVEL = 7;

export const LEVEL_LABELS: Record<number, string> = {
  1: "All Frozen Foods",
  2: "Category",
  3: "Subcategory",
  4: "Product Type",
  5: "Brand",
  6: "Variant",
  7: "Pack Size",
};

export const CATEGORY_ICONS = ["snowflake", "meat", "fish", "leaf", "bowl", "ice_cream", "box"] as const;

export const ALLERGENS = ["Milk", "Eggs", "Fish", "Shellfish", "Soy", "Wheat", "Peanuts", "Tree Nuts", "Sesame"] as const;

export interface AuthUser {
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

export interface NodeRow {
  id: number;
  parent_id: number | null;
  level: number;
  name: string;
  description: string | null;
  icon: string | null;
  position: number;
  created_at: string;
  updated_at: string;
}
