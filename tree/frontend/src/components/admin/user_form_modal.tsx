"use client";

import { useEffect, useState, type FormEvent } from "react";
import { PasswordHelpDialog } from "@/components/auth/password_help_dialog";
import { Banner } from "@/components/common/banner";
import { Button } from "@/components/common/button";
import { Modal } from "@/components/common/modal";
import { SelectField } from "@/components/common/select_field";
import { TextField } from "@/components/common/text_field";
import { ROLE_LABEL } from "@/config/constants";
import { to_api_error } from "@/services/api_client";
import { data_service } from "@/services/data_service";
import { use_auth } from "@/state/auth_context";
import type { Role, UserRow } from "@/types";

interface UserFormModalProps {
  open: boolean;
  user: UserRow | null;
  on_close: () => void;
  on_saved: (mode: "create" | "edit") => void;
}

export function UserFormModal({ open, user, on_close, on_saved }: UserFormModalProps) {
  const { user: me } = use_auth();
  const editing = user !== null;
  const is_self = editing && me?.id === user.id;
  const [values, set_values] = useState({ first_name: "", last_name: "", email: "", role: "user" as Role, status: "active", password: "" });
  const [errors, set_errors] = useState<Record<string, string>>({});
  const [form_error, set_form_error] = useState("");
  const [loading, set_loading] = useState(false);
  const [help_open, set_help_open] = useState(false);

  useEffect(() => {
    if (!open) return;
    set_values({
      first_name: user?.first_name ?? "",
      last_name: user?.last_name ?? "",
      email: user?.email ?? "",
      role: user?.role ?? "user",
      status: user?.status ?? "active",
      password: "",
    });
    set_errors({});
    set_form_error("");
  }, [open, user]);

  const change = (key: keyof typeof values) => (event: { target: { value: string } }) => set_values((current) => ({ ...current, [key]: event.target.value }));

  async function on_submit(event: FormEvent) {
    event.preventDefault();
    const next: Record<string, string> = {};
    if (!values.first_name.trim()) next.first_name = "First name is required.";
    if (!values.last_name.trim()) next.last_name = "Last name is required.";
    if (!editing && !values.email.trim()) next.email = "Email is required.";
    if (!editing && !values.password) next.password = "Password is required.";
    set_errors(next);
    set_form_error("");
    if (Object.keys(next).length > 0) return;
    set_loading(true);
    try {
      if (editing) {
        await data_service.update_user(user.id, {
          first_name: values.first_name,
          last_name: values.last_name,
          role: values.role,
          status: values.status as "active" | "inactive",
          password: values.password || undefined,
        });
      } else {
        await data_service.create_user({
          first_name: values.first_name,
          last_name: values.last_name,
          email: values.email,
          role: values.role,
          password: values.password,
        });
      }
      on_saved(editing ? "edit" : "create");
    } catch (caught) {
      const error = to_api_error(caught);
      set_errors(error.fields);
      if (Object.keys(error.fields).length === 0) set_form_error(error.message);
    } finally {
      set_loading(false);
    }
  }

  return (
    <>
      <Modal
        open={open}
        title={editing ? "Edit User" : "Add User"}
        on_close={on_close}
        busy={loading}
        footer={
          <>
            <Button onClick={on_close} disabled={loading}>Cancel</Button>
            <Button variant="primary" type="submit" form="user_form" loading={loading}>
              {editing ? "Save Changes" : "Add User"}
            </Button>
          </>
        }
      >
        <form id="user_form" method="post" onSubmit={on_submit} noValidate style={{ display: "grid", gap: "0.25rem" }}>
          {form_error ? <Banner tone="error">{form_error}</Banner> : null}
          {is_self ? <Banner tone="info">You cannot change your own role or status.</Banner> : null}
          <div style={{ display: "flex", flexWrap: "wrap", gap: "0 0.75rem" }}>
            <div style={{ flex: "1 1 11rem", minWidth: 0 }}>
              <TextField label="First Name" value={values.first_name} onChange={change("first_name")} error={errors.first_name} />
            </div>
            <div style={{ flex: "1 1 11rem", minWidth: 0 }}>
              <TextField label="Last Name" value={values.last_name} onChange={change("last_name")} error={errors.last_name} />
            </div>
          </div>
          <TextField label="Email" type="email" value={values.email} onChange={change("email")} disabled={editing} error={errors.email} />
          <div style={{ display: "flex", flexWrap: "wrap", gap: "0 0.75rem" }}>
            <div style={{ flex: "1 1 11rem", minWidth: 0 }}>
              <SelectField label="Role" value={values.role} onChange={change("role")} disabled={is_self} error={errors.role} options={(Object.keys(ROLE_LABEL) as Role[]).map((value) => ({ value, label: ROLE_LABEL[value] }))} />
            </div>
            {editing ? (
              <div style={{ flex: "1 1 11rem", minWidth: 0 }}>
                <SelectField label="Status" value={values.status} onChange={change("status")} disabled={is_self} error={errors.status} options={[{ value: "active", label: "Active" }, { value: "inactive", label: "Inactive" }]} />
              </div>
            ) : null}
          </div>
          <TextField
            label={editing ? "New Password (Optional)" : "Password"}
            type="password"
            autoComplete="new-password"
            value={values.password}
            onChange={change("password")}
            error={errors.password}
            on_help={() => set_help_open(true)}
          />
        </form>
      </Modal>
      <PasswordHelpDialog open={help_open} on_close={() => set_help_open(false)} />
    </>
  );
}
