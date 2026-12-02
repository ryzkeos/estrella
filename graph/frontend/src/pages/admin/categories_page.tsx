import { useState, type FormEvent } from 'react';
import { Layers, Pencil, Plus, Trash2 } from 'lucide-react';
import { AdminHeader, TableSkeleton } from '../../components/admin/page_header';
import { use_load } from '../../components/admin/use_load';
import { EmptyState, ErrorState, Spinner } from '../../components/ui/feedback';
import { TextField } from '../../components/ui/field';
import { CATEGORY_ICON_NAMES, CategoryIcon } from '../../components/ui/icons';
import { Modal, use_confirm } from '../../components/ui/modal';
import { use_toast } from '../../context/toast_context';
import { ApiError, error_message, http } from '../../lib/api';
import { use_document_title } from '../../lib/hooks';
import type { Category } from '../../lib/types';

function CategoryModal({ category, on_close, on_saved }: { category: Category | null; on_close: () => void; on_saved: () => void }) {
  const toast = use_toast();
  const [name, set_name] = useState(category?.name ?? '');
  const [icon, set_icon] = useState(category?.icon ?? 'snowflake');
  const [saving, set_saving] = useState(false);
  const [errors, set_errors] = useState<Record<string, string>>({});

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    if (saving) return;
    if (name.trim().length < 2) return set_errors({ name: 'Name must be at least 2 characters' });
    set_saving(true);
    set_errors({});
    try {
      if (category) await http.patch(`/admin/categories/${category.id}`, { name: name.trim(), icon });
      else await http.post('/admin/categories', { name: name.trim(), icon });
      toast.success(category ? 'Category updated' : 'Category added');
      on_saved();
    } catch (err) {
      if (err instanceof ApiError && err.details) set_errors(err.details);
      else toast.error(error_message(err));
    } finally {
      set_saving(false);
    }
  };

  return (
    <Modal title={category ? 'Edit category' : 'Add category'} on_close={on_close}>
      <form onSubmit={submit} noValidate className="modal-form">
        <TextField label="Name" value={name} onChange={event => set_name(event.target.value)} error={errors.name} maxLength={60} />
        <fieldset className="icon-picker">
          <legend>Icon</legend>
          <div className="icon-picker-grid">
            {CATEGORY_ICON_NAMES.map(option => (
              <button key={option} type="button" className="chip chip-icon" aria-pressed={icon === option} aria-label={option.replace(/_/g, ' ')} onClick={() => set_icon(option)}>
                <CategoryIcon name={option} size={20} />
              </button>
            ))}
          </div>
        </fieldset>
        <div className="modal-actions">
          <button type="button" className="btn btn-outline" onClick={on_close}>
            Cancel
          </button>
          <button type="submit" className="btn btn-primary" disabled={saving}>
            {saving && <Spinner label="Saving" />}
            {saving ? 'Saving' : 'Save category'}
          </button>
        </div>
      </form>
    </Modal>
  );
}

export default function CategoriesPage() {
  use_document_title('Categories');
  const toast = use_toast();
  const confirm = use_confirm();
  const { data, loading, error, reload } = use_load(signal => http.get<{ data: Category[] }>('/admin/categories', signal), []);
  const [editing, set_editing] = useState<Category | 'new' | null>(null);
  const [busy_id, set_busy_id] = useState<string | null>(null);

  const remove = async (category: Category) => {
    const ok = await confirm({ title: 'Delete category', message: `Delete ${category.name}? Categories with products cannot be deleted.`, confirm_label: 'Delete category', danger: true });
    if (!ok) return;
    set_busy_id(category.id);
    try {
      await http.delete(`/admin/categories/${category.id}`);
      toast.success('Category deleted');
      reload();
    } catch (err) {
      toast.error(error_message(err));
    } finally {
      set_busy_id(null);
    }
  };

  return (
    <>
      <AdminHeader
        title="Categories"
        subtitle="Frozen food groups buyers can filter by."
        actions={
          <button type="button" className="btn btn-primary" onClick={() => set_editing('new')}>
            <Plus size={18} aria-hidden="true" />
            Add category
          </button>
        }
      />
      {error ? (
        <ErrorState message={error} on_retry={reload} />
      ) : loading && !data ? (
        <TableSkeleton cols={4} />
      ) : data && data.data.length === 0 ? (
        <EmptyState icon={<Layers size={52} strokeWidth={1.5} />} title="No categories yet" message="Add a category so products can be grouped." />
      ) : (
        data && (
          <div className="table-wrap">
            <table className="table">
              <thead>
                <tr>
                  <th>Category</th>
                  <th>Slug</th>
                  <th className="num">Products</th>
                  <th>
                    <span className="visually-hidden">Actions</span>
                  </th>
                </tr>
              </thead>
              <tbody>
                {data.data.map(category => (
                  <tr key={category.id}>
                    <td>
                      <span className="inline-meta">
                        <CategoryIcon name={category.icon} />
                        <span className="cell-truncate" title={category.name}>
                          {category.name}
                        </span>
                      </span>
                    </td>
                    <td className="admin-muted">{category.slug}</td>
                    <td className="num">{category.productCount ?? 0}</td>
                    <td>
                      <div className="table-actions">
                        <button type="button" className="icon-btn" aria-label={`Edit ${category.name}`} onClick={() => set_editing(category)}>
                          <Pencil size={18} aria-hidden="true" />
                        </button>
                        <button type="button" className="icon-btn" aria-label={`Delete ${category.name}`} disabled={busy_id === category.id} onClick={() => remove(category)}>
                          <Trash2 size={18} aria-hidden="true" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )
      )}
      {editing && (
        <CategoryModal
          category={editing === 'new' ? null : editing}
          on_close={() => set_editing(null)}
          on_saved={() => {
            set_editing(null);
            reload();
          }}
        />
      )}
    </>
  );
}
