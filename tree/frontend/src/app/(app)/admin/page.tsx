"use client";

import { AdminTabs } from "@/components/admin/admin_tabs";
import styles from "@/components/admin/admin_overview.module.css";
import { RoleGate } from "@/components/auth/role_gate";
import { Badge } from "@/components/common/badge";
import { Card } from "@/components/common/card";
import { CardGrid } from "@/components/common/card_grid";
import { EmptyState } from "@/components/common/empty_state";
import { ErrorState } from "@/components/common/error_state";
import { PageHead } from "@/components/common/page_head";
import { Row } from "@/components/common/row";
import { SectionHead } from "@/components/common/section_head";
import { SkeletonList } from "@/components/common/skeleton";
import { StatCard } from "@/components/common/stat_card";
import { data_service } from "@/services/data_service";
import { use_async_data } from "@/shared/hooks/use_async_data";
import { use_page_title } from "@/shared/hooks/use_page_title";
import { format_text } from "@/shared/utils/format_text";
import { format_number } from "@/shared/utils/formatters";

export default function AdminPage() {
  use_page_title("Admin");
  return (
    <RoleGate roles={["admin"]}>
      <AdminOverview />
    </RoleGate>
  );
}

function AdminOverview() {
  const state = use_async_data((signal) => data_service.stats(signal), []);
  const head = <PageHead title="Admin" subtitle="Keep the frozen food tree and the accounts in shape." />;
  if (state.status === "error" && !state.data) return <>{head}<AdminTabs /><ErrorState message={state.error?.message ?? ""} on_retry={state.reload} /></>;
  if (!state.data) return <>{head}<AdminTabs /><SkeletonList rows={4} height="5rem" label="Loading Overview" /></>;
  const { stats, levels, top_products } = state.data;
  const max = Math.max(1, ...levels.map((item) => item.count));
  return (
    <>
      {head}
      <AdminTabs />
      <Row cols={5}>
        <StatCard icon="box" label="Products" value={format_number(stats.products)} />
        <StatCard icon="folder" label="Categories" value={format_number(stats.categories)} />
        <StatCard icon="tree" label="Tree Items" value={format_number(stats.nodes)} />
        <StatCard icon="users" label="Users" value={format_number(stats.users)} />
        <StatCard icon="bookmark" label="Saved Summaries" value={format_number(stats.summaries)} />
      </Row>
      <CardGrid cols={2}>
        <Card>
          <div className={styles.stack}>
            <SectionHead title="Items By Level" note="Seven Levels" />
            {levels.map((item) => (
              <div key={item.level} className={styles.level}>
                <span className={styles.level_name}>{format_text(`${item.level}. ${item.label}`)}</span>
                <span className={styles.track}>
                  <span className={styles.fill} style={{ display: "block", width: `${(item.count / max) * 100}%` }} />
                </span>
                <span className={styles.count}>{item.count}</span>
              </div>
            ))}
          </div>
        </Card>
        <Card>
          <div className={styles.stack}>
            <SectionHead title="Most Saved Products" />
            {top_products.length === 0 ? (
              <EmptyState icon="bookmark" title="No Saves Yet" body="Products saved in summaries show up here." />
            ) : (
              top_products.map((item) => (
                <div key={item.id} className={styles.top}>
                  <span className={styles.top_name} title={item.name}>{item.name}</span>
                  <Badge tone="accent">{`${item.saves} ${item.saves === 1 ? "Save" : "Saves"}`}</Badge>
                </div>
              ))
            )}
          </div>
        </Card>
      </CardGrid>
    </>
  );
}
