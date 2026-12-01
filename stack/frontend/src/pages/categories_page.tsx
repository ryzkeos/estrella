import { useState } from 'react';
import { AsyncView } from '../components/async_view';
import { EmptyState } from '../components/empty_state';
import { EntityCard } from '../components/entity_card';
import { FormModal } from '../components/form_modal';
import { PlusIcon } from '../components/icons';
import { PageHead } from '../components/page_head';
import { StackTrail } from '../components/stack_trail';
import { CardGridSkeleton } from '../components/skeleton';
import { use_auth } from '../context/auth_context';
import { use_ui } from '../context/ui_context';
import { use_async } from '../hooks/use_async';
import { use_delete } from '../hooks/use_delete';
import { use_document_title } from '../hooks/use_document_title';
import { api } from '../lib/api';
import { category_fields, category_initial, category_payload } from '../lib/forms';
import { plural } from '../lib/format';
import type { CategoryListItem } from '../lib/types';

export function CategoriesPage() {
  const { is_admin } = use_auth();
  const { notify } = use_ui();
  const state = use_async(() => api.list_categories(), []);
  const { request_delete, is_busy } = use_delete(state.reload);
  const [dialog, set_dialog] = useState<{ category: CategoryListItem | null } | null>(null);
  use_document_title('Categories');

  const add_button = is_admin ? (
    <button type="button" className="button button_primary" onClick={() => set_dialog({ category: null })}>
      <PlusIcon />
      Add Category
    </button>
  ) : undefined;

  return (
    <>
      <StackTrail levels={[{ label: 'Categories' }]} />
      <PageHead title="Categories" subtitle="Pick a category to see its brands, products and stock." actions={add_button} />
      <AsyncView state={state} skeleton={<CardGridSkeleton />}>
        {(categories) =>
          categories.length === 0 ? (
            <EmptyState
              title="No Categories Yet"
              message={is_admin ? 'Add the first category to get started.' : 'Nothing has been added yet. Please check back later.'}
              action={add_button}
            />
          ) : (
            <ul className="card_grid">
              {categories.map((category) => (
                <li key={category.id}>
                  <EntityCard
                    to={`/categories/${category.id}`}
                    title={category.name}
                    text={category.description}
                    meta={`${plural(category.brand_count, 'brand')} · ${plural(category.product_count, 'product')}`}
                    image_url={category.image_url}
                    with_media
                    is_busy={is_busy}
                    on_edit={is_admin ? () => set_dialog({ category }) : undefined}
                    on_delete={
                      is_admin
                        ? () =>
                            request_delete({
                              resource: 'categories',
                              id: category.id,
                              title: 'Delete Category',
                              message: `Delete "${category.name}" with all of its brands, products and batches? This cannot be undone.`,
                              success: 'Category Deleted',
                            })
                        : undefined
                    }
                  />
                </li>
              ))}
            </ul>
          )
        }
      </AsyncView>
      {dialog && (
        <FormModal
          title={dialog.category ? 'Edit Category' : 'Add Category'}
          fields={category_fields}
          initial={category_initial(dialog.category)}
          submit_label={dialog.category ? 'Save Changes' : 'Add Category'}
          on_submit={async (values) => {
            await api.save('categories', dialog.category?.id ?? null, category_payload(values));
            notify(dialog.category ? 'Category Updated' : 'Category Added', 'success');
            state.reload();
          }}
          on_close={() => set_dialog(null)}
        />
      )}
    </>
  );
}
