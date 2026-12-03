import { Router } from "express";
import { z } from "zod";
import { db, get_all, get_one, run } from "../db/connection.js";
import { require_role } from "../middleware/auth.js";
import { load_products } from "../services/tree_service.js";
import { ALLERGENS, CATEGORY_ICONS, LEVEL_LABELS, MAX_LEVEL, type AuthUser, type NodeRow } from "../types.js";
import { log_activity } from "../utils/activity.js";
import { AppError, forbidden } from "../utils/errors.js";
import { assert_found, int_param, now_iso } from "../utils/helpers.js";
import { optional_text, parse, text } from "../utils/validate.js";

export const tree_router = Router();

tree_router.get("/tree", (_req, res) => {
  const nodes = get_all<NodeRow>("SELECT * FROM nodes ORDER BY position, name COLLATE NOCASE");
  const products = new Map(load_products().map((product) => [product.id, product]));
  const counts = new Map<number, number>();
  for (const node of [...nodes].sort((a, b) => b.level - a.level)) {
    const own = (counts.get(node.id) ?? 0) + (products.has(node.id) ? 1 : 0);
    counts.set(node.id, own);
    if (node.parent_id !== null) counts.set(node.parent_id, (counts.get(node.parent_id) ?? 0) + own);
  }
  res.json({
    levels: Object.entries(LEVEL_LABELS).map(([level, label]) => ({ level: Number(level), label })),
    nodes: nodes.map((node) => ({
      id: node.id,
      parent_id: node.parent_id,
      level: node.level,
      name: node.name,
      description: node.description,
      icon: node.icon,
      position: node.position,
      product_count: counts.get(node.id) ?? 0,
      product: products.get(node.id) ?? null,
    })),
  });
});

const whole = (label: string, min: number, max: number) =>
  z
    .number(`${label} is required.`)
    .int(`${label} must be a whole number.`)
    .min(min, `${label} must be at least ${min}.`)
    .max(max, `${label} must be ${max} or less.`);

const decimal = (label: string, min: number, max: number) =>
  z.number(`${label} is required.`).min(min, `${label} must be at least ${min}.`).max(max, `${label} must be ${max} or less.`);

const product_schema = z.object({
  product_name: text("Product name", 140),
  price: decimal("Price", 0.01, 100000),
  net_weight_g: whole("Net weight", 1, 20000),
  serving_size_g: whole("Serving size", 1, 2000),
  storage_temp_c: whole("Storage temperature", -40, 10),
  shelf_life_months: whole("Shelf life", 1, 60),
  cook_method: optional_text("Cooking method", 80),
  cook_minutes: z.number().int("Cooking time must be a whole number.").min(0, "Cooking time must be 0 or more.").max(300, "Cooking time must be 300 or less.").nullish(),
  calories_100: decimal("Calories", 0, 900),
  protein_100: decimal("Protein", 0, 100),
  fat_100: decimal("Fat", 0, 100),
  carbs_100: decimal("Carbohydrates", 0, 100),
  sodium_100: decimal("Sodium", 0, 5000),
  allergens: z.array(z.enum(ALLERGENS)).max(ALLERGENS.length).default([]),
  ingredients: optional_text("Ingredients", 600),
  origin: optional_text("Origin", 80),
});

const create_schema = z.object({
  parent_id: z.number("Parent is required.").int().min(1, "Parent is required."),
  name: text("Name", 120),
  description: optional_text("Description", 500),
  icon: z.enum(CATEGORY_ICONS).nullish(),
  product: product_schema.optional(),
});

const update_schema = create_schema.omit({ parent_id: true });

type ProductInput = z.infer<typeof product_schema>;

function assert_unique_name(parent_id: number, name: string, ignore_id?: number) {
  const clash = get_one<{ id: number }>("SELECT id FROM nodes WHERE parent_id = ? AND name = ? COLLATE NOCASE AND id != ?", parent_id, name, ignore_id ?? 0);
  if (clash)
    throw new AppError(409, "name_taken", "An Item With This Name Already Exists Here.", {
      name: "An item with this name already exists here.",
    });
}

function write_product(node_id: number, product: ProductInput) {
  run(
    `INSERT INTO products (node_id, product_name, price, net_weight_g, serving_size_g, storage_temp_c, shelf_life_months, cook_method, cook_minutes,
       calories_100, protein_100, fat_100, carbs_100, sodium_100, allergens, ingredients, origin, updated_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
     ON CONFLICT (node_id) DO UPDATE SET product_name = excluded.product_name, price = excluded.price, net_weight_g = excluded.net_weight_g,
       serving_size_g = excluded.serving_size_g, storage_temp_c = excluded.storage_temp_c, shelf_life_months = excluded.shelf_life_months,
       cook_method = excluded.cook_method, cook_minutes = excluded.cook_minutes, calories_100 = excluded.calories_100,
       protein_100 = excluded.protein_100, fat_100 = excluded.fat_100, carbs_100 = excluded.carbs_100, sodium_100 = excluded.sodium_100,
       allergens = excluded.allergens, ingredients = excluded.ingredients, origin = excluded.origin, updated_at = excluded.updated_at`,
    node_id,
    product.product_name,
    product.price,
    product.net_weight_g,
    product.serving_size_g,
    product.storage_temp_c,
    product.shelf_life_months,
    product.cook_method,
    product.cook_minutes ?? null,
    product.calories_100,
    product.protein_100,
    product.fat_100,
    product.carbs_100,
    product.sodium_100,
    JSON.stringify([...new Set(product.allergens)]),
    product.ingredients,
    product.origin,
    now_iso(),
  );
}

