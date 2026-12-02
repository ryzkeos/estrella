import { useState } from "react";
import { DateField } from "@/components/common/date_field";
import { EmptyState } from "@/components/common/empty_state";
import { ErrorState } from "@/components/common/error_state";
import { PageHead } from "@/components/common/page_head";
import { SectionHead } from "@/components/common/section_head";
import { Skeleton } from "@/components/common/skeleton";
import { StatusTag } from "@/components/common/status_tag";
import { TableWrapper } from "@/components/common/table_wrapper";
import { BarChart } from "@/components/feature/bar_chart";
import { QueueLine } from "@/components/feature/queue_line";
import { AppLayout } from "@/layouts/app_layout";
import { api_get, query_string } from "@/services/api_service";
import { use_async_data } from "@/shared/hooks/use_async_data";
import { format_text } from "@/shared/utils/format_text";
import { format_date, format_minutes, today_iso } from "@/shared/utils/formatters";
import type { CounterState, ReportSummary } from "@/types/models";

export default function AdminDashboardPage() {
  const [date, set_date] = useState(today_iso());
  const is_today = date === today_iso();
  const report = use_async_data((signal) => api_get<ReportSummary>(`/reports/summary${query_string({ date })}`, signal), [date], is_today ? 6000 : undefined);
  const lines = use_async_data((signal) => api_get<{ counters: CounterState[] }>("/lines", signal), [], 4000);
  const data = report.data;
  const hours = data ? data.by_hour.filter((row) => (row.hour >= 8 && row.hour <= 17) || row.count > 0) : [];

  return (
    <AppLayout roles={["admin"]}>
      <PageHead title="Dashboard" subtitle={`Queue activity for ${format_date(date)}.`} />
      <div className="filter_row">
        <DateField label="Report Date" min_year={new Date().getFullYear() - 2} max_year={new Date().getFullYear()} clearable={false} value={date} onChange={(value) => set_date(value || today_iso())} />
      </div>

      {report.status === "loading" ? <Skeleton rows={3} height="5rem" /> : null}
      {report.status === "error" ? <ErrorState message={report.error?.message ?? ""} onRetry={report.reload} /> : null}

      {data ? (
        <>
          <div className="stat_grid">
            <div className="stat_card"><span className="muted">{format_text("Issued")}</span><span className="stat_value">{data.totals.issued}</span></div>
            <div className="stat_card"><span className="muted">{format_text("Waiting")}</span><span className="stat_value">{data.totals.waiting}</span></div>
            <div className="stat_card"><span className="muted">{format_text("Serving")}</span><span className="stat_value">{data.totals.serving}</span></div>
            <div className="stat_card"><span className="muted">{format_text("Served")}</span><span className="stat_value">{data.totals.done}</span></div>
            <div className="stat_card"><span className="muted">{format_text("Avg wait")}</span><span className="stat_value stat_small">{format_minutes(data.totals.avg_wait)}</span></div>
            <div className="stat_card"><span className="muted">{format_text("Avg service")}</span><span className="stat_value stat_small">{format_minutes(data.totals.avg_service)}</span></div>
          </div>

          {is_today ? (
            <div className="page_block">
              <SectionHead title="Lines Right Now" note="Front to rear" />
              {lines.status === "success" && (lines.data?.counters.length ?? 0) === 0 ? <EmptyState icon="counter" title="No Counters" body="Create a counter in Counters." /> : null}
              <div className="display_panel" role="table" aria-label="Lines">
                {(lines.data?.counters ?? []).map((counter) => (
                  <div key={counter.id} className={["display_row", "admin_line_row", counter.now_serving ? "display_row_live" : "", counter.status !== "open" ? "display_row_off" : ""].join(" ")} role="row">
                    <div className="display_cell display_cell_counter" role="cell"><h2>{format_text(counter.name)}</h2><StatusTag value={counter.status} /></div>
                    <div className="display_cell display_cell_now" role="cell">
                      {counter.now_serving ? <span className="display_number">{counter.now_serving.number}</span> : <span className="display_idle">{format_text(counter.status === "open" ? "Ready" : "Not taking customers")}</span>}
                      <span className="display_services">{counter.teller?.name ?? "No teller"}</span>
                    </div>
                    <div className="display_cell display_cell_line" role="cell"><QueueLine items={counter.line.map((ticket) => ({ number: ticket.number, name: ticket.customer_name }))} max={6} /></div>
                    <div className="display_cell display_cell_count" role="cell"><span className="display_count">{counter.waiting_count}</span><span className="display_cell_label">{format_text("Waiting")}</span></div>
                  </div>
                ))}
              </div>
            </div>
          ) : null}

          <div className="chart_row">
            <section className="info_card" aria-label="Tickets by hour">
              <SectionHead title="Tickets By Hour" />
              <BarChart label="Tickets issued by hour" data={hours.map((row) => ({ label: `${row.hour}`, value: row.count }))} />
            </section>
            <section className="info_card" aria-label="Last 7 days">
              <SectionHead title="Last 7 Days" />
              <BarChart label="Tickets issued in the last seven days" data={data.daily.map((row) => ({ label: row.date.slice(5), value: row.issued }))} />
            </section>
          </div>

          <div className="table_row">
            <div className="table_cell">
              <SectionHead title="By Transaction" />
              <TableWrapper label="By transaction">
                <table>
                  <thead><tr><th>Code</th><th>Transaction</th><th data-align="center">Issued</th><th data-align="center">Served</th></tr></thead>
                  <tbody>{data.by_service.map((row) => <tr key={row.code}><td><strong>{row.code}</strong></td><td>{row.name}</td><td data-align="center" data-numeric>{row.issued}</td><td data-align="center" data-numeric>{row.done}</td></tr>)}</tbody>
                </table>
              </TableWrapper>
            </div>
            <div className="table_cell">
              <SectionHead title="By Counter" />
              <TableWrapper label="By counter">
                <table>
                  <thead><tr><th>Counter</th><th data-align="center">Handled</th><th data-align="center">Served</th><th data-align="center">Avg Service</th></tr></thead>
                  <tbody>{data.by_counter.map((row) => <tr key={row.number}><td>{row.name}</td><td data-align="center" data-numeric>{row.handled}</td><td data-align="center" data-numeric>{row.done}</td><td data-align="center" data-numeric>{format_minutes(row.avg_service)}</td></tr>)}</tbody>
                </table>
              </TableWrapper>
            </div>
          </div>
        </>
      ) : null}
    </AppLayout>
  );
}
