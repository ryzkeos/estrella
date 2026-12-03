import type { LevelInfo, NodePayload, TreeNode } from "@/types";
import { api } from "./api_client";

export const tree_service = {
  list: (signal?: AbortSignal) => api<{ levels: LevelInfo[]; nodes: TreeNode[] }>("/tree", { signal }),
  create: (parent_id: number, body: NodePayload) => api<{ node: { id: number } }>("/nodes", { method: "POST", body: { parent_id, ...body } }),
  update: (id: number, body: NodePayload) => api<{ node: { id: number } }>(`/nodes/${id}`, { method: "PATCH", body }),
  remove: (id: number) => api<{ ok: true; removed: number; products: number }>(`/nodes/${id}`, { method: "DELETE" }),
};
