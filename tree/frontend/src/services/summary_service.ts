import type { SavedSummary, SavedSummaryRow, SummaryResult } from "@/types";
import { api } from "./api_client";

export const summary_service = {
  preview: (product_ids: number[], signal?: AbortSignal) =>
    api<{ summary: SummaryResult }>("/summary/preview", { method: "POST", body: { product_ids }, signal }),
  list: (signal?: AbortSignal) => api<{ items: SavedSummaryRow[] }>("/summaries", { signal }),
  get: (id: number, signal?: AbortSignal) => api<{ summary: SavedSummary }>(`/summaries/${id}`, { signal }),
  save: (body: { title: string; note: string; product_ids: number[] }) => api<{ id: number }>("/summaries", { method: "POST", body }),
  remove: (id: number) => api<{ ok: true }>(`/summaries/${id}`, { method: "DELETE" }),
};
