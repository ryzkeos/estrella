import { useState } from "react";
import { Button } from "@/components/common/button";
import { EmptyState } from "@/components/common/empty_state";
import { ErrorState } from "@/components/common/error_state";
import { IconButton } from "@/components/common/icon_button";
import { PageHead } from "@/components/common/page_head";
import { Skeleton } from "@/components/common/skeleton";
import { StatusTag } from "@/components/common/status_tag";
import { TableWrapper } from "@/components/common/table_wrapper";
import { ServiceForm } from "@/components/feature/service_form";
import { AppLayout } from "@/layouts/app_layout";
import { api_get } from "@/services/api_service";
import { use_async_data } from "@/shared/hooks/use_async_data";
import type { ServiceRecord } from "@/types/models";

export default function AdminServicesPage() {
  const services = use_async_data((signal) => api_get<{ services: ServiceRecord[] }>("/services", signal), []);
  const [form, set_form] = useState<{ service: ServiceRecord | null } | null>(null);
  const list = services.data?.services ?? [];

  return (
    <AppLayout roles={["admin"]}>
      <PageHead title="Services" subtitle="The transactions customers can line up for." actions={<Button variant="primary" icon="plus" onClick={() => set_form({ service: null })}>New Service</Button>} />
      {services.status === "loading" ? <Skeleton rows={4} /> : null}
      {services.status === "error" ? <ErrorState message={services.error?.message ?? ""} onRetry={services.reload} /> : null}
      {services.status === "success" && list.length === 0 ? <EmptyState icon="tag" title="No Services Yet" body="Add the transactions your bank offers." /> : null}
      {list.length > 0 ? (
        <TableWrapper label="Services">
          <table>
            <thead><tr><th data-align="center">Code</th><th>Name</th><th>Description</th><th data-align="center">Avg Minutes</th><th data-align="center">Status</th><th data-align="center">Actions</th></tr></thead>
            <tbody>
              {list.map((service) => (
                <tr key={service.id}>
                  <td data-align="center"><strong>{service.code}</strong></td>
                  <td>{service.name}</td>
                  <td title={service.description ?? ""}>{service.description ?? "None"}</td>
                  <td data-align="center" data-numeric>{service.avg_minutes}</td>
                  <td data-align="center"><StatusTag value={service.active ? "active" : "inactive"} /></td>
                  <td data-align="center"><span className="table_actions"><IconButton icon="edit" label="Edit Service" onClick={() => set_form({ service })} /></span></td>
                </tr>
              ))}
            </tbody>
          </table>
        </TableWrapper>
      ) : null}
      {form ? <ServiceForm key={form.service?.id ?? "new"} initial={form.service} onClose={() => set_form(null)} onSaved={() => { set_form(null); services.reload(); }} /> : null}
    </AppLayout>
  );
}
