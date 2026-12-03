import { env } from "../config/env.js";
import { db, get_all, get_one, run } from "./connection.js";
import { catalog, pack_label, product_label } from "./seed_data/catalog.js";
import { add_node, add_user, ensure_admin, ensure_root, guard_production, iso_offset } from "./seed_core.js";
import { build_summary } from "../services/summary_service.js";
import { now_iso } from "../utils/helpers.js";

guard_production("seed:info");

const SAMPLE_SUMMARIES: { title: string; note: string; days_old: number; picks: [string, string, string, number][] }[] = [
  {
    title: "Weekend Family Meal",
    note: "Crispy sides and dessert for Saturday dinner.",
    days_old: 6,
    picks: [
      ["Arctic Farms", "Original", "Chicken Nuggets", 500],
      ["Cool Harvest", "Straight Cut", "French Fries", 750],
      ["Frostline Garden", "Garden Mix", "Mixed Vegetables", 500],
      ["Iceberg Treats", "Vanilla Bean", "Ice Cream", 900],
    ],
  },
  {
    title: "Seafood Night",
    note: "Quick weeknight seafood plan.",
    days_old: 2,
    picks: [
      ["Northern Catch", "Salmon", "Fish Fillets", 300],
      ["Polar Select", "Garlic Butter", "Peeled Shrimp", 300],
      ["Frostline Garden", "Golden Kernels", "Sweet Corn", 500],
    ],
  },
];

const load = db.transaction((): boolean => {
  ensure_admin();
  const root = ensure_root();
  if (get_one("SELECT id FROM nodes WHERE level = 2 LIMIT 1")) return false;

  catalog.forEach((category, category_index) => {
    const category_id = add_node(root, 2, category.name, category.description, category.icon, category_index + 1);
    category.subcategories.forEach((sub, sub_index) => {
      const sub_id = add_node(category_id, 3, sub.name, sub.description, null, sub_index + 1);
      sub.types.forEach((type, type_index) => {
        const type_id = add_node(sub_id, 4, type.name, type.description, null, type_index + 1);
        type.brands.forEach((brand, brand_index) => {
          const brand_id = add_node(type_id, 5, brand.name, `${brand.name} ${type.name.toLowerCase()}.`, null, brand_index + 1);
          brand.variants.forEach((variant, variant_index) => {
            const variant_id = add_node(brand_id, 6, variant.name, variant.description, null, variant_index + 1);
            variant.packs.forEach((grams, pack_index) => {
              const pack_id = add_node(variant_id, 7, pack_label(grams), variant.description, null, pack_index + 1);
              const [kcal, protein, fat, carbs, sodium] = variant.per100;
              run(
                `INSERT INTO products (node_id, product_name, price, net_weight_g, serving_size_g, storage_temp_c, shelf_life_months, cook_method, cook_minutes,
                   calories_100, protein_100, fat_100, carbs_100, sodium_100, allergens, ingredients, origin, updated_at)
                 VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
                pack_id,
                product_label(brand.name, variant.name, type.name, grams),
                Math.max(1, Math.round((variant.price_kg * grams) / 1000)),
                grams,
                variant.serving,
                variant.temp ?? -18,
                variant.shelf,
                variant.cook,
                variant.minutes,
                kcal,
                protein,
                fat,
                carbs,
                sodium,
                JSON.stringify(variant.allergens),
                variant.ingredients,
                variant.origin,
                now_iso(),
              );
            });
          });
        });
      });
    });
  });

  const user_id = add_user("Ana", "Cruz", "user@local.com", "user", 14, env.seed_password);
  for (const sample of SAMPLE_SUMMARIES) {
    const ids = sample.picks.map(([brand, variant, type, grams]) => {
      const found = get_one<{ node_id: number }>("SELECT node_id FROM products WHERE product_name = ?", product_label(brand, variant, type, grams));
      if (!found) throw new Error(`sample product missing: ${brand} ${variant} ${type} ${grams}`);
      return found.node_id;
    });
    const result = build_summary(ids);
    run(
      "INSERT INTO summaries (user_id, title, note, item_ids, snapshot, item_count, total_price, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)",
      user_id,
      sample.title,
      sample.note,
      JSON.stringify(ids),
      JSON.stringify(result),
      result.totals.count,
      result.totals.total_price,
      iso_offset(-sample.days_old),
    );
  }
  return true;
});

const loaded = load();
const count = (sql: string) => get_one<{ c: number }>(sql)?.c ?? 0;

if (!loaded) {
  console.log("the frozen food catalog is already loaded.");
  console.log("run npm run seed:reset and npm run seed first if you want a clean start.");
  process.exit(0);
}

console.log("seed:info complete: the frozen food catalog was added to the database.");
console.log(`  categories: ${count("SELECT COUNT(*) AS c FROM nodes WHERE level = 2")}`);
console.log(`  tree items: ${count("SELECT COUNT(*) AS c FROM nodes")}`);
console.log(`  products: ${count("SELECT COUNT(*) AS c FROM products")}`);
console.log(`  saved summaries: ${count("SELECT COUNT(*) AS c FROM summaries")}`);
console.log("");
console.log(`admin: ${env.admin_email} / ${env.admin_password}`);
console.log(`every other account uses the password: ${env.seed_password}`);
for (const user of get_all<{ role: string; email: string }>("SELECT role, email FROM users WHERE role != 'admin' ORDER BY id"))
  console.log(`  ${user.role.padEnd(8)} ${user.email}`);
