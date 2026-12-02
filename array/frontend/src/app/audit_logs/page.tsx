"use client";
import { useState } from "react";
import { RoleGuard } from "@/components/auth/role_guard";
import { DataBoundary } from "@/components/common/data_boundary";
import { PageHead } from "@/components/common/page_head";
import { Pagination } from "@/components/common/pagination";
import { FilterSelect } from "@/components/common/filter_select";
import { TableWrapper } from "@/components/common/table_wrapper";
import { api, query_string } from "@/services/api_service";
import { use_async_data } from "@/shared/hooks/use_async_data";
import { format_text } from "@/shared/utils/format_text";
import { format_datetime, format_value } from "@/shared/utils/formatters";
import type { AuditEntry, Paged } from "@/types/api";

const ACTIONS = ["login", "login_failed", "logout", "registered", "concert_created", "concert_updated", "poster_updated", "poster_removed", "section_created", "section_updated", "section_deleted", "slot_status_changed", "slots_held", "hold_cancelled", "order_paid", "order_refunded", "ticket_checked_in", "user_created", "user_updated", "password_changed", "profile_updated", "avatar_updated", "avatar_removed"];
const PAGE_SIZE = 20;
const SPECIAL: Record<string, string> = { slots_held: "Seats Reserved", hold_cancelled: "Reservation Cancelled", slot_status_changed: "Seat Status Changed" };
const label_of = (action: string) => SPECIAL[action] ?? format_text(action.replaceAll("_", " "));

function Activity() {
  const [action, set_action] = useState("");
  const [page, set_page] = useState(1);
  const list = use_async_data((signal) => api<Paged<AuditEntry>>("/audit_logs" + query_string({ action, page, page_size: PAGE_SIZE }), { signal }), [action, page]);
  const rows = list.data?.data ?? [];
  return (
    <>
      <PageHead title="Activity" subtitle="Who did what and when." />
      <div className="card toolbar"><FilterSelect label="Filter Activity" value={action} onChange={(v) => { set_action(v); set_page(1); }} options={[{ value: "", label: "All Actions" }, ...ACTIONS.map((a) => ({ value: a, label: label_of(a) }))]} /></div>
      <DataBoundary status={list.status} error={list.error} onRetry={list.reload} is_empty={rows.length === 0} empty_title="No Activity Found" empty_body="Actions are recorded as staff use the system.">
        <TableWrapper label="Activity">
          <table className="data_table">
            <thead><tr><th>Time</th><th data-align="left">User</th><th>Role</th><th data-align="left">Action</th><th>Record</th><th data-align="left">Details</th><th>Address</th></tr></thead>
            <tbody>
              {rows.map((r) => (
                <tr key={r.id}>
                  <td>{format_datetime(r.created_at)}</td>
                  <td data-align="left" title={r.user_name ?? undefined}>{format_value(r.user_name)}</td>
                  <td>{r.user_role ? format_text(r.user_role) : format_value(null)}</td>
                  <td data-align="left">{label_of(r.action)}</td>
                  <td>{r.entity_id ? `${format_text(r.entity)} ${r.entity_id}` : format_text(r.entity)}</td>
                  <td data-align="left" title={r.details ?? undefined}>{format_value(r.details)}</td>
                  <td>{format_value(r.ip_address)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </TableWrapper>
        <Pagination page={page} page_size={PAGE_SIZE} total={list.data?.meta.total ?? 0} onChange={set_page} />
      </DataBoundary>
    </>
  );
}

export default function ActivityPage() {
  return <RoleGuard roles={["admin"]}><Activity /></RoleGuard>;
}
