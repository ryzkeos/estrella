import { load_node_map, load_products, path_names } from "./tree_service.js";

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

const round1 = (value: number) => Math.round(value * 10) / 10;

function weight_label(grams: number): string {
  if (grams < 1000) return `${grams} g`;
  return `${(grams / 1000).toFixed(2).replace(/\.?0+$/, "")} kg`;
}

function money(value: number): string {
  return `PHP ${value.toLocaleString("en-PH", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}

function build_text(totals: SummaryTotals, categories: { name: string; count: number }[]): string {
  if (totals.count === 0) return "No products are selected yet.";
  const parts: string[] = [];
  parts.push(
    `Your selection has ${totals.count} frozen ${totals.count === 1 ? "product" : "products"} from ${totals.category_count} ${totals.category_count === 1 ? "category" : "categories"} (${categories.map((item) => item.name).join(", ")}), weighing ${weight_label(totals.total_weight_g)} in total and costing ${money(totals.total_price)}.`,
  );
  parts.push(
    `Together the packs hold about ${Math.round(totals.total_calories).toLocaleString("en-US")} kcal, with ${round1(totals.total_protein_g)} g of protein, ${round1(totals.total_fat_g)} g of fat and ${round1(totals.total_carbs_g)} g of carbohydrates.`,
  );
  if (totals.coldest_storage_c !== null && totals.shortest_shelf_life_months !== null)
    parts.push(
      `Keep everything at ${totals.coldest_storage_c} C or colder. The shortest shelf life is ${totals.shortest_shelf_life_months} ${totals.shortest_shelf_life_months === 1 ? "month" : "months"}.`,
    );
  parts.push(totals.allergens.length > 0 ? `Allergens to watch: ${totals.allergens.join(", ")}.` : "No allergens are listed for these products.");
  if (totals.longest_cook_minutes) parts.push(`The longest cooking time is ${totals.longest_cook_minutes} minutes.`);
  return parts.join(" ");
}

export function build_summary(ids: number[]): SummaryResult {
  const unique = [...new Set(ids)];
  const map = load_node_map();
  const products = new Map(load_products(unique).map((product) => [product.id, product]));
  const items: SummaryItem[] = [];
  for (const id of unique) {
    const product = products.get(id);
    const node = map.get(id);
    if (!product || !node) continue;
    const path = path_names(map, id);
    const servings = product.net_weight_g / product.serving_size_g;
    items.push({
      id,
      name: product.product_name,
      path: path.slice(0, -1),
      category: path[0] ?? "",
      pack: node.name,
      net_weight_g: product.net_weight_g,
      price: product.price,
      serving_size_g: product.serving_size_g,
      servings_per_pack: round1(servings),
      calories_per_serving: Math.round((product.calories_100 * product.serving_size_g) / 100),
      calories_per_pack: Math.round((product.calories_100 * product.net_weight_g) / 100),
      storage_temp_c: product.storage_temp_c,
      shelf_life_months: product.shelf_life_months,
      cook_method: product.cook_method,
      cook_minutes: product.cook_minutes,
      allergens: product.allergens,
    });
  }
  const category_counts = new Map<string, number>();
  for (const item of items) category_counts.set(item.category, (category_counts.get(item.category) ?? 0) + 1);
  const categories = [...category_counts].map(([name, count]) => ({ name, count }));
  const per_pack = (id: number, key: "protein_100" | "fat_100" | "carbs_100" | "sodium_100") => {
    const product = products.get(id);
    return product ? (product[key] * product.net_weight_g) / 100 : 0;
  };
  const cook = items.map((item) => item.cook_minutes ?? 0);
  const totals: SummaryTotals = {
    count: items.length,
    category_count: categories.length,
    total_weight_g: items.reduce((sum, item) => sum + item.net_weight_g, 0),
    total_price: Math.round(items.reduce((sum, item) => sum + item.price, 0) * 100) / 100,
    total_calories: items.reduce((sum, item) => sum + item.calories_per_pack, 0),
    total_protein_g: items.reduce((sum, item) => sum + per_pack(item.id, "protein_100"), 0),
    total_fat_g: items.reduce((sum, item) => sum + per_pack(item.id, "fat_100"), 0),
    total_carbs_g: items.reduce((sum, item) => sum + per_pack(item.id, "carbs_100"), 0),
    total_sodium_mg: Math.round(items.reduce((sum, item) => sum + per_pack(item.id, "sodium_100"), 0)),
    shortest_shelf_life_months: items.length ? Math.min(...items.map((item) => item.shelf_life_months)) : null,
    coldest_storage_c: items.length ? Math.min(...items.map((item) => item.storage_temp_c)) : null,
    longest_cook_minutes: items.length && Math.max(...cook) > 0 ? Math.max(...cook) : null,
    allergens: [...new Set(items.flatMap((item) => item.allergens))].sort(),
  };
  totals.total_protein_g = round1(totals.total_protein_g);
  totals.total_fat_g = round1(totals.total_fat_g);
  totals.total_carbs_g = round1(totals.total_carbs_g);
  return { items, totals, categories, text: build_text(totals, categories) };
}
