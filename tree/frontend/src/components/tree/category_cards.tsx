import { category_icon, Icon } from "@/components/common/icon";
import { Row } from "@/components/common/row";
import { cx } from "@/shared/utils/cx";
import { format_number } from "@/shared/utils/formatters";
import { ancestors, type TreeIndex } from "@/shared/utils/tree_index";
import styles from "./category_cards.module.css";

interface CategoryCardsProps {
  index: TreeIndex;
  selected_id: number;
  on_select: (id: number) => void;
}

export function CategoryCards({ index, selected_id, on_select }: CategoryCardsProps) {
  const categories = index.root ? (index.children.get(index.root.id) ?? []) : [];
  const active = ancestors(index, selected_id)[1]?.id;
  if (categories.length === 0) return null;
  return (
    <Row cols={Math.min(4, categories.length)}>
      {categories.map((category) => (
        <button key={category.id} type="button" className={cx(styles.card, active === category.id && styles.active)} aria-pressed={active === category.id} onClick={() => on_select(category.id)}>
          <span className={styles.top}>
            <span className={styles.icon}>
              <Icon name={category_icon(category.icon)} size={22} />
            </span>
            <span className={styles.titles}>
              <span className={styles.name} title={category.name}>
                {category.name}
              </span>
              <span className={styles.count}>{`${format_number(category.product_count)} ${category.product_count === 1 ? "Product" : "Products"}`}</span>
            </span>
          </span>
          {category.description ? <span className={styles.description}>{category.description}</span> : null}
        </button>
      ))}
    </Row>
  );
}
