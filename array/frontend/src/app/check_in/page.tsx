"use client";
import { useState } from "react";
import { RoleGuard } from "@/components/auth/role_guard";
import { Banner } from "@/components/common/banner";
import { Button } from "@/components/common/button";
import { DetailList } from "@/components/common/detail_list";
import { PageHead } from "@/components/common/page_head";
import { Row } from "@/components/common/row";
import { StatusTag } from "@/components/common/status_tag";
import { TextField } from "@/components/common/text_field";
import { ApiError, api_data, query_string } from "@/services/api_service";
import { format_datetime } from "@/shared/utils/formatters";
import type { Ticket } from "@/types/api";

function CheckIn() {
  const [code, set_code] = useState("");
  const [error, set_error] = useState("");
  const [busy, set_busy] = useState<"" | "lookup" | "check">("");
  const [ticket, set_ticket] = useState<Ticket | null>(null);
  const [result, set_result] = useState<"" | "ok" | "bad">("");
  const [message, set_message] = useState("");

  const run = async (kind: "lookup" | "check") => {
    if (busy) return;
    if (code.trim().length < 6) { set_error("Enter The Ticket Code"); return; }
    set_error("");
    set_message("");
    set_busy(kind);
    try {
      const data = kind === "lookup"
        ? await api_data<Ticket>("/tickets/lookup" + query_string({ code: code.trim() }))
        : await api_data<Ticket>("/tickets/check_in", { method: "POST", body: { code: code.trim() } });
      set_ticket(data);
      set_result(kind === "check" ? "ok" : "");
      if (kind === "check") set_message("Checked in. Let this guest through.");
    } catch (failure) {
      set_result("bad");
      set_message(failure instanceof ApiError ? failure.message : "Something Went Wrong. Try Again Later");
      if (kind === "lookup") set_ticket(null);
    } finally {
      set_busy("");
    }
  };

  return (
    <>
      <PageHead title="Check In" subtitle="Scan or type a ticket code at the door." />
      <form className="card" onSubmit={(event) => { event.preventDefault(); run("check"); }} noValidate>
        <TextField label="Ticket Code" value={code} onChange={(value) => set_code(value.toUpperCase())} error={error} autoComplete="off" autoCapitalize="characters" maxLength={20} />
        <Row justify="between" fill>
          <Button loading={busy === "lookup"} icon="search" onClick={() => run("lookup")}>Look Up</Button>
          <Button type="submit" variant="primary" icon="scan" loading={busy === "check"}>Check In</Button>
        </Row>
      </form>
      {message && <div className={`check_result ${result === "ok" ? "check_result_ok" : result === "bad" ? "check_result_bad" : ""}`} role={result === "bad" ? "alert" : "status"}><h2>{message}</h2></div>}
      {ticket && (
        <section className="card" aria-label="Ticket">
          <Row justify="between"><h2>{ticket.concert_title}</h2><StatusTag status={ticket.status} /></Row>
          <DetailList items={[["Code", ticket.ticket_code], ["Buyer", ticket.buyer_name], ["Slot", `${ticket.label} (index ${ticket.slot_index})`], ["Section", ticket.section_name], ["Date", format_datetime(ticket.starts_at)], ["Checked In", ticket.checked_in_at ? format_datetime(ticket.checked_in_at) : null]]} />
          {ticket.order_status !== "paid" && <Banner kind="warning">This order is {ticket.order_status}.</Banner>}
        </section>
      )}
    </>
  );
}

export default function CheckInPage() {
  return <RoleGuard roles={["admin", "staff"]}><CheckIn /></RoleGuard>;
}
