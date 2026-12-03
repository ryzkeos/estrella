"use client";

import { useEffect, useState, type FormEvent } from "react";
import { Banner } from "@/components/common/banner";
import { Button } from "@/components/common/button";
import { Modal } from "@/components/common/modal";
import { Row } from "@/components/common/row";
import { SelectField } from "@/components/common/select_field";
import { TextField } from "@/components/common/text_field";
import { ToggleField } from "@/components/common/toggle_field";
import { ALLERGENS, CATEGORY_ICONS, LEVEL_LABELS, MAX_LEVEL } from "@/config/constants";
import { to_api_error } from "@/services/api_client";
import { tree_service } from "@/services/tree_service";
import { ancestors, type TreeIndex } from "@/shared/utils/tree_index";
import type { NodePayload, TreeNode } from "@/types";
import styles from "./node_form_modal.module.css";

interface NodeFormModalProps {
  open: boolean;
  mode: "create" | "edit";
  parent: TreeNode | null;
  node: TreeNode | null;
  index: TreeIndex;
  on_close: () => void;
  on_saved: (id: number, mode: "create" | "edit") => void;
}

const BLANK = {
  name: "",
  description: "",
  icon: "snowflake",
  product_name: "",
  price: "",
  net_weight_g: "",
  serving_size_g: "100",
  storage_temp_c: "-18",
  shelf_life_months: "12",
  cook_method: "",
  cook_minutes: "",
  calories_100: "",
  protein_100: "",
  fat_100: "",
  carbs_100: "",
  sodium_100: "",
  ingredients: "",
  origin: "",
};

type Values = typeof BLANK;

const number_or_nan = (value: string) => (value.trim() === "" ? Number.NaN : Number(value));

