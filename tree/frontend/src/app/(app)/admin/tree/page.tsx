"use client";

import { useState } from "react";
import { AdminTabs } from "@/components/admin/admin_tabs";
import { NodeFormModal } from "@/components/admin/node_form_modal";
import styles from "@/components/admin/tree_manager.module.css";
import { RoleGate } from "@/components/auth/role_gate";
import { Badge } from "@/components/common/badge";
import { Button } from "@/components/common/button";
import { Card } from "@/components/common/card";
import { ConfirmDialog } from "@/components/common/confirm_dialog";
import { FactTile } from "@/components/common/fact_tile";
import { ErrorState } from "@/components/common/error_state";
import { PageHead } from "@/components/common/page_head";
import { Row } from "@/components/common/row";
import { SectionHead } from "@/components/common/section_head";
import { SkeletonList } from "@/components/common/skeleton";
import { use_toast } from "@/components/common/toast";
import { Trail } from "@/components/tree/trail";
import { TreeOutline } from "@/components/tree/tree_outline";
import { LEVEL_LABELS, MAX_LEVEL } from "@/config/constants";
import { to_api_error } from "@/services/api_client";
import { tree_service } from "@/services/tree_service";
import { use_page_title } from "@/shared/hooks/use_page_title";
import { format_text } from "@/shared/utils/format_text";
import { format_money, format_months, format_number, format_temp, format_weight } from "@/shared/utils/formatters";
import { ancestors, products_under } from "@/shared/utils/tree_index";
import { use_tree } from "@/state/tree_context";
import type { TreeNode } from "@/types";

export default function ManageTreePage() {
  use_page_title("Manage Tree");
  return (
    <RoleGate roles={["admin"]}>
      <TreeManager />
    </RoleGate>
  );
}

interface FormState {
  mode: "create" | "edit";
  parent: TreeNode | null;
  node: TreeNode | null;
}

function TreeManager() {
  const tree = use_tree();
  const { notify } = use_toast();
  const [selected_id, set_selected_id] = useState<number | null>(null);
  const [form, set_form] = useState<FormState | null>(null);
  const [deleting, set_deleting] = useState<TreeNode | null>(null);
  const [removing, set_removing] = useState(false);
  const index = tree.index;
  const head = <PageHead title="Manage Tree" subtitle="Add, edit, and remove categories and products." />;

  if (tree.status === "error" && !index) return <>{head}<AdminTabs /><ErrorState message={tree.error?.message ?? ""} on_retry={tree.reload} /></>;
  if (!index || !index.root) return <>{head}<AdminTabs /><SkeletonList rows={5} height="3.5rem" label="Loading The Tree" /></>;

  const root = index.root;
  const selected = (selected_id !== null ? index.by_id.get(selected_id) : undefined) ?? root;
  const product = selected.product;
  const next_label = LEVEL_LABELS[selected.level + 1];

  async function confirm_delete() {
    if (!deleting) return;
    set_removing(true);
    try {
      const result = await tree_service.remove(deleting.id);
      notify(`Deleted ${result.removed} ${result.removed === 1 ? "item" : "items"}.`, "success");
      set_selected_id(deleting.parent_id);
      set_deleting(null);
      tree.reload();
    } catch (caught) {
      notify(to_api_error(caught).message, "error");
    } finally {
      set_removing(false);
    }
  }

  return (
    <>
      {head}
      <AdminTabs />
      <div className={styles.layout}>
        <Card>
          <div className={styles.stack}>
            <SectionHead title="Frozen Food Tree" note={`${index.by_id.size} Items`} />
            <div className={styles.scroll}>
              <TreeOutline index={index} selected_id={selected.id} on_select={set_selected_id} />
            </div>
          </div>
        </Card>
        <Card>
          <div className={styles.stack}>
            <Trail items={ancestors(index, selected.id)} on_select={set_selected_id} />
            <div>
              <Badge tone="accent">{LEVEL_LABELS[selected.level] ?? ""}</Badge>
            </div>
            <h2 className={styles.name}>{product ? product.product_name : selected.name}</h2>
            {selected.description ? <p className={styles.text}>{selected.description}</p> : null}
            <Row cols={2}>
              <FactTile icon="box" label="Products Inside" value={format_number(selected.product_count)} />
              <FactTile icon="route" label="Level" value={`${selected.level} of ${MAX_LEVEL}`} />
            </Row>
            {product ? (
              <Row cols={3}>
                <FactTile icon="tag" label="Price" value={format_money(product.price)} />
                <FactTile icon="scale" label="Net Weight" value={format_weight(product.net_weight_g)} />
                <FactTile icon="thermometer" label="Storage" value={format_temp(product.storage_temp_c)} />
                <FactTile icon="clock" label="Shelf Life" value={format_months(product.shelf_life_months)} />
                <FactTile icon="flame" label="Calories Per 100 g" value={String(product.calories_100)} />
                <FactTile icon="alert" label="Allergens" value={product.allergens.length ? product.allergens.join(", ") : "None"} />
              </Row>
            ) : null}
            <Row>
              {next_label ? (
                <Button variant="primary" icon="plus" onClick={() => set_form({ mode: "create", parent: selected, node: null })}>
                  {format_text(`Add ${next_label}`)}
                </Button>
              ) : null}
              {selected.level > 1 ? (
                <Button icon="edit" onClick={() => set_form({ mode: "edit", parent: null, node: selected })}>
                  Edit
                </Button>
              ) : null}
              {selected.level > 1 ? (
                <Button variant="danger" icon="trash" onClick={() => set_deleting(selected)}>
                  Delete
                </Button>
              ) : null}
            </Row>
          </div>
        </Card>
      </div>
      <NodeFormModal
        open={form !== null}
        mode={form?.mode ?? "create"}
        parent={form?.parent ?? null}
        node={form?.node ?? null}
        index={index}
        on_close={() => set_form(null)}
        on_saved={(id, mode) => {
          set_form(null);
          notify(mode === "create" ? "Item added." : "Item updated.", "success");
          tree.reload();
          if (mode === "create") set_selected_id(id);
        }}
      />
      <ConfirmDialog
        open={deleting !== null}
        title="Delete Item"
        message={`This deletes ${deleting?.name ?? "this item"} and everything inside it. ${deleting ? products_under(index, deleting.id).length : 0} products are removed. This action cannot be undone.`}
        confirm_label="Delete"
        danger
        loading={removing}
        on_confirm={confirm_delete}
        on_cancel={() => set_deleting(null)}
      />
    </>
  );
}
