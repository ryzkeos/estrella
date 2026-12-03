import type { Role } from "@/types";

export const APP_NAME = "Frost Path";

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

export const CATEGORY_ICONS: { value: string; label: string }[] = [
  { value: "snowflake", label: "Snowflake" },
  { value: "meat", label: "Meat" },
  { value: "fish", label: "Fish" },
  { value: "leaf", label: "Leaf" },
  { value: "bowl", label: "Bowl" },
  { value: "ice_cream", label: "Ice Cream" },
  { value: "box", label: "Box" },
];

export const ALLERGENS = ["Milk", "Eggs", "Fish", "Shellfish", "Soy", "Wheat", "Peanuts", "Tree Nuts", "Sesame"];

export const ROLE_LABEL: Record<Role, string> = {
  admin: "Admin",
  user: "User",
};

export const ACTION_LABEL: Record<string, string> = {
  login: "Log In",
  logout: "Log Out",
  signup: "Sign Up",
  node_create: "Item Added",
  node_update: "Item Edited",
  node_delete: "Item Deleted",
  summary_save: "Summary Saved",
  summary_delete: "Summary Deleted",
  user_create: "User Added",
  user_update: "User Updated",
  profile_update: "Profile Updated",
  password_change: "Password Changed",
  avatar_update: "Photo Changed",
  avatar_remove: "Photo Removed",
};

export const action_label = (action: string) => ACTION_LABEL[action] ?? action.replace(/_/g, " ");

export const PAGE_SIZE = 15;
export const SELECTION_LIMIT = 50;
