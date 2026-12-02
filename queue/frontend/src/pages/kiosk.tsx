import Link from "next/link";
import { useRouter } from "next/router";
import { useEffect, useState } from "react";
import { BackLink } from "@/components/common/back_link";
import { Banner } from "@/components/common/banner";
import { Button } from "@/components/common/button";
import { EmptyState } from "@/components/common/empty_state";
import { ErrorState } from "@/components/common/error_state";
import { PageHead } from "@/components/common/page_head";
import { Skeleton } from "@/components/common/skeleton";
import { TextField } from "@/components/common/text_field";
import { use_toast } from "@/components/common/toast";
import { TICKET_STORAGE_KEY } from "@/config/app_config";
import { PublicLayout } from "@/layouts/public_layout";
import { api_get, api_post } from "@/services/api_service";
import { use_async_data } from "@/shared/hooks/use_async_data";
import { apply_api_error } from "@/shared/utils/form_utils";
import { format_text } from "@/shared/utils/format_text";
import type { PublicService, Ticket } from "@/types/models";

export default function KioskPage() {
  const router = useRouter();
  const toast = use_toast();
  const services = use_async_data((signal) => api_get<{ services: PublicService[] }>("/public/services", signal), [], 8000);
  const [name, set_name] = useState("");
  const [service_id, set_service_id] = useState<number | null>(null);
  const [errors, set_errors] = useState<Record<string, string>>({});
  const [busy, set_busy] = useState(false);
  const [active, set_active] = useState<Ticket | null>(null);

  useEffect(() => {
    let token = "";
    try {
      token = window.localStorage.getItem(TICKET_STORAGE_KEY) ?? "";
    } catch {}
    if (!token) return;
    api_get<{ ticket: Ticket }>(`/public/tickets/${token}`)
      .then((result) => set_active(["waiting", "serving"].includes(result.ticket.status) ? result.ticket : null))
      .catch(() => set_active(null));
  }, []);

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    if (busy) return;
    const next: Record<string, string> = {};
    if (name.trim().length < 2) next.customer_name = "Enter your name.";
    if (!service_id) next.service_id = "Pick a transaction.";
    set_errors(next);
    if (Object.keys(next).length > 0) return;
    set_busy(true);
    try {
      const result = await api_post<{ ticket: Ticket }>("/public/tickets", { service_id, customer_name: name.trim() });
      try {
        window.localStorage.setItem(TICKET_STORAGE_KEY, result.ticket.token);
      } catch {}
      await router.push(`/ticket/${result.ticket.token}`);
    } catch (error) {
      apply_api_error(error, set_errors, toast);
      services.reload();
    } finally {
      set_busy(false);
    }
  }

  const list = services.data?.services ?? [];

  return (
    <PublicLayout>
      <div className="narrow_frame">
        <BackLink href="/" />
        <PageHead title="Get a Number" subtitle="Tell us your name and pick your transaction." />
        {active ? (
          <Banner kind="info">
            You already hold {active.number}. <Link href={`/ticket/${active.token}`}>{format_text("View my number")}</Link>
          </Banner>
        ) : null}
        <form className="card" onSubmit={(event) => void submit(event)} noValidate>
          <TextField label="Your Name" autoComplete="name" value={name} onChange={set_name} error={errors.customer_name} maxLength={60} />
          <fieldset className="service_picker">
            <legend>{format_text("Transaction")}</legend>
            {services.status === "loading" ? <Skeleton rows={3} height="5rem" /> : null}
            {services.status === "error" ? <ErrorState message={services.error?.message ?? ""} onRetry={services.reload} /> : null}
            {services.status === "success" && list.length === 0 ? <EmptyState icon="tag" title="No Services" body="Please ask a staff member for help." /> : null}
            <div className="service_grid">
              {list.map((service) => (
                <label key={service.id} className={["service_tile", service_id === service.id ? "service_tile_selected" : "", service.available ? "" : "service_tile_off"].join(" ")}>
                  <input type="radio" name="service" className="visually_hidden" checked={service_id === service.id} disabled={!service.available} onChange={() => set_service_id(service.id)} />
                  <span className="service_code">{service.code}</span>
                  <span className="service_text">
                    <strong>{format_text(service.name)}</strong>
                    <span className="muted">
                      {service.available ? `${service.waiting} in line · about ${service.wait_minutes ?? 1} min` : "No counter open"}
                    </span>
                  </span>
                </label>
              ))}
            </div>
            <p className="field_error" role={errors.service_id ? "alert" : undefined}>{errors.service_id ? format_text(errors.service_id) : ""}</p>
          </fieldset>
          <Button type="submit" variant="primary" icon="ticket" loading={busy}>Get My Number</Button>
        </form>
      </div>
    </PublicLayout>
  );
}
