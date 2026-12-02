import { useEffect, useMemo, useState } from "react";
import { Banner } from "@/components/common/banner";
import { Button } from "@/components/common/button";
import { ConfirmDialog } from "@/components/common/confirm_dialog";
import { EmptyState } from "@/components/common/empty_state";
import { ErrorState } from "@/components/common/error_state";
import { IconButton } from "@/components/common/icon_button";
import { PageHead } from "@/components/common/page_head";
import { Row } from "@/components/common/row";
import { SectionHead } from "@/components/common/section_head";
import { SelectField } from "@/components/common/select_field";
import { Skeleton } from "@/components/common/skeleton";
import { StatusTag } from "@/components/common/status_tag";
import { TableWrapper } from "@/components/common/table_wrapper";
import { TextField } from "@/components/common/text_field";
import { use_toast } from "@/components/common/toast";
import { AppLayout } from "@/layouts/app_layout";
import { api_get, api_post } from "@/services/api_service";
import { use_async_data } from "@/shared/hooks/use_async_data";
import { apply_api_error, error_message } from "@/shared/utils/form_utils";
import { format_text } from "@/shared/utils/format_text";
import { format_clock } from "@/shared/utils/formatters";
import { use_auth } from "@/state/auth_context";
import type { CounterState, CounterStatus, ServiceRecord, Ticket } from "@/types/models";

