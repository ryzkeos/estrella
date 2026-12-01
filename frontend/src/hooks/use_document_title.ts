import { useEffect } from 'react';

export function use_document_title(title: string | null): void {
  useEffect(() => {
    document.title = title ? `${title} · Frost Aisle` : 'Frost Aisle';
  }, [title]);
}
