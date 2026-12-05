"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { RoleGuard } from "@/components/auth/role_guard";
import { Button } from "@/components/common/button";
import { DataBoundary } from "@/components/common/data_boundary";
import { PageHead } from "@/components/common/page_head";
import { Pagination } from "@/components/common/pagination";
import { StatusTag } from "@/components/common/status_tag";
import { TableWrapper } from "@/components/common/table_wrapper";
import { ConcertFormModal } from "@/components/concert/concert_form_modal";
import { api, query_string } from "@/services/api_service";
import { use_async_data } from "@/shared/hooks/use_async_data";
import { format_datetime, format_number } from "@/shared/utils/formatters";
import type { Concert, Paged } from "@/types/api";

const PAGE_SIZE = 12;

function ManageConcerts() {
  const router = useRouter();
  const [page, set_page] = useState(1);
  const [creating, set_creating] = useState(false);
  const list = use_async_data((signal) => api<Paged<Concert>>("/concerts" + query_string({ scope: "all", page, page_size: PAGE_SIZE }), { signal }), [page]);
  const rows = list.data?.data ?? [];
  return (
    <>
      <PageHead title="Manage Concerts" subtitle="Create concerts, set up their seating and publish them." actions={<Button variant="primary" icon="plus" onClick={() => set_creating(true)}>New Concert</Button>} />
      <DataBoundary status={list.status} error={list.error} onRetry={list.reload} is_empty={rows.length === 0} empty_title="No Concerts Yet" empty_body="Create the first concert, then add its sections." empty_action={<Button variant="primary" icon="plus" onClick={() => set_creating(true)}>New Concert</Button>}>
        <TableWrapper label="Concerts">
          <table className="data_table">
            <thead><tr><th data-align="left">Concert</th><th data-align="left">Artist</th><th>Date</th><th>Status</th><th>Capacity</th><th>Sold</th><th>Available</th><th>Actions</th></tr></thead>
            <tbody>
              {rows.map((c) => (
                <tr key={c.id}>
                  <td data-align="left" title={c.title}>{c.title}</td>
                  <td data-align="left" title={c.artist}>{c.artist}</td>
                  <td>{format_datetime(c.starts_at)}</td>
                  <td><StatusTag status={c.status} /></td>
                  <td>{format_number(c.capacity)}</td>
                  <td>{format_number(c.taken + c.held)}</td>
                  <td>{format_number(c.available)}</td>
                  <td><Link href={`/admin/concerts/${c.id}`} className="button button_secondary">Manage</Link></td>
                </tr>
              ))}
            </tbody>
          </table>
        </TableWrapper>
        <Pagination page={page} page_size={PAGE_SIZE} total={list.data?.meta.total ?? 0} onChange={set_page} />
      </DataBoundary>
      {creating && <ConcertFormModal concert={null} onClose={() => set_creating(false)} onSaved={(id) => router.push(`/admin/concerts/${id}`)} />}
    </>
  );
}

export default function ManageConcertsPage() {
  return <RoleGuard roles={["admin"]}><ManageConcerts /></RoleGuard>;
}
