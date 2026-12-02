import Link from "next/link";
import { useRouter } from "next/router";
import { useEffect, useRef, useState } from "react";
import { Banner } from "@/components/common/banner";
import { Button } from "@/components/common/button";
import { ConfirmDialog } from "@/components/common/confirm_dialog";
import { ErrorState } from "@/components/common/error_state";
import { Row } from "@/components/common/row";
import { Skeleton } from "@/components/common/skeleton";
import { StatusTag } from "@/components/common/status_tag";
import { use_toast } from "@/components/common/toast";
import { PositionTrack } from "@/components/feature/position_track";
import { POLL_MS } from "@/config/app_config";
import { PublicLayout } from "@/layouts/public_layout";
import { api_get, api_post } from "@/services/api_service";
import { use_async_data } from "@/shared/hooks/use_async_data";
import { error_message } from "@/shared/utils/form_utils";
import { format_text } from "@/shared/utils/format_text";
import { format_clock } from "@/shared/utils/formatters";
import type { Ticket } from "@/types/models";

function StatusPanel({ ticket }: { ticket: Ticket }) {
  const counter_name = ticket.counter?.name ?? "the counter";
  if (ticket.status === "serving") {
    return (
      <div className="ticket_panel ticket_panel_go" aria-live="assertive">
        <strong>{format_text("It is your turn")}</strong>
        <span>{format_text(`Please go to ${counter_name} now.`)}</span>
        {ticket.recall_count > 0 ? <span className="muted">{format_text("Your number was called again.")}</span> : null}
      </div>
    );
  }
  if (ticket.status === "waiting") {
    return (
      <div className={["ticket_panel", ticket.is_next ? "ticket_panel_next" : ""].join(" ")} aria-live="polite">
        <strong>{format_text(ticket.is_next ? "You are next" : `${ticket.ahead} ${ticket.ahead === 1 ? "person" : "people"} ahead of you`)}</strong>
        <span className="muted">{format_text(`About ${ticket.wait_minutes ?? 1} min at ${counter_name}.`)}</span>
        <PositionTrack ahead={ticket.ahead} />
      </div>
    );
  }
  const text: Record<string, string> = {
    done: "All done. Thank you for banking with us.",
    skipped: "Your number was called while you were away. Please get a new number.",
    cancelled: "This number was cancelled.",
  };
  return <div className="ticket_panel"><span>{format_text(text[ticket.status] ?? "")}</span></div>;
}

export default function TicketPage() {
  const router = useRouter();
  const toast = use_toast();
  const token = typeof router.query.token === "string" ? router.query.token : "";
  const ticket = use_async_data((signal) => (token ? api_get<{ ticket: Ticket }>(`/public/tickets/${token}`, signal) : Promise.reject(new DOMException("wait", "AbortError"))), [token], POLL_MS / 2);
  const data = ticket.data?.ticket ?? null;
  const [cancel_open, set_cancel_open] = useState(false);
  const [busy, set_busy] = useState(false);
  const previous = useRef<string>("");

  useEffect(() => {
    if (!data) return;
    const key = `${data.status}:${data.is_next}:${data.recall_count}`;
    if (previous.current && previous.current !== key && (data.status === "serving" || data.is_next)) {
      try {
        navigator.vibrate?.([200, 100, 200]);
      } catch {}
    }
    previous.current = key;
  }, [data]);

  async function cancel() {
    set_busy(true);
    try {
      await api_post(`/public/tickets/${token}/cancel`);
      set_cancel_open(false);
      toast("Your number was cancelled.");
      ticket.reload();
    } catch (error) {
      toast(error_message(error), "error");
    } finally {
      set_busy(false);
    }
  }

  return (
    <PublicLayout>
      <div className="narrow_frame">
        {ticket.status === "loading" ? <Skeleton rows={4} height="6rem" /> : null}
        {ticket.status === "error" ? <ErrorState message={ticket.error?.message ?? ""} onRetry={ticket.reload} /> : null}
        {data ? (
          <>
            <section className={["slip", `slip_${data.status}`].join(" ")} aria-label="Your queue number">
              <div className="card_row">
                <span className="muted">{format_text("Your queue number")}</span>
                <StatusTag value={data.status} />
              </div>
              <div className="slip_number">{data.number}</div>
              <dl className="meta_list">
                <div><dt>{format_text("Name")}</dt><dd>{data.customer_name}</dd></div>
                <div><dt>{format_text("Transaction")}</dt><dd>{format_text(data.service.name)}</dd></div>
                <div><dt>{format_text("Counter")}</dt><dd>{data.counter ? format_text(data.counter.name) : "Not Assigned"}</dd></div>
                <div><dt>{format_text("Issued")}</dt><dd>{format_clock(data.issued_at)}</dd></div>
              </dl>
            </section>
            <StatusPanel ticket={data} />
            {data.status === "waiting" ? <Banner kind="info">Keep this page open to follow your turn.</Banner> : null}
            <Row justify="between">
              {data.status === "waiting" ? <Button variant="danger" onClick={() => set_cancel_open(true)}>Cancel Number</Button> : null}
              <Link href="/kiosk" className="button button_primary">{format_text(data.status === "waiting" || data.status === "serving" ? "New Number" : "Get Another Number")}</Link>
            </Row>
            <ConfirmDialog open={cancel_open} title="Cancel Number" message="You will leave the line and lose your place." action_label="Cancel Number" danger loading={busy} onConfirm={() => void cancel()} onClose={() => set_cancel_open(false)} />
          </>
        ) : null}
      </div>
    </PublicLayout>
  );
}
