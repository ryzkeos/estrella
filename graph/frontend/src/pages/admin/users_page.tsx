import { useState } from 'react';
import { Users as UsersIcon } from 'lucide-react';
import { AdminHeader, TableSkeleton, Toolbar } from '../../components/admin/page_header';
import { SearchField } from '../../components/admin/search_field';
import { use_load } from '../../components/admin/use_load';
import { EmptyState, ErrorState } from '../../components/ui/feedback';
import { Pagination } from '../../components/ui/pagination';
import { Select } from '../../components/ui/select';
import { Switch } from '../../components/ui/switch';
import { Avatar } from '../../components/layout/app_shell';
import { use_auth } from '../../context/auth_context';
import { use_toast } from '../../context/toast_context';
import { error_message, http, query_string } from '../../lib/api';
import { format_date } from '../../lib/format';
import { use_debounced, use_document_title } from '../../lib/hooks';
import type { Paged, User } from '../../lib/types';

const ROLE_FILTER = [
  { value: 'all', label: 'All Roles' },
  { value: 'buyer', label: 'Buyers' },
  { value: 'admin', label: 'Admins' },
];

const ROLE_OPTIONS = [
  { value: 'buyer', label: 'Buyer' },
  { value: 'admin', label: 'Admin' },
];

export default function UsersPage() {
  use_document_title('Users');
  const toast = use_toast();
  const { user: me } = use_auth();
  const [search, set_search] = useState('');
  const [role, set_role] = useState('all');
  const [page, set_page] = useState(1);
  const [busy_id, set_busy_id] = useState<string | null>(null);
  const q = use_debounced(search);

  const { data, loading, error, reload, set_data } = use_load(signal => http.get<Paged<User>>(`/admin/users${query_string({ q, role, page, page_size: 15 })}`, signal), [q, role, page]);

  const update = async (target: User, patch: { role?: string; isActive?: boolean }) => {
    set_busy_id(target.id);
    try {
      const result = await http.patch<{ data: User }>(`/admin/users/${target.id}`, patch);
      set_data(current => (current ? { ...current, data: current.data.map(row => (row.id === target.id ? result.data : row)) } : current));
      toast.success('User updated');
    } catch (err) {
      toast.error(error_message(err));
    } finally {
      set_busy_id(null);
    }
  };

  return (
    <>
      <AdminHeader title="Users" subtitle="Change roles or disable accounts." />
      <Toolbar>
        <SearchField
          label="Search by Name or Email"
          value={search}
          on_change={value => {
            set_search(value);
            set_page(1);
          }}
        />
        <Select
          label="Role"
          value={role}
          options={ROLE_FILTER}
          on_change={value => {
            set_role(value);
            set_page(1);
          }}
        />
      </Toolbar>
      {error ? (
        <ErrorState message={error} on_retry={reload} />
      ) : loading && !data ? (
        <TableSkeleton cols={5} />
      ) : data && data.data.length === 0 ? (
        <EmptyState icon={<UsersIcon size={52} strokeWidth={1.5} />} title="No Users Found" message="Try a different search or role." />
      ) : (
        data && (
          <div className={loading ? 'is-refreshing' : ''}>
            <div className="table-wrap">
              <table className="table">
                <thead>
                  <tr>
                    <th>User</th>
                    <th>Email</th>
                    <th>Role</th>
                    <th>Joined</th>
                    <th>Active</th>
                  </tr>
                </thead>
                <tbody>
                  {data.data.map(row => {
                    const is_me = row.id === me?.id;
                    const lock = is_me ? 'You cannot change your own role or status' : undefined;
                    return (
                      <tr key={row.id}>
                        <td>
                          <span className="inline-meta">
                            <Avatar name={row.name} url={row.avatarUrl} />
                            <span className="cell-truncate" title={row.name}>
                              {row.name}
                              {is_me ? ' (you)' : ''}
                            </span>
                          </span>
                        </td>
                        <td>
                          <span className="cell-truncate" title={row.email}>
                            {row.email}
                          </span>
                        </td>
                        <td className="cell-select" title={lock}>
                          <Select label="Role" compact value={row.role} options={ROLE_OPTIONS} disabled={is_me || busy_id === row.id} on_change={value => update(row, { role: value })} />
                        </td>
                        <td>{format_date(row.createdAt)}</td>
                        <td title={lock}>
                          <Switch label={row.isActive ? 'Active' : 'Disabled'} checked={row.isActive} disabled={is_me || busy_id === row.id} on_change={checked => update(row, { isActive: checked })} />
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
            <Pagination page={data.page} pages={data.pages} on_change={set_page} />
          </div>
        )
      )}
    </>
  );
}
