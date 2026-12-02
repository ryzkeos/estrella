import { useState } from "react";
import { Button } from "@/components/common/button";
import { ConfirmDialog } from "@/components/common/confirm_dialog";
import { EmptyState } from "@/components/common/empty_state";
import { ErrorState } from "@/components/common/error_state";
import { IconButton } from "@/components/common/icon_button";
import { PageHead } from "@/components/common/page_head";
import { Skeleton } from "@/components/common/skeleton";
import { StatusTag } from "@/components/common/status_tag";
import { TableWrapper } from "@/components/common/table_wrapper";
import { use_toast } from "@/components/common/toast";
import { CounterForm } from "@/components/feature/counter_form";
import { AppLayout } from "@/layouts/app_layout";
import { api_get, api_post, api_request } from "@/services/api_service";
import { use_async_data } from "@/shared/hooks/use_async_data";
import { error_message } from "@/shared/utils/form_utils";
import type { CounterState, ManagedUser, ServiceRecord } from "@/types/models";

export default function AdminCountersPage() {
  const toast = use_toast();
  const counters = use_async_data((signal) => api_get<{ counters: CounterState[] }>("/counters", signal), [], 6000);
  const services = use_async_data((signal) => api_get<{ services: ServiceRecord[] }>("/services", signal), []);
  const tellers = use_async_data((signal) => api_get<{ users: ManagedUser[] }>("/users?role=teller", signal), []);
  const [form, set_form] = useState<{ counter: CounterState | null } | null>(null);
  const [remove_target, set_remove_target] = useState<CounterState | null>(null);
  const [busy, set_busy] = useState(false);

  async function run(action: () => Promise<unknown>, message: string) {
    set_busy(true);
    try {
      await action();
      toast(message);
      counters.reload();
    } catch (error) {
      toast(error_message(error), "error");
    } finally {
      set_busy(false);
    }
  }

  const list = counters.data?.counters ?? [];
  const active_services = (services.data?.services ?? []).filter((service) => service.active);
  const teller_options = (tellers.data?.users ?? []).filter((user) => user.active).map((user) => ({ id: user.id, name: user.name }));

  return (
    <AppLayout roles={["admin"]}>
      <PageHead title="Counters" subtitle="Set which transactions each counter handles and who runs it." actions={<Button variant="primary" icon="plus" onClick={() => set_form({ counter: null })}>New Counter</Button>} />
      {counters.status === "loading" ? <Skeleton rows={4} /> : null}
      {counters.status === "error" ? <ErrorState message={counters.error?.message ?? ""} onRetry={counters.reload} /> : null}
      {counters.status === "success" && list.length === 0 ? <EmptyState icon="counter" title="No Counters Yet" body="Create a counter and pick the transactions it handles." action={<Button variant="primary" icon="plus" onClick={() => set_form({ counter: null })}>New Counter</Button>} /> : null}
      {list.length > 0 ? (
        <TableWrapper label="Counters">
          <table>
            <thead>
              <tr>
                <th data-align="center">No.</th>
                <th>Name</th>
                <th>Teller</th>
                <th>Transactions</th>
                <th data-align="center">Status</th>
                <th data-align="center">Waiting</th>
                <th data-align="center">Actions</th>
              </tr>
            </thead>
            <tbody>
              {list.map((counter) => (
                <tr key={counter.id}>
                  <td data-align="center" data-numeric>{counter.number}</td>
                  <td>{counter.name}</td>
                  <td>{counter.teller?.name ?? "None"}</td>
                  <td title={counter.services.map((service) => service.name).join(", ")}>{counter.services.map((service) => service.code).join(" · ")}</td>
                  <td data-align="center"><StatusTag value={counter.status} /></td>
                  <td data-align="center" data-numeric>{counter.waiting_count}</td>
                  <td data-align="center">
                    <span className="table_actions">
                      <IconButton icon={counter.status === "open" ? "x" : "check"} label={counter.status === "open" ? "Close Counter" : "Open Counter"} disabled={busy} onClick={() => void run(() => api_post(`/counters/${counter.id}/status`, { status: counter.status === "open" ? "closed" : "open" }), counter.status === "open" ? "Counter closed." : "Counter opened.")} />
                      <IconButton icon="edit" label="Edit Counter" onClick={() => set_form({ counter })} />
                      <IconButton icon="trash" label="Delete Counter" danger onClick={() => set_remove_target(counter)} />
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </TableWrapper>
      ) : null}
      {form ? <CounterForm key={form.counter?.id ?? "new"} initial={form.counter} services={active_services} tellers={teller_options} onClose={() => set_form(null)} onSaved={() => { set_form(null); counters.reload(); }} /> : null}
      <ConfirmDialog open={Boolean(remove_target)} title="Delete Counter" message={`${remove_target?.name ?? ""} will be removed. Counters with ticket history cannot be deleted.`} action_label="Delete Counter" danger loading={busy} onClose={() => set_remove_target(null)} onConfirm={() => { const target = remove_target; set_remove_target(null); if (target) void run(() => api_request("DELETE", `/counters/${target.id}`), "Counter deleted."); }} />
    </AppLayout>
  );
}