export function NodeFormModal({ open, mode, parent, node, index, on_close, on_saved }: NodeFormModalProps) {
  const level = mode === "create" ? (parent?.level ?? 1) + 1 : (node?.level ?? 2);
  const is_pack = level === MAX_LEVEL;
  const [values, set_values] = useState<Values>(BLANK);
  const [allergens, set_allergens] = useState<string[]>([]);
  const [errors, set_errors] = useState<Record<string, string>>({});
  const [form_error, set_form_error] = useState("");
  const [loading, set_loading] = useState(false);

  useEffect(() => {
    if (!open) return;
    set_errors({});
    set_form_error("");
    if (mode === "edit" && node) {
      const product = node.product;
      set_values({
        ...BLANK,
        name: node.name,
        description: node.description ?? "",
        icon: node.icon ?? "snowflake",
        ...(product
          ? {
              product_name: product.product_name,
              price: String(product.price),
              net_weight_g: String(product.net_weight_g),
              serving_size_g: String(product.serving_size_g),
              storage_temp_c: String(product.storage_temp_c),
              shelf_life_months: String(product.shelf_life_months),
              cook_method: product.cook_method ?? "",
              cook_minutes: product.cook_minutes === null ? "" : String(product.cook_minutes),
              calories_100: String(product.calories_100),
              protein_100: String(product.protein_100),
              fat_100: String(product.fat_100),
              carbs_100: String(product.carbs_100),
              sodium_100: String(product.sodium_100),
              ingredients: product.ingredients ?? "",
              origin: product.origin ?? "",
            }
          : {}),
      });
      set_allergens(product?.allergens ?? []);
    } else {
      const chain = parent ? ancestors(index, parent.id) : [];
      const base = chain.length >= 6 ? `${chain[4]?.name} ${chain[5]?.name} ${chain[3]?.name}` : "";
      set_values({ ...BLANK, product_name: base });
      set_allergens([]);
    }
  }, [open, mode, node, parent, index]);

  const change = (key: keyof Values) => (event: { target: { value: string } }) => set_values((current) => ({ ...current, [key]: event.target.value }));
  const err = (key: string) => errors[key] ?? errors[`product.${key}`];

  async function on_submit(event: FormEvent) {
    event.preventDefault();
    const next: Record<string, string> = {};
    if (!values.name.trim()) next.name = "Name is required.";
    if (is_pack && !values.product_name.trim()) next.product_name = "Product name is required.";
    set_errors(next);
    set_form_error("");
    if (Object.keys(next).length > 0) return;
    const payload: NodePayload = { name: values.name, description: values.description };
    if (level === 2) payload.icon = values.icon;
    if (is_pack) {
      payload.product = {
        product_name: values.product_name,
        price: number_or_nan(values.price),
        net_weight_g: number_or_nan(values.net_weight_g),
        serving_size_g: number_or_nan(values.serving_size_g),
        storage_temp_c: number_or_nan(values.storage_temp_c),
        shelf_life_months: number_or_nan(values.shelf_life_months),
        cook_method: values.cook_method,
        cook_minutes: values.cook_minutes.trim() === "" ? null : Number(values.cook_minutes),
        calories_100: number_or_nan(values.calories_100),
        protein_100: number_or_nan(values.protein_100),
        fat_100: number_or_nan(values.fat_100),
        carbs_100: number_or_nan(values.carbs_100),
        sodium_100: number_or_nan(values.sodium_100),
        allergens,
        ingredients: values.ingredients,
        origin: values.origin,
      };
    }
    set_loading(true);
    try {
      const result = mode === "create" && parent ? await tree_service.create(parent.id, payload) : await tree_service.update((node as TreeNode).id, payload);
      on_saved(result.node.id, mode);
    } catch (caught) {
      const failure = to_api_error(caught);
      set_errors(failure.fields);
      if (Object.keys(failure.fields).length === 0) set_form_error(failure.message);
    } finally {
      set_loading(false);
    }
  }

  const kind = LEVEL_LABELS[level] ?? "Item";
  const number_field = (key: keyof Values, label: string) => (
    <TextField label={label} type="number" inputMode="decimal" step="any" value={values[key]} onChange={change(key)} error={err(key)} />
  );

  return (
    <Modal
      open={open}
      size="large"
      title={mode === "create" ? `Add ${kind}` : `Edit ${kind}`}
      on_close={on_close}
      busy={loading}
      footer={
        <>
          <Button onClick={on_close} disabled={loading}>Cancel</Button>
          <Button variant="primary" type="submit" form="node_form" loading={loading}>
            {mode === "create" ? "Add" : "Save Changes"}
          </Button>
        </>
      }
    >
      <form id="node_form" method="post" className={styles.form} onSubmit={on_submit} noValidate>
        {form_error ? <Banner tone="error">{form_error}</Banner> : null}
        <TextField label={is_pack ? "Pack Size (For Example 500 g)" : `${kind} Name`} value={values.name} maxLength={120} onChange={change("name")} error={errors.name} />
        {level === 2 ? (
          <SelectField label="Icon" value={values.icon} onChange={change("icon")} options={CATEGORY_ICONS} />
        ) : null}
        <TextField multiline label="Description (Optional)" value={values.description} maxLength={500} onChange={change("description")} error={errors.description} />
        {is_pack ? (
          <>
            <div className={styles.section}>
              <span className={styles.section_title}>Product</span>
              <TextField label="Product Name" value={values.product_name} maxLength={140} onChange={change("product_name")} error={err("product_name")} />
              <Row wrap basis="12rem">
                {number_field("price", "Price In PHP")}
                {number_field("net_weight_g", "Net Weight In Grams")}
                {number_field("serving_size_g", "Serving Size In Grams")}
              </Row>
            </div>
            <div className={styles.section}>
              <span className={styles.section_title}>Storage And Cooking</span>
              <Row wrap basis="12rem">
                {number_field("storage_temp_c", "Storage Temperature In C")}
                {number_field("shelf_life_months", "Shelf Life In Months")}
                <TextField label="Cooking Method (Optional)" value={values.cook_method} maxLength={80} onChange={change("cook_method")} error={err("cook_method")} />
                {number_field("cook_minutes", "Cooking Minutes (Optional)")}
              </Row>
            </div>
            <div className={styles.section}>
              <span className={styles.section_title}>Nutrition Per 100 g</span>
              <Row wrap basis="9rem">
                {number_field("calories_100", "Calories")}
                {number_field("protein_100", "Protein In g")}
                {number_field("fat_100", "Fat In g")}
                {number_field("carbs_100", "Carbs In g")}
                {number_field("sodium_100", "Sodium In mg")}
              </Row>
            </div>
            <div className={styles.section}>
              <span className={styles.section_title}>Allergens</span>
              <Row wrap basis="9rem">
                {ALLERGENS.map((item) => (
                  <ToggleField
                    key={item}
                    label={item}
                    checked={allergens.includes(item)}
                    onChange={(event) => set_allergens((current) => (event.target.checked ? [...current, item] : current.filter((value) => value !== item)))}
                  />
                ))}
              </Row>
            </div>
            <TextField multiline label="Ingredients (Optional)" value={values.ingredients} maxLength={600} onChange={change("ingredients")} error={err("ingredients")} />
            <TextField label="Origin (Optional)" value={values.origin} maxLength={80} onChange={change("origin")} error={err("origin")} />
          </>
        ) : null}
      </form>
    </Modal>
  );
}