function require_product(level: number, product: ProductInput | undefined): ProductInput | null {
  if (level !== MAX_LEVEL) return null;
  if (!product)
    throw new AppError(422, "validation_failed", "Check The Highlighted Fields And Try Again.", { product_name: "Add the product details." });
  return product;
}

const insert_node = db.transaction(
  (parent: NodeRow, body: z.infer<typeof create_schema>, product: ProductInput | null) => {
    const now = now_iso();
    const next = get_one<{ next: number }>("SELECT COALESCE(MAX(position), 0) + 1 AS next FROM nodes WHERE parent_id = ?", parent.id);
    const level = parent.level + 1;
    const result = run(
      "INSERT INTO nodes (parent_id, level, name, description, icon, position, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)",
      parent.id,
      level,
      body.name,
      body.description,
      level === 2 ? (body.icon ?? "snowflake") : null,
      next?.next ?? 1,
      now,
      now,
    );
    const id = Number(result.lastInsertRowid);
    if (product) write_product(id, product);
    return id;
  },
);

tree_router.post("/nodes", require_role("admin"), (req, res) => {
  const user = req.user as AuthUser;
  const body = parse(create_schema, req.body);
  const parent = assert_found(get_one<NodeRow>("SELECT * FROM nodes WHERE id = ?", body.parent_id), "Parent");
  if (parent.level >= MAX_LEVEL) throw new AppError(400, "bad_request", "Pack Sizes Are The Last Level And Cannot Have Items Below.");
  const product = require_product(parent.level + 1, body.product);
  assert_unique_name(parent.id, body.name);
  const id = insert_node(parent, body, product);
  log_activity(user.id, "node_create", "node", id, `${LEVEL_LABELS[parent.level + 1]}: ${body.name}`);
  res.status(201).json({ node: get_one<NodeRow>("SELECT * FROM nodes WHERE id = ?", id) });
});

const update_node = db.transaction((node: NodeRow, body: z.infer<typeof update_schema>, product: ProductInput | null) => {
  run(
    "UPDATE nodes SET name = ?, description = ?, icon = ?, updated_at = ? WHERE id = ?",
    body.name,
    body.description,
    node.level === 2 ? (body.icon ?? node.icon ?? "snowflake") : null,
    now_iso(),
    node.id,
  );
  if (product) write_product(node.id, product);
});

tree_router.patch("/nodes/:id", require_role("admin"), (req, res) => {
  const user = req.user as AuthUser;
  const id = int_param(req, "id");
  const node = assert_found(get_one<NodeRow>("SELECT * FROM nodes WHERE id = ?", id));
  if (node.level === 1) throw forbidden("The Root Item Cannot Be Changed.");
  const body = parse(update_schema, req.body);
  const product = require_product(node.level, body.product);
  assert_unique_name(node.parent_id as number, body.name, id);
  update_node(node, body, product);
  log_activity(user.id, "node_update", "node", id, body.name);
  res.json({ node: get_one<NodeRow>("SELECT * FROM nodes WHERE id = ?", id) });
});

tree_router.delete("/nodes/:id", require_role("admin"), (req, res) => {
  const user = req.user as AuthUser;
  const id = int_param(req, "id");
  const node = assert_found(get_one<NodeRow>("SELECT * FROM nodes WHERE id = ?", id));
  if (node.level === 1) throw forbidden("The Root Item Cannot Be Deleted.");
  const counts = get_one<{ total: number; products: number }>(
    `WITH RECURSIVE down(id) AS (
       SELECT id FROM nodes WHERE id = ?
       UNION ALL SELECT n.id FROM nodes n JOIN down d ON n.parent_id = d.id
     ) SELECT COUNT(*) AS total, (SELECT COUNT(*) FROM products WHERE node_id IN (SELECT id FROM down)) AS products FROM down`,
    id,
  );
  run("DELETE FROM nodes WHERE id = ?", id);
  log_activity(user.id, "node_delete", "node", id, `${LEVEL_LABELS[node.level]}: ${node.name} (${counts?.total ?? 1} items)`);
  res.json({ ok: true, removed: counts?.total ?? 1, products: counts?.products ?? 0 });
});
