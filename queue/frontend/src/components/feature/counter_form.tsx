import { useState } from "react";
import { Button } from "@/components/common/button";
import { Modal } from "@/components/common/modal";
import { SelectField } from "@/components/common/select_field";
import { TextField } from "@/components/common/text_field";
import { use_toast } from "@/components/common/toast";
import { api_patch, api_post } from "@/services/api_service";
import { apply_api_error } from "@/shared/utils/form_utils";
import { format_text } from "@/shared/utils/format_text";
import type { CounterState, ServiceRecord } from "@/types/models";

interface CounterFormProps {
  initial: CounterState | null;
  services: ServiceRecord[];
  tellers: { id: number; name: string }[];
  onClose: () => void;
  onSaved: () => void;
}

export function CounterForm({ initial, services, tellers, onClose, onSaved }: CounterFormProps) {
  const toast = use_toast();
  const [number, set_number] = useState(String(initial?.number ?? ""));
  const [name, set_name] = useState(initial?.name ?? "");
  const [teller, set_teller] = useState(initial?.teller ? String(initial.teller.id) : "");
  const [picked, set_picked] = useState<number[]>(initial?.services.map((service) => service.id) ?? []);
  const [errors, set_errors] = useState<Record<string, string>>({});
  const [busy, set_busy] = useState(false);

  function toggle(id: number) {
    set_picked((current) => (current.includes(id) ? current.filter((item) => item !== id) : [...current, id]));
  }

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    if (busy) return;
    set_busy(true);
    set_errors({});
    const payload = { number: number === "" ? undefined : Number(number), name, service_ids: picked, teller_user_id: teller ? Number(teller) : null };
    try {
      if (initial) await api_patch(`/counters/${initial.id}`, payload);
      else await api_post("/counters", payload);
      toast(initial ? "Counter saved." : "Counter created.");
      onSaved();
    } catch (error) {
      apply_api_error(error, set_errors, toast);
    } finally {
      set_busy(false);
    }
  }

  return (
    <Modal open title={initial ? "Edit Counter" : "New Counter"} onClose={onClose} footer={<><Button onClick={onClose} disabled={busy} grow>Cancel</Button><Button variant="primary" type="submit" form="counter_form" loading={busy} grow>{initial ? "Save Changes" : "Create Counter"}</Button></>}>
      <form id="counter_form" onSubmit={(event) => void submit(event)} noValidate>
        <TextField label="Counter Number" type="number" inputMode="numeric" value={number} onChange={set_number} error={errors.number} />
        <TextField label="Name" value={name} onChange={set_name} error={errors.name} maxLength={40} />
        <SelectField label="Teller" value={teller} onChange={set_teller} options={tellers.map((item) => ({ value: String(item.id), label: item.name }))} placeholder="No Teller" error={errors.teller_user_id} />
        <fieldset className="service_picker">
          <legend>{format_text("Transactions this counter handles")}</legend>
          <div className="check_grid">
            {services.map((service) => (
              <label key={service.id} className={["check_chip", picked.includes(service.id) ? "check_chip_on" : ""].join(" ")}>
                <input type="checkbox" className="visually_hidden" checked={picked.includes(service.id)} onChange={() => toggle(service.id)} />
                <span className="service_code">{service.code}</span>
                <span>{format_text(service.name)}</span>
              </label>
            ))}
          </div>
          <p className="field_error" role={errors.service_ids ? "alert" : undefined}>{errors.service_ids ? format_text(errors.service_ids) : ""}</p>
        </fieldset>
      </form>
    </Modal>
  );
}
