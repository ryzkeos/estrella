import type { TreeNode } from "@/types";

export interface TreeIndex {
  by_id: Map<number, TreeNode>;
  children: Map<number, TreeNode[]>;
  root: TreeNode | null;
}

export function build_index(nodes: TreeNode[]): TreeIndex {
  const by_id = new Map<number, TreeNode>();
  const children = new Map<number, TreeNode[]>();
  let root: TreeNode | null = null;
  for (const node of nodes) by_id.set(node.id, node);
  for (const node of nodes) {
    if (node.parent_id === null) {
      root = node;
      continue;
    }
    const list = children.get(node.parent_id) ?? [];
    list.push(node);
    children.set(node.parent_id, list);
  }
  for (const list of children.values()) list.sort((a, b) => a.position - b.position || a.name.localeCompare(b.name));
  return { by_id, children, root };
}

export function ancestors(index: TreeIndex, id: number): TreeNode[] {
  const chain: TreeNode[] = [];
  let current = index.by_id.get(id);
  while (current) {
    chain.unshift(current);
    current = current.parent_id === null ? undefined : index.by_id.get(current.parent_id);
  }
  return chain;
}

export function products_under(index: TreeIndex, id: number): TreeNode[] {
  const found: TreeNode[] = [];
  const stack = [id];
  while (stack.length > 0) {
    const node = index.by_id.get(stack.pop() as number);
    if (!node) continue;
    if (node.product) found.push(node);
    stack.push(...(index.children.get(node.id) ?? []).map((child) => child.id));
  }
  return found;
}
