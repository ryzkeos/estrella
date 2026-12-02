"use client";
import { useState } from "react";
import { RoleGuard } from "@/components/auth/role_guard";
import { Button } from "@/components/common/button";
import { CheckboxField } from "@/components/common/checkbox_field";
import { DataBoundary } from "@/components/common/data_boundary";
import { IconButton } from "@/components/common/icon_button";
import { Modal } from "@/components/common/modal";
import { PageHead } from "@/components/common/page_head";
import { SelectField } from "@/components/common/select_field";
import { StatusTag } from "@/components/common/status_tag";
import { TableWrapper } from "@/components/common/table_wrapper";
import { TextField } from "@/components/common/text_field";
import { use_toast } from "@/components/common/toast";
import { api_data } from "@/services/api_service";
import { use_async_data } from "@/shared/hooks/use_async_data";
import { apply_api_error } from "@/shared/utils/error_utils";
import { format_text } from "@/shared/utils/format_text";
import { format_datetime, format_value } from "@/shared/utils/formatters";
import { use_auth } from "@/state/auth_context";
import type { UserRecord, UserRole } from "@/types/api";

const ROLE_OPTIONS = [
  { value: "admin", label: "Admin" },
  { value: "staff", label: "Staff" },
  { value: "buyer", label: "Buyer" },
];

function UserForm({ editing, on_close, on_saved }: { editing: UserRecord | null; on_close: () => void; on_saved: () => void }) {
  const toast = use_toast();
  const { user: me } = use_auth();
  const [full_name, set_full_name] = useState(editing?.full_name ?? "");
  const [username, set_username] = useState(editing?.username ?? "");
  const [email, set_email] = useState(editing?.email ?? "");
  const [phone, set_phone] = useState(editing?.phone ?? "");
  const [role, set_role] = useState<string>(editing?.role ?? "buyer");
  const [password, set_password] = useState("");
  const [is_active, set_is_active] = useState(editing ? editing.is_active === 1 : true);
  const [errors, set_errors] = useState<Record<string, string>>({});
  const [busy, set_busy] = useState(false);
  const is_self = editing?.id === me?.id;

  const save = async () => {
    if (busy) return;
    const next: Record<string, string> = {};
    if (full_name.trim().length < 2) next.full_name = "Enter The Full Name";
    if (!editing && username.trim().length < 3) next.username = "Use At Least 3 Characters";
    if (!editing && !password) next.password = "Enter A Password";
    set_errors(next);
    if (Object.keys(next).length) return;
    set_busy(true);
    try {
      const shared = { full_name, email, phone, role: role as UserRole };
      if (editing) await api_data(`/users/${editing.id}`, { method: "PATCH", body: { ...shared, is_active, ...(password ? { password } : {}) } });
      else await api_data("/users", { method: "POST", body: { ...shared, username, password } });
      toast.show("success", editing ? "User Updated" : "User Added");
      on_saved();
      on_close();
    } catch (error) {
      apply_api_error(error, set_errors, (m) => toast.show("error", m));
    } finally {
      set_busy(false);
    }
  };

  return (
    <Modal open title={editing ? `Edit ${editing.full_name}` : "Add User"} onClose={on_close} footer={<><Button onClick={on_close}>Cancel</Button><Button variant="primary" loading={busy} onClick={save}>Save User</Button></>}>
      <div className="form_row">
        <TextField label="Username" value={username} onChange={set_username} error={errors.username} disabled={Boolean(editing)} autoCapitalize="none" autoComplete="off" maxLength={40} />
      </div>
      <TextField label="Full Name" value={full_name} onChange={set_full_name} error={errors.full_name} maxLength={120} />
      <div className="form_row">
        <TextField label="Email" type="email" value={email} onChange={set_email} error={errors.email} autoComplete="off" />
        <TextField label="Phone" value={phone} onChange={set_phone} error={errors.phone} inputMode="tel" maxLength={20} />
      </div>
      <SelectField label="Role" value={role} onChange={set_role} options={ROLE_OPTIONS} error={errors.role} disabled={is_self} />
      <TextField label={editing ? "New Password" : "Password"} type="password" value={password} onChange={set_password} error={errors.password} autoComplete="new-password" />
      {editing && (
        <CheckboxField label="Account Active" checked={is_active} disabled={is_self} onChange={set_is_active} />
      )}
    </Modal>
  );
}

function Users() {
  const users = use_async_data((signal) => api_data<UserRecord[]>("/users", { signal }), []);
  const [editing, set_editing] = useState<UserRecord | null>(null);
  const [adding, set_adding] = useState(false);
  return (
    <>
      <PageHead title="Users" subtitle="Admins, managers and attendants." actions={<Button variant="primary" icon="plus" onClick={() => set_adding(true)}>Add User</Button>} />
      <DataBoundary status={users.status} error={users.error} onRetry={users.reload} is_empty={!users.data?.length} empty_title="No Users Yet" empty_body="Add the first attendant.">
        <TableWrapper label="Users">
          <table className="data_table">
            <thead><tr><th data-align="left">Name</th><th>Username</th><th data-align="left">Email</th><th>Phone</th><th>Role</th><th>Last Login</th><th>Status</th><th>Actions</th></tr></thead>
            <tbody>
              {users.data?.map((u) => (
                <tr key={u.id}>
                  <td data-align="left" title={u.full_name}>{u.full_name}</td>
                  <td>{u.username}</td>
                  <td data-align="left" title={u.email ?? undefined}>{format_value(u.email)}</td>
                  <td>{format_value(u.phone)}</td>
                  <td>{format_text(u.role)}</td>
                  <td>{format_datetime(u.last_login_at)}</td>
                  <td><StatusTag status={u.is_active ? "available" : "inactive"} /></td>
                  <td><IconButton icon="edit" label={`Edit ${u.full_name}`} onClick={() => set_editing(u)} /></td>
                </tr>
              ))}
            </tbody>
          </table>
        </TableWrapper>
      </DataBoundary>
      {(adding || editing) && <UserForm editing={editing} on_close={() => { set_adding(false); set_editing(null); }} on_saved={users.reload} />}
    </>
  );
}

export default function UsersPage() {
  return <RoleGuard roles={["admin"]}><Users /></RoleGuard>;
}
