import { get_all } from "../db/connection.js";

export interface ProductDetail {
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

export interface NodeLite {
  id: number;
  parent_id: number | null;
  level: number;
  name: string;
}

interface ProductRow extends Omit<ProductDetail, "id" | "allergens"> {
  node_id: number;
  allergens: string;
}

export function parse_product(row: ProductRow): ProductDetail {
  const { node_id, allergens, ...rest } = row;
  return { id: node_id, ...rest, allergens: JSON.parse(allergens) as string[] };
}

export function load_node_map(): Map<number, NodeLite> {
  const rows = get_all<NodeLite>("SELECT id, parent_id, level, name FROM nodes");
  return new Map(rows.map((row) => [row.id, row]));
}

export function path_names(map: Map<number, NodeLite>, id: number): string[] {
  const names: string[] = [];
  let current = map.get(id);
  while (current) {
    if (current.level > 1) names.unshift(current.name);
    current = current.parent_id === null ? undefined : map.get(current.parent_id);
  }
  return names;
}

export function load_products(ids?: number[]): ProductDetail[] {
  const where = ids && ids.length > 0 ? `WHERE node_id IN (${ids.map(() => "?").join(", ")})` : "";
  return get_all<ProductRow>(`SELECT * FROM products ${where}`, ...(ids ?? [])).map(parse_product);
}
