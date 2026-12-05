import { ChevronLeft, ChevronRight } from 'lucide-react';

interface PaginationProps {
  page: number;
  pages: number;
  on_change: (page: number) => void;
}

export function Pagination({ page, pages, on_change }: PaginationProps) {
  if (pages <= 1) return null;
  return (
    <nav className="pagination" aria-label="Pagination">
      <button type="button" className="btn btn-outline btn-sm" disabled={page <= 1} onClick={() => on_change(page - 1)} aria-label="Previous Page">
        <ChevronLeft size={16} aria-hidden="true" />
        Previous
      </button>
      <span aria-live="polite">
        Page {page} of {pages}
      </span>
      <button type="button" className="btn btn-outline btn-sm" disabled={page >= pages} onClick={() => on_change(page + 1)} aria-label="Next Page">
        Next
        <ChevronRight size={16} aria-hidden="true" />
      </button>
    </nav>
  );
}
