import { useState } from "react";
import { Button } from "@/components/common/button";
import { CheckboxField } from "@/components/common/checkbox_field";
import { Modal } from "@/components/common/modal";
import { SelectField } from "@/components/common/select_field";
import { TextField } from "@/components/common/text_field";
import { use_toast } from "@/components/common/toast";
import { api_patch, api_post } from "@/services/api_service";
import { apply_api_error } from "@/shared/utils/form_utils";
import type { ManagedUser } from "@/types/models";

const ROLE_OPTIONS = [
  { value: "teller", label: "Teller" },
  { value: "admin", label: "Admin" },
];

export function UserForm({ initial, onClose, onSaved }: { initial: ManagedUser | null; onClose: () => void; onSaved: () => void }) {
  const toast = use_toast();
  const [values, set_values] = useState({ name: initial?.name ?? "", email: initial?.email ?? "", role: initial?.role ?? "teller", password: "", active: initial ? Boolean(initial.active) : true });
  const [errors, set_errors] = useState<Record<string, string>>({});
  const [busy, set_busy] = useState(false);
  const set = <K extends keyof typeof values>(key: K) => (value: (typeof values)[K]) => set_values((current) => ({ ...current, [key]: value }));

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    if (busy) return;
    set_busy(true);
    set_errors({});
    try {
      if (initial) await api_patch(`/users/${initial.id}`, { name: values.name, role: values.role, active: values.active, ...(values.password ? { password: values.password } : {}) });
      else await api_post("/users", values);
      toast(initial ? "User saved." : "User created.");
      onSaved();
    } catch (error) {
      apply_api_error(error, set_errors, toast);
    } finally {
      set_busy(false);
    }
  }

  return (
    <Modal open title={initial ? "Edit User" : "New User"} onClose={onClose} footer={<><Button onClick={onClose} disabled={busy} grow>Cancel</Button><Button variant="primary" type="submit" form="user_form" loading={busy} grow>{initial ? "Save Changes" : "Create User"}</Button></>}>
      <form id="user_form" onSubmit={(event) => void submit(event)} noValidate>
        <TextField label="Full Name" value={values.name} onChange={set("name")} error={errors.name} />
        <TextField label="Email" type="email" value={values.email} onChange={set("email")} error={errors.email} disabled={Boolean(initial)} />
        <SelectField label="Role" value={values.role} onChange={(value) => set("role")(value as typeof values.role)} options={ROLE_OPTIONS} error={errors.role} />
        <TextField label={initial ? "New Password" : "Password"} type="password" autoComplete="new-password" value={values.password} onChange={set("password")} error={errors.password} />
        {initial ? <CheckboxField label="Account is active" checked={values.active} onChange={set("active")} /> : null}
      </form>
    </Modal>
  );
}
