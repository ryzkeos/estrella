import { useEffect, useState } from "react";
import { Button } from "@/components/common/button";
import { DateField } from "@/components/common/date_field";
import { EmptyState } from "@/components/common/empty_state";
import { ErrorState } from "@/components/common/error_state";
import { PageHead } from "@/components/common/page_head";
import { Row } from "@/components/common/row";
import { SelectField } from "@/components/common/select_field";
import { Skeleton } from "@/components/common/skeleton";
import { StatusTag } from "@/components/common/status_tag";
import { TableWrapper } from "@/components/common/table_wrapper";
import { TextField } from "@/components/common/text_field";
import { AppLayout } from "@/layouts/app_layout";
import { api_get, query_string } from "@/services/api_service";
import { use_async_data } from "@/shared/hooks/use_async_data";
import { format_clock, today_iso } from "@/shared/utils/formatters";
import type { CounterState, ServiceRecord, Ticket } from "@/types/models";

const PAGE_SIZE = 15;
const STATUS_OPTIONS = ["waiting", "serving", "done", "skipped", "cancelled"].map((value) => ({ value, label: value }));

export default function AdminTicketsPage() {
  const [date, set_date] = useState(today_iso());
  const [status, set_status] = useState("");
  const [service_id, set_service_id] = useState("");
  const [counter_id, set_counter_id] = useState("");
  const [search, set_search] = useState("");
  const [debounced, set_debounced] = useState("");
  const [offset, set_offset] = useState(0);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      set_debounced(search.trim());
      set_offset(0);
    }, 300);
    return () => window.clearTimeout(timer);
  }, [search]);

  const services = use_async_data((signal) => api_get<{ services: ServiceRecord[] }>("/services", signal), []);
  const counters = use_async_data((signal) => api_get<{ counters: CounterState[] }>("/counters", signal), []);
  const tickets = use_async_data(
    (signal) => api_get<{ tickets: Ticket[]; total: number }>(`/tickets${query_string({ date, status, service_id, counter_id, q: debounced, limit: PAGE_SIZE, offset })}`, signal),
    [date, status, service_id, counter_id, debounced, offset],
  );
  const total = tickets.data?.total ?? 0;
  const pages = Math.max(Math.ceil(total / PAGE_SIZE), 1);
  const page = Math.min(Math.floor(offset / PAGE_SIZE) + 1, pages);
  const reset = <T,>(setter: (value: T) => void) => (value: T) => {
    setter(value);
    set_offset(0);
  };

  return (
    <AppLayout roles={["admin"]}>
      <PageHead title="Tickets" subtitle="Every number issued, with who served it and how long it took." />
      <div className="filter_row">
        <DateField label="Date" min_year={new Date().getFullYear() - 2} max_year={new Date().getFullYear()} clearable={false} value={date} onChange={reset((value: string) => set_date(value || today_iso()))} />
        <SelectField label="Status" value={status} onChange={reset(set_status)} options={STATUS_OPTIONS} placeholder="All" />
        <SelectField label="Transaction" value={service_id} onChange={reset(set_service_id)} options={(services.data?.services ?? []).map((service) => ({ value: String(service.id), label: `${service.code} · ${service.name}` }))} placeholder="All" />
        <SelectField label="Counter" value={counter_id} onChange={reset(set_counter_id)} options={(counters.data?.counters ?? []).map((counter) => ({ value: String(counter.id), label: counter.name }))} placeholder="All" />
        <TextField label="Search Number Or Name" type="search" value={search} onChange={set_search} />
      </div>
      {tickets.status === "loading" ? <Skeleton rows={6} /> : null}
      {tickets.status === "error" ? <ErrorState message={tickets.error?.message ?? ""} onRetry={tickets.reload} /> : null}
      {tickets.status === "success" && (tickets.data?.tickets.length ?? 0) === 0 ? <EmptyState icon="ticket" title="No Tickets Found" body="Try another date or filter." /> : null}
      {(tickets.data?.tickets.length ?? 0) > 0 ? (
        <>
          <TableWrapper label="Tickets">
            <table>
              <thead><tr><th>Number</th><th>Customer</th><th>Transaction</th><th>Counter</th><th data-align="center">Status</th><th data-align="center">Issued</th><th data-align="center">Called</th><th data-align="center">Done</th></tr></thead>
              <tbody>
                {tickets.data!.tickets.map((ticket) => (
                  <tr key={ticket.id}>
                    <td><strong>{ticket.number}</strong></td>
                    <td title={ticket.customer_name}>{ticket.customer_name}</td>
                    <td>{ticket.service.name}</td>
                    <td>{ticket.counter?.name ?? "None"}</td>
                    <td data-align="center"><StatusTag value={ticket.status} /></td>
                    <td data-align="center" data-numeric>{format_clock(ticket.issued_at)}</td>
                    <td data-align="center" data-numeric>{ticket.called_at ? format_clock(ticket.called_at) : "–"}</td>
                    <td data-align="center" data-numeric>{ticket.completed_at ? format_clock(ticket.completed_at) : "–"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </TableWrapper>
          <Row justify="between">
            <Button disabled={offset === 0} onClick={() => set_offset(Math.max(offset - PAGE_SIZE, 0))}>Previous</Button>
            <span className="pager_label muted" aria-live="polite">{page} / {pages}</span>
            <Button disabled={offset + PAGE_SIZE >= total} onClick={() => set_offset(offset + PAGE_SIZE)}>Next</Button>
          </Row>
        </>
      ) : null}
    </AppLayout>
  );
}
