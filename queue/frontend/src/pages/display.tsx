import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { BackLink } from "@/components/common/back_link";
import { EmptyState } from "@/components/common/empty_state";
import { ErrorState } from "@/components/common/error_state";
import { Logo } from "@/components/common/logo";
import { Skeleton } from "@/components/common/skeleton";
import { StatusTag } from "@/components/common/status_tag";
import { QueueLine } from "@/components/feature/queue_line";
import { APP_NAME, DISPLAY_POLL_MS } from "@/config/app_config";
import { PublicLayout } from "@/layouts/public_layout";
import { api_get } from "@/services/api_service";
import { use_async_data } from "@/shared/hooks/use_async_data";
import { format_text } from "@/shared/utils/format_text";
import { format_number } from "@/shared/utils/formatters";
import { use_auth } from "@/state/auth_context";
import type { DisplayCounter, DisplayData } from "@/types/models";

const CLOCK = new Intl.DateTimeFormat("en-US", { hour: "numeric", minute: "2-digit", second: "2-digit" });

function DisplayRow({ counter }: { counter: DisplayCounter }) {
  const serving = counter.now_serving;
  const off = counter.status !== "open";
  return (
    <div className={["display_row", serving ? "display_row_live" : "", off ? "display_row_off" : ""].join(" ")} role="row">
      <div className="display_cell display_cell_counter" role="cell">
        <h2>{format_text(counter.name)}</h2>
        <StatusTag value={counter.status} />
      </div>
      <div className="display_cell display_cell_now" role="cell" aria-live="polite">
        {serving ? <span className="display_number">{serving.number}</span> : <span className="display_idle">{format_text(counter.status === "open" ? "Ready For The Next Customer" : counter.status === "break" ? "On Break" : "Counter Closed")}</span>}
        <span className="display_services">{counter.services.map((service) => service.code).join(" · ")}</span>
      </div>
      <div className="display_cell display_cell_line" role="cell">
        <QueueLine items={counter.line} max={5} empty={off ? "Closed" : "Nobody in line"} />
      </div>
      <div className="display_cell display_cell_count" role="cell">
        <span className="display_count">{format_number(counter.waiting_count)}</span>
        <span className="display_cell_label">{format_text("Waiting")}</span>
      </div>
      <div className="display_cell display_cell_count" role="cell">
        <span className="display_count">{format_number(counter.done_count)}</span>
        <span className="display_cell_label">{format_text("Served")}</span>
      </div>
    </div>
  );
}

export default function DisplayPage() {
  const { user } = use_auth();
  const board = use_async_data((signal) => api_get<DisplayData>("/display", signal), [], DISPLAY_POLL_MS);
  const data = board.data;
  const [now, set_now] = useState<Date | null>(null);
  const [flash, set_flash] = useState(false);
  const last_call = useRef("");

  useEffect(() => {
    set_now(new Date());
    const timer = window.setInterval(() => set_now(new Date()), 1000);
    return () => window.clearInterval(timer);
  }, []);

  const latest = data?.recent[0] ?? null;
  useEffect(() => {
    if (!latest) return;
    const key = `${latest.number}:${latest.called_at}:${latest.recall_count}`;
    if (last_call.current && last_call.current !== key) {
      set_flash(true);
      const timer = window.setTimeout(() => set_flash(false), 4000);
      last_call.current = key;
      return () => window.clearTimeout(timer);
    }
    last_call.current = key;
    return undefined;
  }, [latest]);

  return (
    <PublicLayout bar={false}>
      <div className="display_frame">
        <header className="display_head">
          <div className="display_brand"><Logo size={40} /><div><strong>{APP_NAME}</strong><span className="muted">{format_text("Queue display")}</span></div></div>
          <div className="display_clock" aria-live="off">{now ? CLOCK.format(now) : ""}</div>
          <div className="display_tools"><BackLink href={user ? "/home" : "/"} /><Link href="/kiosk" className="button button_primary">{format_text("Get a Number")}</Link></div>
        </header>

        {board.status === "loading" ? <Skeleton rows={4} height="5rem" /> : null}
        {board.status === "error" ? <ErrorState message={board.error?.message ?? ""} onRetry={board.reload} /> : null}

        {data ? (
          <>
            <section className={["call_banner", flash ? "call_banner_flash" : ""].join(" ")} aria-live="assertive" aria-label="Now calling">
              {latest ? (
                <>
                  <div className="call_cell"><span className="call_label">{format_text("Now calling")}</span><span className="call_number">{latest.number}</span></div>
                  <div className="call_cell"><span className="call_label">{format_text("Please proceed to")}</span><span className="call_counter">{format_text(latest.counter_name)}</span></div>
                  <div className="call_cell"><span className="call_label">{format_text("Transaction")}</span><span className="call_service">{format_text(latest.service_name)}</span></div>
                </>
              ) : (
                <div className="call_cell call_cell_empty"><span className="call_label">{format_text("Now calling")}</span><span className="display_idle">{format_text("Waiting for the first call")}</span></div>
              )}
            </section>

            <div className="display_summary" aria-label="Summary">
              <span><strong>{data.totals.waiting}</strong> {format_text("Waiting")}</span>
              <span><strong>{data.totals.serving}</strong> {format_text("Being served")}</span>
              <span><strong>{data.totals.done}</strong> {format_text("Served today")}</span>
            </div>

            {data.counters.length === 0 ? <EmptyState icon="counter" title="No Counters" body="An admin needs to set up the counters." /> : (
              <div className="display_panel" role="table" aria-label="Counters">
                <div className="display_columns" role="row">
                  <span role="columnheader">{format_text("Counter")}</span>
                  <span role="columnheader">{format_text("Now Serving")}</span>
                  <span role="columnheader">{format_text("Line")}</span>
                  <span role="columnheader">{format_text("Waiting")}</span>
                  <span role="columnheader">{format_text("Served")}</span>
                </div>
                {data.counters.map((counter) => <DisplayRow key={counter.id} counter={counter} />)}
              </div>
            )}

            {data.recent.length > 1 ? (
              <section className="recent_calls" aria-label="Recent calls">
                <span className="board_line_label">{format_text("Recent calls")}</span>
                <div className="board_line_chips">
                  {data.recent.slice(1).map((call) => <span key={`${call.number}_${call.called_at}`} className="board_chip">{call.number} → {call.counter_name}</span>)}
                </div>
              </section>
            ) : null}
          </>
        ) : null}
      </div>
    </PublicLayout>
  );
}
