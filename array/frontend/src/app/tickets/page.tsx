"use client";
import Link from "next/link";
import { useState } from "react";
import { RoleGuard } from "@/components/auth/role_guard";
import { Button } from "@/components/common/button";
import { ConfirmDialog } from "@/components/common/confirm_dialog";
import { DataBoundary } from "@/components/common/data_boundary";
import { PageHead } from "@/components/common/page_head";
import { Row } from "@/components/common/row";
import { SectionHead } from "@/components/common/section_head";
import { StatusTag } from "@/components/common/status_tag";
import { TableWrapper } from "@/components/common/table_wrapper";
import { use_toast } from "@/components/common/toast";
import { TicketCard } from "@/components/concert/ticket_card";
import { api, api_data, query_string } from "@/services/api_service";
import { use_async_data } from "@/shared/hooks/use_async_data";
import { apply_api_error } from "@/shared/utils/error_utils";
import { format_datetime, format_money } from "@/shared/utils/formatters";
import type { Order, Paged, Ticket } from "@/types/api";

function MyTickets() {
  const toast = use_toast();
  const tickets = use_async_data((signal) => api_data<Ticket[]>("/tickets", { signal }), []);
  const orders = use_async_data((signal) => api<Paged<Order>>("/orders" + query_string({ page_size: 50 }), { signal }), []);
  const [refund, set_refund] = useState<Order | null>(null);
  const [busy, set_busy] = useState(false);
  const rows = orders.data?.data ?? [];

  const confirm_refund = async () => {
    if (!refund) return;
    set_busy(true);
    try {
      await api_data(`/orders/${refund.id}/refund`, { method: "POST", body: {} });
      toast.show("success", "Order Refunded");
      set_refund(null);
      tickets.reload();
      orders.reload();
    } catch (error) {
      apply_api_error(error, () => undefined, (message) => toast.show("error", message));
    } finally {
      set_busy(false);
    }
  };

  return (
    <>
      <PageHead title="My Tickets" subtitle="Show the QR code of each ticket at the door." actions={<Link href="/" className="button button_primary">Find Concerts</Link>} />
      <DataBoundary status={tickets.status} error={tickets.error} onRetry={tickets.reload} is_empty={(tickets.data?.length ?? 0) === 0} empty_title="No Tickets Yet" empty_body="Take a slot at a concert and your tickets will show here." empty_action={<Link href="/" className="button button_primary">Find Concerts</Link>}>
        <Row justify="center" wrap fill className="ticket_grid">
          {tickets.data?.map((ticket) => <TicketCard key={ticket.id} ticket={ticket} />)}
        </Row>
      </DataBoundary>
      <section className="card" aria-label="Orders">
        <SectionHead title="Orders" note="Refunds close 24 hours before the concert" />
        <DataBoundary status={orders.status} error={orders.error} onRetry={orders.reload} is_empty={rows.length === 0} empty_title="No Orders Yet">
          <TableWrapper label="Orders">
            <table className="data_table">
              <thead><tr><th data-align="left">Order</th><th data-align="left">Concert</th><th>Slots</th><th>Total</th><th>Status</th><th>Created</th><th>Actions</th></tr></thead>
              <tbody>
                {rows.map((order) => {
                  const hours = (new Date(order.starts_at).getTime() - Date.now()) / 3600000;
                  return (
                    <tr key={order.id}>
                      <td data-align="left">{order.order_no}</td>
                      <td data-align="left" title={order.concert_title}>{order.concert_title}</td>
                      <td>{order.ticket_count || order.slot_count}</td>
                      <td>{format_money(order.total_cents)}</td>
                      <td><StatusTag status={order.status} /></td>
                      <td>{format_datetime(order.created_at)}</td>
                      <td>
                        {order.status === "pending" && <Link href={`/checkout/${order.id}`} className="button button_primary">Pay</Link>}
                        {order.status === "paid" && <Button disabled={hours < 24} title={hours < 24 ? "Refunds closed" : undefined} onClick={() => set_refund(order)}>Refund</Button>}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </TableWrapper>
        </DataBoundary>
      </section>
      <ConfirmDialog open={refund !== null} title="Refund Order" message={refund ? `Refund ${refund.order_no}? Your slots will be released for other buyers.` : ""} confirm_label="Refund" danger loading={busy} onConfirm={confirm_refund} onClose={() => set_refund(null)} />
    </>
  );
}

export default function TicketsPage() {
  return <RoleGuard><MyTickets /></RoleGuard>;
}
