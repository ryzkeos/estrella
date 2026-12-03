"use client";

import { Badge } from "@/components/common/badge";
import { Button } from "@/components/common/button";
import { EmptyState } from "@/components/common/empty_state";
import { FactTile } from "@/components/common/fact_tile";
import { Row } from "@/components/common/row";
import { SectionHead } from "@/components/common/section_head";
import { Cols, Td, TableWrapper, Th } from "@/components/common/table_wrapper";
import { use_toast } from "@/components/common/toast";
import { Trail } from "@/components/tree/trail";
import { LEVEL_LABELS, SELECTION_LIMIT } from "@/config/constants";
import { format_text } from "@/shared/utils/format_text";
import { format_decimal, format_minutes, format_money, format_months, format_number, format_temp, format_weight } from "@/shared/utils/formatters";
import { ancestors, type TreeIndex } from "@/shared/utils/tree_index";
import { use_selection } from "@/state/selection_context";
import type { TreeNode } from "@/types";
import styles from "./product_panel.module.css";

interface ProductPanelProps {
  index: TreeIndex;
  node: TreeNode;
  on_select: (id: number) => void;
}

export function ProductPanel({ index, node, on_select }: ProductPanelProps) {
  const selection = use_selection();
  const { notify } = use_toast();
  const trail = ancestors(index, node.id);
  const product = node.product;
  const level_label = LEVEL_LABELS[node.level] ?? "";

  if (!product) {
    const kids = index.children.get(node.id) ?? [];
    const next_label = LEVEL_LABELS[node.level + 1];
    return (
      <div className={styles.panel}>
        <SectionHead title="Selected Item" />
        <Trail items={trail} on_select={on_select} />
        <div className={styles.titles}>
          <div className={styles.kind}>
            <Badge tone="accent">{level_label}</Badge>
          </div>
          <h3 className={styles.name}>{node.name}</h3>
          {node.description ? <p className={styles.text}>{node.description}</p> : null}
        </div>
        <Row cols={2}>
          <FactTile icon="box" label="Products Inside" value={format_number(node.product_count)} />
          <FactTile icon="route" label="Next Level" value={next_label ? format_text(next_label) : "None"} />
        </Row>
        {kids.length > 0 ? (
          <div className={styles.block}>
            <span className={styles.label}>{format_text(`Choose a ${next_label ?? "item"}`)}</span>
            <Row wrap basis="11rem">
              {kids.slice(0, 12).map((kid) => (
                <Button key={kid.id} onClick={() => on_select(kid.id)}>
                  {kid.name}
                </Button>
              ))}
            </Row>
          </div>
        ) : (
          <EmptyState icon="box" title="No Products Here Yet" body="An admin can add items to this branch." />
        )}
      </div>
    );
  }

  const chosen = selection.has(node.id);
  const serving = product.serving_size_g;
  const weight = product.net_weight_g;
  const rows: [string, number, string][] = [
    ["Calories", product.calories_100, "kcal"],
    ["Protein", product.protein_100, "g"],
    ["Fat", product.fat_100, "g"],
    ["Carbohydrates", product.carbs_100, "g"],
    ["Sodium", product.sodium_100, "mg"],
  ];
  const cooking = product.cook_method ? `${product.cook_method}${product.cook_minutes ? `, ${format_minutes(product.cook_minutes)}` : ""}` : "Ready To Eat";

  function on_toggle() {
    if (!selection.toggle(node.id)) notify(`You can add up to ${SELECTION_LIMIT} products.`, "error");
  }

  return (
    <div className={styles.panel}>
      <SectionHead title="Selected Product" />
      <Trail items={trail} on_select={on_select} />
      <div className={styles.titles}>
        <div className={styles.kind}>
          <Badge tone="accent">{level_label}</Badge>
          {chosen ? <Badge tone="success" icon="check">In Summary</Badge> : null}
        </div>
        <h3 className={styles.name}>{product.product_name}</h3>
        {node.description ? <p className={styles.text}>{node.description}</p> : null}
      </div>
      <Row cols={3}>
        <FactTile icon="tag" label="Price" value={format_money(product.price)} />
        <FactTile icon="scale" label="Net Weight" value={format_weight(weight)} />
        <FactTile icon="box" label="Serving Size" value={`${serving} g (${format_decimal(weight / serving)} per pack)`} />
        <FactTile icon="thermometer" label="Storage" value={`${format_temp(product.storage_temp_c)} or colder`} />
        <FactTile icon="clock" label="Shelf Life" value={format_months(product.shelf_life_months)} />
        <FactTile icon="flame" label="Cooking" value={format_text(cooking)} />
      </Row>
      <div className={styles.block}>
        <span className={styles.label}>{format_text("Nutrition")}</span>
        <TableWrapper label="Nutrition Facts">
          <table style={{ minWidth: "26rem" }}>
            <Cols widths={["auto", "7rem", "7rem", "7rem"]} />
            <thead>
              <tr>
                <Th>Nutrient</Th>
                <Th align="center">Per 100 g</Th>
                <Th align="center">Per Serving</Th>
                <Th align="center">Per Pack</Th>
              </tr>
            </thead>
            <tbody>
              {rows.map(([label, value, unit]) => (
                <tr key={label}>
                  <Td>{label}</Td>
                  <Td align="center">{`${format_decimal(value)} ${unit}`}</Td>
                  <Td align="center">{`${format_decimal((value * serving) / 100)} ${unit}`}</Td>
                  <Td align="center">{`${format_decimal((value * weight) / 100)} ${unit}`}</Td>
                </tr>
              ))}
            </tbody>
          </table>
        </TableWrapper>
      </div>
      <div className={styles.block}>
        <span className={styles.label}>{format_text("Allergens")}</span>
        {product.allergens.length > 0 ? (
          <Row wrap justify="start">
            {product.allergens.map((item) => (
              <Badge key={item} tone="warning" icon="alert">
                {item}
              </Badge>
            ))}
          </Row>
        ) : (
          <p className={styles.text}>No allergens are listed.</p>
        )}
      </div>
      {product.ingredients ? (
        <div className={styles.block}>
          <span className={styles.label}>{format_text("Ingredients")}</span>
          <p className={styles.text}>{product.ingredients}</p>
        </div>
      ) : null}
      {product.origin ? <p className={styles.text}>{`Origin: ${product.origin}`}</p> : null}
      <Row>
        <Button variant={chosen ? "secondary" : "primary"} icon={chosen ? "minus" : "plus"} onClick={on_toggle}>
          {chosen ? "Remove From Summary" : "Add To Summary"}
        </Button>
      </Row>
    </div>
  );
}
