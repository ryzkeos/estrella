"use client";

import { useState } from "react";
import { AdminTabs } from "@/components/admin/admin_tabs";
import { RoleGate } from "@/components/auth/role_gate";
import { Badge } from "@/components/common/badge";
import { Card } from "@/components/common/card";
import { EmptyState } from "@/components/common/empty_state";
import { ErrorState } from "@/components/common/error_state";
import { PageHead } from "@/components/common/page_head";
import { Pagination } from "@/components/common/pagination";
import { SearchField } from "@/components/common/search_field";
import { SelectField } from "@/components/common/select_field";
import { SkeletonList } from "@/components/common/skeleton";
import { Cols, Td, TableWrapper, Th } from "@/components/common/table_wrapper";
import { ROLE_LABEL, action_label } from "@/config/constants";
import { data_service } from "@/services/data_service";
import { use_async_data } from "@/shared/hooks/use_async_data";
import { use_debounced_value } from "@/shared/hooks/use_debounced_value";
import { use_page_title } from "@/shared/hooks/use_page_title";
import { format_date_time, full_name } from "@/shared/utils/formatters";

export default function LogsPage() {
  use_page_title("Activity Log");
  return (
    <RoleGate roles={["admin"]}>
      <LogsContent />
    </RoleGate>
  );
}

function LogsContent() {
  const [q, set_q] = useState("");
  const [action, set_action] = useState("");
  const [page, set_page] = useState(1);
  const debounced = use_debounced_value(q);
  const state = use_async_data((signal) => data_service.logs({ page, size: 20, q: debounced, action }, signal), [page, debounced, action]);

  return (
    <>
      <AdminTabs />
      <PageHead title="Activity Log" subtitle="Who did what, and when." />
      <Card>
        <div style={{ display: "flex", flexWrap: "wrap", gap: "var(--space_4)" }}>
          <div style={{ flex: "2 1 16rem", minWidth: 0 }}>
            <SearchField label="Search Details Or Person" value={q} on_change={(value) => { set_q(value); set_page(1); }} />
          </div>
          <div style={{ flex: "1 1 12rem", minWidth: 0 }}>
            <SelectField
              label="Action"
              value={action}
              onChange={(event) => { set_action(event.target.value); set_page(1); }}
              options={[{ value: "", label: "All Actions" }, ...(state.data?.actions ?? []).map((value) => ({ value, label: action_label(value) }))]}
            />
          </div>
        </div>
      </Card>
      {state.status === "error" && !state.data ? (
        <ErrorState message={state.error?.message ?? ""} on_retry={state.reload} />
      ) : !state.data ? (
        <SkeletonList rows={8} label="Loading Activity" />
      ) : state.data.items.length === 0 ? (
        <EmptyState icon="history" title="No Activity Found" body="Try a different search or filter." />
      ) : (
        <>
          <TableWrapper label="Activity Log">
            <table style={{ minWidth: "56rem" }}>
              <Cols widths={["11rem", "12rem", "7rem", "11rem", "auto"]} />
              <thead>
                <tr>
                  <Th align="center">Time</Th>
                  <Th>Person</Th>
                  <Th align="center">Role</Th>
                  <Th align="center">Action</Th>
                  <Th>Details</Th>
                </tr>
              </thead>
              <tbody>
                {state.data.items.map((row) => (
                  <tr key={row.id}>
                    <Td align="center">{format_date_time(row.created_at)}</Td>
                    <Td truncate>{row.first_name ? full_name(row) : "Removed User"}</Td>
                    <Td align="center">{row.role ? ROLE_LABEL[row.role] : "N/A"}</Td>
                    <Td align="center"><Badge tone="accent">{action_label(row.action)}</Badge></Td>
                    <Td truncate>{row.details ?? "N/A"}</Td>
                  </tr>
                ))}
              </tbody>
            </table>
          </TableWrapper>
          <Pagination page={page} size={20} total={state.data.total} on_change={set_page} />
        </>
      )}
    </>
  );
}
