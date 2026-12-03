import { format_number } from "@/shared/utils/formatters";
import { Button } from "./button";
import { ResponsiveLabel } from "./responsive_label";
import styles from "./pagination.module.css";

interface PaginationProps {
  page: number;
  size: number;
  total: number;
  on_change: (page: number) => void;
}

export function Pagination({ page, size, total, on_change }: PaginationProps) {
  const pages = Math.max(1, Math.ceil(total / size));
  return (
    <nav className={styles.pagination} aria-label="Pagination">
      <Button icon="chevron_left" disabled={page <= 1} title={page <= 1 ? "You Are On The First Page" : undefined} onClick={() => on_change(page - 1)} aria-label="Previous Page">
        <ResponsiveLabel long="Previous" short="Prev" />
      </Button>
      <span className={styles.note}>
        Page {page} of {pages} ({format_number(total)} Total)
      </span>
      <Button disabled={page >= pages} title={page >= pages ? "You Are On The Last Page" : undefined} onClick={() => on_change(page + 1)} aria-label="Next Page">
        <ResponsiveLabel long="Next" short="Next" />
      </Button>
    </nav>
  );
}
