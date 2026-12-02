import { useEffect, useState } from "react";
import { Button } from "@/components/common/button";
import { EmptyState } from "@/components/common/empty_state";
import { ErrorState } from "@/components/common/error_state";
import { IconButton } from "@/components/common/icon_button";
import { PageHead } from "@/components/common/page_head";
import { SelectField } from "@/components/common/select_field";
import { Skeleton } from "@/components/common/skeleton";
import { StatusTag } from "@/components/common/status_tag";
import { TableWrapper } from "@/components/common/table_wrapper";
import { TextField } from "@/components/common/text_field";
import { UserForm } from "@/components/feature/user_form";
import { AppLayout } from "@/layouts/app_layout";
import { api_get, query_string } from "@/services/api_service";
import { use_async_data } from "@/shared/hooks/use_async_data";
import { format_date } from "@/shared/utils/formatters";
import type { ManagedUser } from "@/types/models";

export default function AdminUsersPage() {
  const [search, set_search] = useState("");
  const [debounced, set_debounced] = useState("");
  const [role, set_role] = useState("");
  const [form, set_form] = useState<{ user: ManagedUser | null } | null>(null);

  useEffect(() => {
    const timer = window.setTimeout(() => set_debounced(search.trim()), 300);
    return () => window.clearTimeout(timer);
  }, [search]);

  const users = use_async_data((signal) => api_get<{ users: ManagedUser[] }>(`/users${query_string({ q: debounced, role })}`, signal), [debounced, role]);
  const list = users.data?.users ?? [];

  return (
    <AppLayout roles={["admin"]}>
      <PageHead title="Users" subtitle="Manage tellers and admins." actions={<Button variant="primary" icon="plus" onClick={() => set_form({ user: null })}>New User</Button>} />
      <div className="filter_row">
        <TextField label="Search Users" type="search" value={search} onChange={set_search} />
        <SelectField label="Role" value={role} onChange={set_role} options={[{ value: "teller", label: "Teller" }, { value: "admin", label: "Admin" }]} placeholder="All" />
      </div>
      {users.status === "loading" ? <Skeleton rows={5} /> : null}
      {users.status === "error" ? <ErrorState message={users.error?.message ?? ""} onRetry={users.reload} /> : null}
      {users.status === "success" && list.length === 0 ? <EmptyState icon="users" title="No Users Found" body="Try another search or filter." /> : null}
      {list.length > 0 ? (
        <TableWrapper label="Users">
          <table>
            <thead><tr><th>Name</th><th>Email</th><th data-align="center">Role</th><th>Counter</th><th data-align="center">Status</th><th data-align="center">Created</th><th data-align="center">Actions</th></tr></thead>
            <tbody>
              {list.map((item) => (
                <tr key={item.id}>
                  <td title={item.name}>{item.name}</td>
                  <td title={item.email}>{item.email}</td>
                  <td data-align="center"><StatusTag value={item.role} /></td>
                  <td>{item.counter_name ?? "None"}</td>
                  <td data-align="center"><StatusTag value={item.active ? "active" : "inactive"} /></td>
                  <td data-align="center" data-numeric>{format_date(item.created_at)}</td>
                  <td data-align="center"><span className="table_actions"><IconButton icon="edit" label="Edit User" onClick={() => set_form({ user: item })} /></span></td>
                </tr>
              ))}
            </tbody>
          </table>
        </TableWrapper>
      ) : null}
      {form ? <UserForm key={form.user?.id ?? "new"} initial={form.user} onClose={() => set_form(null)} onSaved={() => { set_form(null); users.reload(); }} /> : null}
    </AppLayout>
  );
}
