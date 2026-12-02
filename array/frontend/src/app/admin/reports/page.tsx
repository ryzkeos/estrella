"use client";
import { useState } from "react";
import { RoleGuard } from "@/components/auth/role_guard";
import { DataBoundary } from "@/components/common/data_boundary";
import { DateField } from "@/components/common/date_field";
import { PageHead } from "@/components/common/page_head";
import { Row } from "@/components/common/row";
import { SectionHead } from "@/components/common/section_head";
import { StatCard } from "@/components/common/stat_card";
import { TableWrapper } from "@/components/common/table_wrapper";
import { api_data, query_string } from "@/services/api_service";
import { use_async_data } from "@/shared/hooks/use_async_data";
import { format_text } from "@/shared/utils/format_text";
import { format_money, format_number, next_day_iso, start_of_day_iso } from "@/shared/utils/formatters";
import type { SalesReport } from "@/types/api";

interface Column { head: string; left?: boolean }

function ReportTable({ title, columns, rows }: { title: string; columns: Column[]; rows: (string | number)[][] }) {
  return (
    <section className="card card_fill">
      <SectionHead title={title} />
      <TableWrapper label={title}>
        <table className="data_table" style={{ minWidth: "26rem" }}>
          <thead><tr>{columns.map((c) => <th key={c.head} data-align={c.left ? "left" : undefined}>{c.head}</th>)}</tr></thead>
          <tbody>
            {rows.map((row, index) => (
              <tr key={index}>{row.map((cell, i) => <td key={i} data-align={columns[i].left ? "left" : undefined} title={String(cell)}>{cell}</td>)}</tr>
            ))}
          </tbody>
        </table>
      </TableWrapper>
    </section>
  );
}

function Reports() {
  const [from, set_from] = useState("");
  const [to, set_to] = useState("");
  const invalid = Boolean(from && to && from > to);
  const report = use_async_data(
    (signal) => (invalid ? Promise.resolve(null) : api_data<SalesReport>("/reports/sales" + query_string({ from: from ? start_of_day_iso(from) : "", to: to ? next_day_iso(to) : "" }), { signal })),
    [from, to, invalid],
  );
  const data = report.data;
  return (
    <>
      <PageHead title="Reports" subtitle="Revenue and seat sales per concert, section and payment method." />
      <div className="card">
        <div className="form_row">
          <DateField label="From" value={from} onChange={set_from} />
          <DateField label="To" value={to} onChange={set_to} error={invalid ? "End Date Must Be After The Start Date" : undefined} />
        </div>
      </div>
      <DataBoundary status={report.status} error={report.error} onRetry={report.reload} is_empty={!data} empty_title="Pick A Valid Date Range">
        {data && (
          <>
            <Row justify="around" wrap fill className="stat_grid">
              <StatCard label="Revenue" value={format_money(data.revenue_cents)} tone="success" />
              <StatCard label="Paid Orders" value={format_number(data.orders)} />
              <StatCard label="Seats Sold" value={format_number(data.tickets)} tone="info" />
              <StatCard label="Refunded Orders" value={format_number(data.refunded_orders)} tone="warning" />
            </Row>
            <Row justify="center" wrap fill className="card_grid">
              <ReportTable title="Sales Per Concert" columns={[{ head: "Concert", left: true }, { head: "Orders" }, { head: "Seats" }, { head: "Sell-Through" }, { head: "Revenue" }]} rows={data.by_concert.map((c) => [c.concert_title, c.orders, c.tickets, c.capacity ? `${Math.round((c.tickets / c.capacity) * 100)}%` : "-", format_money(c.revenue_cents)])} />
              <ReportTable title="Sales Per Section" columns={[{ head: "Section", left: true }, { head: "Concert", left: true }, { head: "Sold" }, { head: "Capacity" }, { head: "Revenue" }]} rows={data.by_section.map((s) => [s.section_name, s.concert_title, s.tickets, s.capacity, format_money(s.revenue_cents)])} />
              <ReportTable title="Sales Per Method" columns={[{ head: "Method", left: true }, { head: "Orders" }, { head: "Revenue" }]} rows={data.by_method.map((m) => [format_text(m.method), m.orders, format_money(m.revenue_cents)])} />
            </Row>
          </>
        )}
      </DataBoundary>
    </>
  );
}

export default function ReportsPage() {
  return <RoleGuard roles={["admin"]}><Reports /></RoleGuard>;
}
