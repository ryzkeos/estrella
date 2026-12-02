"use client";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useState } from "react";
import { RoleGuard } from "@/components/auth/role_guard";
import { Banner } from "@/components/common/banner";
import { Button } from "@/components/common/button";
import { Countdown } from "@/components/common/countdown";
import { DataBoundary } from "@/components/common/data_boundary";
import { DetailList } from "@/components/common/detail_list";
import { PageHead } from "@/components/common/page_head";
import { Row } from "@/components/common/row";
import { SectionHead } from "@/components/common/section_head";
import { SelectField } from "@/components/common/select_field";
import { StatusTag } from "@/components/common/status_tag";
import { TableWrapper } from "@/components/common/table_wrapper";
import { use_toast } from "@/components/common/toast";
import { api_data } from "@/services/api_service";
import { use_async_data } from "@/shared/hooks/use_async_data";
import { apply_api_error } from "@/shared/utils/error_utils";
import { format_datetime, format_money, seat_name } from "@/shared/utils/formatters";
import type { Order, PaymentMethod } from "@/types/api";

const METHODS = [{ value: "card", label: "Credit Or Debit Card" }, { value: "ewallet", label: "E-Wallet" }, { value: "bank", label: "Bank Transfer" }];

function Checkout() {
  const params = useParams<{ id: string }>();
  const id = Number(params.id);
  const router = useRouter();
  const toast = use_toast();
  const order = use_async_data((signal) => api_data<Order>(`/orders/${id}`, { signal }), [id]);
  const [method, set_method] = useState<string>("card");
  const [error, set_error] = useState("");
  const [busy, set_busy] = useState<"" | "pay" | "cancel">("");
  const data = order.data;

  const act = async (kind: "pay" | "cancel") => {
    if (busy) return;
    if (kind === "pay" && !method) { set_error("Choose A Payment Method"); return; }
    set_error("");
    set_busy(kind);
    try {
      await api_data(`/orders/${id}/${kind}`, { method: "POST", body: kind === "pay" ? { method: method as PaymentMethod } : {} });
      if (kind === "cancel") { toast.show("info", "Reservation Cancelled"); router.replace(`/concerts/${data?.concert_id ?? ""}`); return; }
      toast.show("success", "Payment Received");
      order.reload();
    } catch (failure) {
      apply_api_error(failure, () => undefined, (message) => toast.show("error", message));
      order.reload();
    } finally {
      set_busy("");
    }
  };

  return (
    <>
      <PageHead title="Checkout" subtitle="Complete your payment before the reservation expires." />
      <DataBoundary status={order.status} error={order.error} onRetry={order.reload} is_empty={!data} empty_title="Order Not Found" skeleton_lines={5}>
        {data && (
          <Row justify="center" wrap fill className="card_grid">
            <section className="card card_form" aria-label="Order Summary">
              <SectionHead title={data.concert_title} note={<StatusTag status={data.status} />} />
              <div className="checkout_summary">
                <DetailList items={[["Order", data.order_no], ["Artist", data.artist], ["Date", format_datetime(data.starts_at)], ["Venue", `${data.venue}, ${data.city}`]]} />
                <TableWrapper label="Your Seats">
                  <table className="data_table" style={{ minWidth: "26rem" }}>
                    <thead><tr><th data-align="left">Seat</th><th>Section</th><th>Price</th></tr></thead>
                    <tbody>
                      {data.items.map((item) => (
                        <tr key={item.slot_id}><td data-align="left">{seat_name(item.label)}</td><td>{item.section_name}</td><td>{format_money(item.price_cents)}</td></tr>
                      ))}
                    </tbody>
                  </table>
                </TableWrapper>
              </div>
              <div className="total_line"><span>Total</span><span>{format_money(data.total_cents)}</span></div>
            </section>
            <section className="card card_form" aria-label="Payment">
              <SectionHead title="Payment" note={data.status === "pending" && data.expires_at ? <Countdown until={data.expires_at} onExpire={order.reload} /> : undefined} />
              {data.status === "pending" ? (
                <>
                  <div className="stack">
                    <Banner kind="info">This is a demo checkout. No real payment is taken.</Banner>
                    <SelectField label="Payment Method" value={method} onChange={set_method} options={METHODS} error={error} />
                  </div>
                  <Row justify="between" fill>
                    <Button loading={busy === "cancel"} disabled={busy === "pay"} onClick={() => act("cancel")}>Cancel Reservation</Button>
                    <Button variant="primary" icon="check" loading={busy === "pay"} disabled={busy === "cancel"} onClick={() => act("pay")}>{`Pay ${format_money(data.total_cents)}`}</Button>
                  </Row>
                </>
              ) : (
                <>
                  <Banner kind={data.status === "paid" ? "success" : "warning"}>
                    {data.status === "paid" ? "Payment complete. Your tickets are ready." : data.status === "expired" ? "The reservation expired and the seats were released." : data.status === "refunded" ? "This order was refunded." : "This reservation was cancelled."}
                  </Banner>
                  <Row justify="between" fill>
                    <Link href={`/concerts/${data.concert_id}`} className="button button_secondary">Back To Concert</Link>
                    <Link href="/tickets" className="button button_primary">My Tickets</Link>
                  </Row>
                </>
              )}
            </section>
          </Row>
        )}
      </DataBoundary>
    </>
  );
}

export default function CheckoutPage() {
  return <RoleGuard><Checkout /></RoleGuard>;
}
