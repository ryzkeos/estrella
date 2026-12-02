import { Button } from "./button";
import { format_number } from "@/shared/utils/formatters";

export function Pagination({ page, page_size, total, onChange }: { page: number; page_size: number; total: number; onChange: (page: number) => void }) {
  const pages = Math.max(1, Math.ceil(total / page_size));
  return (
    <div className="pager">
      <Button onClick={() => onChange(page - 1)} disabled={page <= 1}>Previous</Button>
      <span className="muted">Page {format_number(page)} Of {format_number(pages)}</span>
      <Button onClick={() => onChange(page + 1)} disabled={page >= pages}>Next</Button>
    </div>
  );
}