function elapsed(since: string | null, now: number): string {
  if (!since) return "0:00";
  const seconds = Math.max(Math.floor((now - new Date(since).getTime()) / 1000), 0);
  return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`;
}

const STATUS_BUTTONS: { value: CounterStatus; label: string }[] = [
  { value: "open", label: "Open" },
  { value: "break", label: "Break" },
  { value: "closed", label: "Closed" },
];

export default function CounterPage() {
  const { user } = use_auth();
  const toast = use_toast();
  const is_admin = user?.role === "admin";
  const [selected, set_selected] = useState("");
  const [busy, set_busy] = useState(false);
  const [now, set_now] = useState(() => Date.now());
  const [cancel_target, set_cancel_target] = useState<Ticket | null>(null);
  const [walk_name, set_walk_name] = useState("");
  const [walk_service, set_walk_service] = useState("");
  const [walk_errors, set_walk_errors] = useState<Record<string, string>>({});
  const [issued, set_issued] = useState<Ticket | null>(null);

  const data = use_async_data(
    async (signal) => {
      if (is_admin) return (await api_get<{ counters: CounterState[] }>("/counters", signal)).counters;
      const result = await api_get<{ counter: CounterState | null }>("/counters/mine", signal);
      return result.counter ? [result.counter] : [];
    },
    [is_admin],
    3000,
  );
  const services = use_async_data((signal) => api_get<{ services: ServiceRecord[] }>("/services", signal), []);
  const counters = data.data ?? [];

  useEffect(() => {
    if (!selected && counters.length > 0) set_selected(String((counters.find((counter) => counter.status === "open") ?? counters[0])!.id));
  }, [counters, selected]);

  useEffect(() => {
    const timer = window.setInterval(() => set_now(Date.now()), 1000);
    return () => window.clearInterval(timer);
  }, []);

  const counter = counters.find((item) => String(item.id) === selected) ?? null;
  const active_services = useMemo(() => (services.data?.services ?? []).filter((service) => service.active), [services.data]);
  const serving = counter?.now_serving ?? null;
  const open = counter?.status === "open";

  async function run(action: () => Promise<unknown>, message: string) {
    set_busy(true);
    try {
      await action();
      if (message) toast(message);
      data.reload();
    } catch (error) {
      toast(error_message(error), "error");
    } finally {
      set_busy(false);
    }
  }

  async function issue(event: React.FormEvent) {
    event.preventDefault();
    if (!counter || busy) return;
    set_busy(true);
    set_walk_errors({});
    try {
      const result = await api_post<{ ticket: Ticket }>(`/counters/${counter.id}/issue`, { service_id: Number(walk_service) || undefined, customer_name: walk_name });
      set_issued(result.ticket);
      set_walk_name("");
      data.reload();
    } catch (error) {
      apply_api_error(error, set_walk_errors, toast);
    } finally {
      set_busy(false);
    }
  }

  return (
    <AppLayout roles={["teller", "admin"]}>
      <PageHead title={counter ? counter.name : "Counter Desk"} subtitle={counter ? `${counter.services.map((service) => service.name).join(", ")}` : "Call the next customer in line."} actions={counter ? <StatusTag value={counter.status} /> : undefined} />
      {data.status === "loading" ? <Skeleton rows={5} /> : null}
      {data.status === "error" ? <ErrorState message={data.error?.message ?? ""} onRetry={data.reload} /> : null}
      {data.status === "success" && counters.length === 0 ? <EmptyState icon="counter" title="No Counter Assigned" body={is_admin ? "Create a counter in Counters first." : "Ask an admin to assign a counter to you."} /> : null}

      {counter ? (
        <>
          {is_admin ? (
            <div className="filter_row">
              <SelectField label="Counter" value={selected} onChange={set_selected} options={counters.map((item) => ({ value: String(item.id), label: `${item.name} (${item.status})` }))} />
            </div>
          ) : null}

          <Row justify="between" className="status_switch">
            {STATUS_BUTTONS.map((item) => (
              <Button key={item.value} variant={counter.status === item.value ? "primary" : "secondary"} aria-pressed={counter.status === item.value} disabled={busy} onClick={() => counter.status !== item.value && void run(() => api_post(`/counters/${counter.id}/status`, { status: item.value }), `Counter ${item.label.toLowerCase()}.`)}>{item.label}</Button>
            ))}
          </Row>
          {counter.status !== "open" ? <Banner kind="warning">This counter is not taking customers. Open it to serve the line.</Banner> : null}

          <div className="console_grid">
            <div className="console_main">
              <section className={["serving_panel", serving ? "serving_panel_live" : ""].join(" ")} aria-label="Now serving" aria-live="polite">
                <span className="muted">{format_text("Now serving")}</span>
                {serving ? (
                  <>
                    <span className="serving_number">{serving.number}</span>
                    <span className="serving_name">{serving.customer_name}</span>
                    <span className="muted">{format_text(serving.service.name)} · {elapsed(serving.called_at, now)}{serving.recall_count > 0 ? ` · Called ${serving.recall_count + 1} times` : ""}</span>
                  </>
                ) : (
                  <span className="serving_empty">{format_text(counter.waiting_count > 0 ? `${counter.waiting_count} waiting. Call the next customer.` : "Nobody at the counter")}</span>
                )}
              </section>
              <Row justify="between">
                <Button variant="primary" icon="megaphone" loading={busy} disabled={!open || Boolean(serving) || counter.waiting_count === 0} title={!open ? "Open the counter first." : serving ? "Finish the current customer first." : counter.waiting_count === 0 ? "Nobody is waiting." : undefined} onClick={() => void run(() => api_post(`/counters/${counter.id}/serve_next`), "")}>Serve Next</Button>
              </Row>
              <Row justify="between">
                <Button icon="refresh" disabled={!serving || busy} onClick={() => void run(() => api_post(`/counters/${counter.id}/recall`), "Customer called again.")}>Recall</Button>
                <Button icon="check" disabled={!serving || busy} onClick={() => void run(() => api_post(`/counters/${counter.id}/complete`), "Customer served.")}>Complete</Button>
                <Button variant="danger" icon="skip" disabled={!serving || busy} onClick={() => void run(() => api_post(`/counters/${counter.id}/skip`), "Marked as no show.")}>No Show</Button>
              </Row>

              <div className="stat_grid">
                <div className="stat_card"><span className="muted">{format_text("Waiting")}</span><span className="stat_value">{counter.waiting_count}</span></div>
                <div className="stat_card"><span className="muted">{format_text("Served today")}</span><span className="stat_value">{counter.done_count}</span></div>
                <div className="stat_card"><span className="muted">{format_text("No shows")}</span><span className="stat_value">{counter.skipped_count}</span></div>
                <div className="stat_card"><span className="muted">{format_text("Avg service")}</span><span className="stat_value">{counter.avg_service_minutes === null ? "–" : `${counter.avg_service_minutes}m`}</span></div>
              </div>

              <form className="card" onSubmit={(event) => void issue(event)} noValidate>
                <SectionHead title="Issue a number" note="Walk-in customer" />
                <TextField label="Customer Name" value={walk_name} onChange={set_walk_name} error={walk_errors.customer_name} maxLength={60} />
                <SelectField label="Transaction" value={walk_service} onChange={set_walk_service} options={active_services.map((service) => ({ value: String(service.id), label: `${service.code} · ${service.name}` }))} placeholder="Select" error={walk_errors.service_id} />
                <Row justify="between"><Button type="submit" variant="primary" icon="ticket" loading={busy}>Issue Number</Button></Row>
                {issued ? <Banner kind="success">{`${issued.number} for ${issued.customer_name}: go to ${issued.counter?.name ?? "the counter"}, ${issued.ahead} ahead.`}</Banner> : null}
              </form>
            </div>

            <div className="console_line">
              <SectionHead title="Line" note={`${counter.waiting_count} waiting`} />
              {counter.line.length === 0 ? (
                <EmptyState icon="queue" title="Nobody In Line" body="New numbers join at the rear." />
              ) : (
                <TableWrapper label="Waiting line">
                  <table>
                    <thead>
                      <tr>
                        <th data-align="center">Pos</th>
                        <th>Number</th>
                        <th>Customer</th>
                        <th>Transaction</th>
                        <th data-align="center">Since</th>
                        <th data-align="center">Cancel</th>
                      </tr>
                    </thead>
                    <tbody>
                      {counter.line.map((ticket, index) => (
                        <tr key={ticket.id} className={index === 0 ? "row_next" : ""}>
                          <td data-align="center" data-numeric>{index === 0 ? <StatusTag value="waiting" label="Next" /> : index + 1}</td>
                          <td><strong>{ticket.number}</strong></td>
                          <td title={ticket.customer_name}>{ticket.customer_name}</td>
                          <td>{ticket.service.name}</td>
                          <td data-align="center" data-numeric>{format_clock(ticket.issued_at)}</td>
                          <td data-align="center"><span className="table_actions"><IconButton icon="x" label="Cancel Ticket" danger onClick={() => set_cancel_target(ticket)} /></span></td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </TableWrapper>
              )}
            </div>
          </div>
        </>
      ) : null}

      <ConfirmDialog
        open={Boolean(cancel_target)}
        title="Cancel Ticket"
        message={`${cancel_target?.number ?? ""} for ${cancel_target?.customer_name ?? ""} will leave the line.`}
        action_label="Cancel Ticket"
        danger
        loading={busy}
        onClose={() => set_cancel_target(null)}
        onConfirm={() => {
          const target = cancel_target;
          set_cancel_target(null);
          if (target) void run(() => api_post(`/tickets/${target.id}/cancel`), "Ticket cancelled.");
        }}
      />
    </AppLayout>
  );
}
