"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { RoleGate } from "@/components/auth/role_gate";
import { Badge } from "@/components/common/badge";
import { Button } from "@/components/common/button";
import { Card } from "@/components/common/card";
import { ConfirmDialog } from "@/components/common/confirm_dialog";
import { EmptyState } from "@/components/common/empty_state";
import { ErrorState } from "@/components/common/error_state";
import { PageHead } from "@/components/common/page_head";
import { Row } from "@/components/common/row";
import { SkeletonList } from "@/components/common/skeleton";
import { use_toast } from "@/components/common/toast";
import styles from "@/components/summary/summaries.module.css";
import { to_api_error } from "@/services/api_client";
import { summary_service } from "@/services/summary_service";
import { use_async_data } from "@/shared/hooks/use_async_data";
import { use_page_title } from "@/shared/hooks/use_page_title";
import { format_date_time, format_money } from "@/shared/utils/formatters";
import type { SavedSummaryRow } from "@/types";

export default function SummariesPage() {
  use_page_title("Saved Summaries");
  return (
    <RoleGate roles={["user", "admin"]}>
      <SummariesContent />
    </RoleGate>
  );
}

function SummariesContent() {
  const router = useRouter();
  const { notify } = use_toast();
  const state = use_async_data((signal) => summary_service.list(signal), []);
  const [deleting, set_deleting] = useState<SavedSummaryRow | null>(null);
  const [removing, set_removing] = useState(false);
  const head = <PageHead title="Saved Summaries" subtitle="Your saved plans for future reference." />;

  async function confirm_delete() {
    if (!deleting) return;
    set_removing(true);
    try {
      await summary_service.remove(deleting.id);
      notify("Summary deleted.", "success");
      set_deleting(null);
      state.reload();
    } catch (caught) {
      notify(to_api_error(caught).message, "error");
    } finally {
      set_removing(false);
    }
  }

  if (state.status === "error" && !state.data) return <>{head}<ErrorState message={state.error?.message ?? ""} on_retry={state.reload} /></>;
  if (!state.data) return <>{head}<SkeletonList rows={3} height="7rem" label="Loading Summaries" /></>;
  const items = state.data.items;

  return (
    <>
      <PageHead title="Saved Summaries" subtitle="Your saved plans for future reference." actions={<Button variant="primary" icon="tree" onClick={() => router.push("/")}>Open Explorer</Button>} />
      {items.length === 0 ? (
        <EmptyState icon="bookmark" title="No Saved Summaries" body="Build a summary in the explorer and save it to see it here." action={<Button variant="primary" onClick={() => router.push("/")}>Open Explorer</Button>} />
      ) : (
        <Row cols={3} className={styles.cards}>
          {items.map((item) => (
            <Card key={item.id}>
              <div className={styles.card}>
                <h2 className={styles.title}>{item.title}</h2>
                <span className={styles.meta}>{`${format_date_time(item.created_at)} · ${item.item_count} ${item.item_count === 1 ? "Product" : "Products"} · ${format_money(item.total_price)}`}</span>
                {item.note ? <p className={styles.note}>{item.note}</p> : null}
                <Row wrap justify="start">
                  {item.categories.map((name) => (
                    <Badge key={name} tone="neutral">{name}</Badge>
                  ))}
                </Row>
                <Row>
                  <Button variant="primary" onClick={() => router.push(`/summaries/${item.id}`)}>View</Button>
                  <Button variant="danger" icon="trash" onClick={() => set_deleting(item)}>Delete</Button>
                </Row>
              </div>
            </Card>
          ))}
        </Row>
      )}
      <ConfirmDialog
        open={deleting !== null}
        title="Delete Summary"
        message={`This deletes ${deleting?.title ?? "this summary"}. The products in the tree are not changed. This action cannot be undone.`}
        confirm_label="Delete"
        danger
        loading={removing}
        on_confirm={confirm_delete}
        on_cancel={() => set_deleting(null)}
      />
    </>
  );
}
