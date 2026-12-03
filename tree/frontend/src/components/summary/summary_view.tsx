import { Badge } from "@/components/common/badge";
import { FactTile } from "@/components/common/fact_tile";
import { Row } from "@/components/common/row";
import { format_text } from "@/shared/utils/format_text";
import { format_decimal, format_minutes, format_money, format_months, format_number, format_temp, format_weight } from "@/shared/utils/formatters";
import type { SummaryResult } from "@/types";
import styles from "./summary_view.module.css";

export function SummaryView({ result }: { result: SummaryResult }) {
  const totals = result.totals;
  return (
    <div className={styles.view}>
      <p className={styles.text}>{result.text}</p>
      <Row cols={3}>
        <FactTile icon="tag" label="Total Price" value={format_money(totals.total_price)} />
        <FactTile icon="scale" label="Total Weight" value={format_weight(totals.total_weight_g)} />
        <FactTile icon="flame" label="Calories" value={`${format_number(Math.round(totals.total_calories))} kcal`} />
        <FactTile icon="clock" label="Shortest Shelf Life" value={format_months(totals.shortest_shelf_life_months)} />
        <FactTile icon="thermometer" label="Keep At" value={totals.coldest_storage_c === null ? "N/A" : `${format_temp(totals.coldest_storage_c)} or colder`} />
        <FactTile icon="route" label="Longest Cooking" value={format_minutes(totals.longest_cook_minutes)} />
      </Row>
      <div className={styles.block}>
        <span className={styles.label}>{format_text("Macros In All Packs")}</span>
        <Row wrap justify="start">
          <Badge tone="info">{`Protein ${format_decimal(totals.total_protein_g)} g`}</Badge>
          <Badge tone="info">{`Fat ${format_decimal(totals.total_fat_g)} g`}</Badge>
          <Badge tone="info">{`Carbs ${format_decimal(totals.total_carbs_g)} g`}</Badge>
          <Badge tone="info">{`Sodium ${format_number(totals.total_sodium_mg)} mg`}</Badge>
        </Row>
      </div>
      <div className={styles.block}>
        <span className={styles.label}>{format_text("Allergens")}</span>
        {totals.allergens.length > 0 ? (
          <Row wrap justify="start">
            {totals.allergens.map((item) => (
              <Badge key={item} tone="warning" icon="alert">
                {item}
              </Badge>
            ))}
          </Row>
        ) : (
          <p className={styles.text}>No allergens are listed.</p>
        )}
      </div>
      <div className={styles.block}>
        <span className={styles.label}>{format_text("Categories")}</span>
        <Row wrap justify="start">
          {result.categories.map((item) => (
            <Badge key={item.name} tone="neutral">{`${item.name}: ${item.count}`}</Badge>
          ))}
        </Row>
      </div>
    </div>
  );
}
