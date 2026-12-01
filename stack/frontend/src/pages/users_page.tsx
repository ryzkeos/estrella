import { useState } from 'react';
import { Link } from 'react-router-dom';
import { AsyncView } from '../components/async_view';
import { Avatar } from '../components/avatar';
import { BackButton } from '../components/back_button';
import { FormModal } from '../components/form_modal';
import { EmptyState } from '../components/empty_state';
import { EditIcon, ShieldIcon, TrashIcon, UserIcon } from '../components/icons';
import { PageHead } from '../components/page_head';
import { CardGridSkeleton } from '../components/skeleton';
import { use_auth } from '../context/auth_context';
import { use_ui } from '../context/ui_context';
import { use_async } from '../hooks/use_async';
import { use_busy } from '../hooks/use_busy';
import { use_delete } from '../hooks/use_delete';
import { use_document_title } from '../hooks/use_document_title';
import { api, error_message } from '../lib/api';
import { format_date, plural, show } from '../lib/format';
import type { FieldDef } from '../lib/forms';
import type { AppUser } from '../lib/types';

const user_fields: FieldDef[] = [
  { name: 'name', label: 'Name', type: 'text', required: true, max_length: 50 },
  { name: 'email', label: 'Email', type: 'text', required: true, max_length: 254 },
];

export function UsersPage() {
  const { user, is_admin, is_ready } = use_auth();
  const { notify } = use_ui();
  const state = use_async(() => (is_admin ? api.list_users() : Promise.resolve([] as AppUser[])), [is_admin]);
  const { request_delete, is_busy: is_deleting } = use_delete(state.reload);
  const { run, is_busy: is_saving } = use_busy();
  const is_busy = is_deleting || is_saving;
  const [editing, set_editing] = useState<AppUser | null>(null);
  use_document_title('Manage Users');

  if (!is_ready) return <CardGridSkeleton count={2} />;

  if (!is_admin) {
    return (
      <EmptyState
        title="Admin Access Only"
        message="Only admins can manage users."
        action={
          <Link to={user ? '/browse' : '/login'} className="button button_primary">
            {user ? 'Go to Genres' : 'Log In'}
          </Link>
        }
      />
    );
  }

  const change_role = (target: AppUser) =>
    run(async () => {
      const next_role = target.role === 'admin' ? 'user' : 'admin';
      try {
        await api.set_user_role(target.id, next_role);
        notify('Role Updated', 'success');
        state.reload();
      } catch (error) {
        notify(error_message(error), 'error');
      }
    });

  return (
    <>
      <PageHead title="Manage Users" subtitle="Everyone with an account. Admins can add and change information." actions={<BackButton />} />
      <AsyncView state={state} skeleton={<CardGridSkeleton count={2} />}>
        {(users) => (
          <section className="section" aria-label="User list">
            <p className="card_meta">{plural(users.length, 'account')}</p>
            <div className="table_wrap">
              <table className="data_table">
                <thead>
                  <tr>
                    <th scope="col">Name</th>
                    <th scope="col">Email</th>
                    <th scope="col" className="cell_center">Role</th>
                    <th scope="col" className="cell_center">Joined</th>
                    <th scope="col" className="cell_center">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {users.map((row) => {
                    const is_self = row.id === user?.id;
                    return (
                      <tr key={row.id}>
                        <td className="cell_truncate" title={row.name}>
                          <span className="user_cell">
                            <Avatar name={row.name || row.email} url={row.avatar_url} size="sm" />
                            <span className="cell_truncate">{show(row.name)}</span>
                            {is_self && <span className="badge badge_small">You</span>}
                          </span>
                        </td>
                        <td className="cell_truncate" title={row.email}>
                          {row.email}
                        </td>
                        <td className="cell_center">
                          <span
                            className={row.role === 'admin' ? 'role_icon role_icon_admin' : 'role_icon'}
                            role="img"
                            aria-label={row.role === 'admin' ? 'Admin' : 'User'}
                            title={row.role === 'admin' ? 'Admin' : 'User'}
                          >
                            {row.role === 'admin' ? <ShieldIcon /> : <UserIcon />}
                          </span>
                        </td>
                        <td className="cell_center">{format_date(row.created_at)}</td>
                        <td className="cell_center">
                          <div className="table_actions table_actions_center">
                            <button type="button" className="button" disabled={is_busy} onClick={() => change_role(row)}>
                              {row.role === 'admin' ? 'Make User' : 'Make Admin'}
                            </button>
                            <button
                              type="button"
                              className="icon_button"
                              disabled={is_busy}
                              aria-label={`Edit ${row.email}`}
                              title={`Edit ${row.email}`}
                              onClick={() => set_editing(row)}
                            >
                              <EditIcon />
                            </button>
                            <button
                              type="button"
                              className="icon_button"
                              disabled={is_busy || is_self}
                              aria-label={`Delete ${row.email}`}
                              title={is_self ? 'You cannot delete your own account' : `Delete ${row.email}`}
                              onClick={() =>
                                request_delete({
                                  resource: 'users',
                                  id: row.id,
                                  title: 'Delete User',
                                  message: `Delete the account for "${row.email}"? They will be logged out.`,
                                  success: 'User Deleted',
                                })
                              }
                            >
                              <TrashIcon />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </section>
        )}
      </AsyncView>
      {editing && (
        <FormModal
          title="Edit User"
          fields={user_fields}
          initial={{ name: editing.name, email: editing.email }}
          submit_label="Save Changes"
          on_submit={async (values) => {
            await api.update_user(editing.id, values.name ?? '', values.email ?? '');
            notify('User Updated', 'success');
            state.reload();
          }}
          on_close={() => set_editing(null)}
        />
      )}
    </>
  );
}
