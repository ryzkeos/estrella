"use client";

import { useState } from "react";
import { UserFormModal } from "@/components/admin/user_form_modal";
import { AdminTabs } from "@/components/admin/admin_tabs";
import { RoleGate } from "@/components/auth/role_gate";
import { Badge } from "@/components/common/badge";
import { Button } from "@/components/common/button";
import { Card } from "@/components/common/card";
import { EmptyState } from "@/components/common/empty_state";
import { ErrorState } from "@/components/common/error_state";
import { IconButton } from "@/components/common/icon_button";
import { PageHead } from "@/components/common/page_head";
import { Pagination } from "@/components/common/pagination";
import { SearchField } from "@/components/common/search_field";
import { SelectField } from "@/components/common/select_field";
import { SkeletonList } from "@/components/common/skeleton";
import { PersonCell } from "@/components/common/person_cell";
import { Cols, RowActions, Td, TableWrapper, Th } from "@/components/common/table_wrapper";
import { use_toast } from "@/components/common/toast";
import { PAGE_SIZE, ROLE_LABEL } from "@/config/constants";
import { data_service } from "@/services/data_service";
import { use_async_data } from "@/shared/hooks/use_async_data";
import { use_debounced_value } from "@/shared/hooks/use_debounced_value";
import { use_page_title } from "@/shared/hooks/use_page_title";
import { format_date_time, format_number, full_name } from "@/shared/utils/formatters";
import type { Role, UserRow } from "@/types";

export default function UsersPage() {
  use_page_title("Users");
  return (
    <RoleGate roles={["admin"]}>
      <UsersContent />
    </RoleGate>
  );
}

function UsersContent() {
  const { notify } = use_toast();
  const [q, set_q] = useState("");
  const [role, set_role] = useState("");
  const [status, set_status] = useState("");
  const [page, set_page] = useState(1);
  const [form_open, set_form_open] = useState(false);
  const [editing, set_editing] = useState<UserRow | null>(null);
  const debounced = use_debounced_value(q);
  const state = use_async_data((signal) => data_service.users({ page, size: PAGE_SIZE, q: debounced, role, status }, signal), [page, debounced, role, status]);

  function open_form(user: UserRow | null) {
    set_editing(user);
    set_form_open(true);
  }

  return (
    <>
      <AdminTabs />
      <PageHead title="Users" subtitle="Add people, change roles, and turn accounts on or off." actions={<Button variant="primary" icon="plus" onClick={() => open_form(null)}>Add User</Button>} />
      <Card>
        <div style={{ display: "flex", flexWrap: "wrap", gap: "var(--space_4)" }}>
          <div style={{ flex: "2 1 16rem", minWidth: 0 }}>
            <SearchField label="Search Users" value={q} on_change={(value) => { set_q(value); set_page(1); }} />
          </div>
          <div style={{ flex: "1 1 10rem", minWidth: 0 }}>
            <SelectField label="Role" value={role} onChange={(event) => { set_role(event.target.value); set_page(1); }} options={[{ value: "", label: "All Roles" }, ...(Object.keys(ROLE_LABEL) as Role[]).map((value) => ({ value, label: ROLE_LABEL[value] }))]} />
          </div>
          <div style={{ flex: "1 1 10rem", minWidth: 0 }}>
            <SelectField label="Status" value={status} onChange={(event) => { set_status(event.target.value); set_page(1); }} options={[{ value: "", label: "All Statuses" }, { value: "active", label: "Active" }, { value: "inactive", label: "Inactive" }]} />
          </div>
        </div>
      </Card>
      {state.status === "error" && !state.data ? (
        <ErrorState message={state.error?.message ?? ""} on_retry={state.reload} />
      ) : !state.data ? (
        <SkeletonList rows={6} label="Loading Users" />
      ) : state.data.items.length === 0 ? (
        <EmptyState icon="users" title="No Users Found" body="Try a different search or filter." />
      ) : (
        <>
          <TableWrapper label="Users">
            <table style={{ minWidth: "54rem" }}>
              <Cols widths={["14rem", "auto", "7rem", "7rem", "7rem", "11rem", "6rem"]} />
              <thead>
                <tr>
                  <Th>Name</Th>
                  <Th>Email</Th>
                  <Th align="center">Role</Th>
                  <Th align="center">Status</Th>
                  <Th align="center">Summaries</Th>
                  <Th align="center">Last Login</Th>
                  <Th align="center">Actions</Th>
                </tr>
              </thead>
              <tbody>
                {state.data.items.map((row) => (
                  <tr key={row.id}>
                    <Td><PersonCell person={row} /></Td>
                    <Td truncate>{row.email}</Td>
                    <Td align="center"><Badge tone={row.role === "admin" ? "accent" : "neutral"}>{ROLE_LABEL[row.role]}</Badge></Td>
                    <Td align="center"><Badge tone={row.status === "active" ? "success" : "error"}>{row.status === "active" ? "Active" : "Inactive"}</Badge></Td>
                    <Td align="center">{format_number(row.summaries_count)}</Td>
                    <Td align="center">{format_date_time(row.last_login_at)}</Td>
                    <Td align="center">
                      <RowActions>
                        <IconButton compact icon="edit" label={`Edit ${full_name(row)}`} onClick={() => open_form(row)} />
                      </RowActions>
                    </Td>
                  </tr>
                ))}
              </tbody>
            </table>
          </TableWrapper>
          <Pagination page={page} size={PAGE_SIZE} total={state.data.total} on_change={set_page} />
        </>
      )}
      <UserFormModal
        open={form_open}
        user={editing}
        on_close={() => set_form_open(false)}
        on_saved={(mode) => {
          set_form_open(false);
          notify(mode === "create" ? "User added." : "User updated.", "success");
          state.reload();
        }}
      />
    </>
  );
}
