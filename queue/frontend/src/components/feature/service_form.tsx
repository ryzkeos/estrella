import { useState } from "react";
import { Button } from "@/components/common/button";
import { CheckboxField } from "@/components/common/checkbox_field";
import { Modal } from "@/components/common/modal";
import { TextField } from "@/components/common/text_field";
import { use_toast } from "@/components/common/toast";
import { api_patch, api_post } from "@/services/api_service";
import { apply_api_error } from "@/shared/utils/form_utils";
import type { ServiceRecord } from "@/types/models";

export function ServiceForm({ initial, onClose, onSaved }: { initial: ServiceRecord | null; onClose: () => void; onSaved: () => void }) {
  const toast = use_toast();
  const [values, set_values] = useState({
    code: initial?.code ?? "",
    name: initial?.name ?? "",
    description: initial?.description ?? "",
    avg_minutes: String(initial?.avg_minutes ?? 5),
    active: initial?.active ?? true,
  });
  const [errors, set_errors] = useState<Record<string, string>>({});
  const [busy, set_busy] = useState(false);
  const set = <K extends keyof typeof values>(key: K) => (value: (typeof values)[K]) => set_values((current) => ({ ...current, [key]: value }));

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    if (busy) return;
    set_busy(true);
    set_errors({});
    const payload = { ...values, avg_minutes: values.avg_minutes === "" ? undefined : Number(values.avg_minutes), description: values.description || null };
    try {
      if (initial) await api_patch(`/services/${initial.id}`, payload);
      else await api_post("/services", payload);
      toast(initial ? "Service saved." : "Service created.");
      onSaved();
    } catch (error) {
      apply_api_error(error, set_errors, toast);
    } finally {
      set_busy(false);
    }
  }

  return (
    <Modal open title={initial ? "Edit Service" : "New Service"} onClose={onClose} footer={<><Button onClick={onClose} disabled={busy} grow>Cancel</Button><Button variant="primary" type="submit" form="service_form" loading={busy} grow>{initial ? "Save Changes" : "Create Service"}</Button></>}>
      <form id="service_form" onSubmit={(event) => void submit(event)} noValidate>
        <TextField label="Code (1 To 2 Letters)" value={values.code} onChange={set("code")} error={errors.code} maxLength={2} autoCapitalize="characters" />
        <TextField label="Name" value={values.name} onChange={set("name")} error={errors.name} maxLength={40} />
        <TextField label="Description" value={values.description} onChange={set("description")} error={errors.description} maxLength={200} />
        <TextField label="Average Minutes" type="number" inputMode="numeric" value={values.avg_minutes} onChange={set("avg_minutes")} error={errors.avg_minutes} />
        <CheckboxField label="Service is available to customers" checked={values.active} onChange={set("active")} />
      </form>
    </Modal>
  );
}
