"use client";
import { useState } from "react";
import { RoleGuard } from "@/components/auth/role_guard";
import { Button } from "@/components/common/button";
import { ConfirmDialog } from "@/components/common/confirm_dialog";
import { DataBoundary } from "@/components/common/data_boundary";
import { FilterSelect } from "@/components/common/filter_select";
import { IconButton } from "@/components/common/icon_button";
import { PageHead } from "@/components/common/page_head";
import { Pagination } from "@/components/common/pagination";
import { Row } from "@/components/common/row";
import { StatusTag } from "@/components/common/status_tag";
import { TableWrapper } from "@/components/common/table_wrapper";
import { TextField } from "@/components/common/text_field";
import { use_toast } from "@/components/common/toast";
import { api, api_data, query_string } from "@/services/api_service";
import { use_async_data } from "@/shared/hooks/use_async_data";
import { apply_api_error } from "@/shared/utils/error_utils";
import { format_text } from "@/shared/utils/format_text";
import { format_datetime, format_money, format_value } from "@/shared/utils/formatters";
import type { Order, Paged } from "@/types/api";

const STATUS_OPTIONS = ["", "pending", "paid", "refunded", "cancelled", "expired"].map((value) => ({ value, label: value ? format_text(value) : "All Orders" }));
const PAGE_SIZE = 15;

function Orders() {
  const toast = use_toast();
  const [search, set_search] = useState("");
  const [q, set_q] = useState("");
  const [status, set_status] = useState("");
  const [page, set_page] = useState(1);
  const [refund, set_refund] = useState<Order | null>(null);
  const [busy, set_busy] = useState(false);
  const list = use_async_data((signal) => api<Paged<Order>>("/orders" + query_string({ scope: "all", q, status, page, page_size: PAGE_SIZE }), { signal }), [q, status, page]);
  const rows = list.data?.data ?? [];

  const confirm_refund = async () => {
    if (!refund) return;
    set_busy(true);
    try {
      await api_data(`/orders/${refund.id}/refund`, { method: "POST", body: {} });
      toast.show("success", "Order Refunded");
      set_refund(null);
      list.reload();
    } catch (error) {
      apply_api_error(error, () => undefined, (message) => toast.show("error", message));
    } finally {
      set_busy(false);
    }
  };

  return (
    <>
      <PageHead title="Orders" subtitle="Every order from every buyer." />
      <form className="card toolbar" role="search" onSubmit={(event) => { event.preventDefault(); set_q(search.trim()); set_page(1); }}>
        <TextField compact label="Search" type="search" value={search} onChange={set_search} autoComplete="off" />
        <IconButton icon="search" label="Search" type="submit" className="icon_button_primary" />
        <FilterSelect label="Filter By Status" value={status} onChange={(value) => { set_status(value); set_page(1); }} options={STATUS_OPTIONS} />
      </form>
      <DataBoundary status={list.status} error={list.error} onRetry={list.reload} is_empty={rows.length === 0} empty_title="No Orders Found" empty_body="Orders appear here as buyers reserve seats.">
        <TableWrapper label="Orders">
          <table className="data_table" style={{ minWidth: "58rem" }}>
            <thead><tr><th data-align="left">Order</th><th data-align="left">Buyer</th><th data-align="left">Concert</th><th>Seats</th><th>Total</th><th>Method</th><th>Status</th><th>Created</th><th>Actions</th></tr></thead>
            <tbody>
              {rows.map((order) => (
                <tr key={order.id}>
                  <td data-align="left">{order.order_no}</td>
                  <td data-align="left" title={order.buyer_email}>{order.buyer_name}</td>
                  <td data-align="left" title={order.concert_title}>{order.concert_title}</td>
                  <td>{order.ticket_count || order.slot_count}</td>
                  <td>{format_money(order.total_cents)}</td>
                  <td>{order.payment_method ? format_text(order.payment_method) : format_value(null)}</td>
                  <td><StatusTag status={order.status} /></td>
                  <td>{format_datetime(order.created_at)}</td>
                  <td>{order.status === "paid" ? <Button onClick={() => set_refund(order)}>Refund</Button> : <Row justify="center"><span className="muted">-</span></Row>}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </TableWrapper>
        <Pagination page={page} page_size={PAGE_SIZE} total={list.data?.meta.total ?? 0} onChange={set_page} />
      </DataBoundary>
      <ConfirmDialog open={refund !== null} title="Refund Order" message={refund ? `Refund ${refund.order_no} for ${refund.buyer_name}? Their seats will be released.` : ""} confirm_label="Refund" danger loading={busy} onConfirm={confirm_refund} onClose={() => set_refund(null)} />
    </>
  );
}

export default function OrdersPage() {
  return <RoleGuard roles={["admin"]}><Orders /></RoleGuard>;
}
