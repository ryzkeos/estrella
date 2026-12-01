import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { AsyncView } from '../components/async_view';
import { EmptyState } from '../components/empty_state';
import { EntityCard } from '../components/entity_card';
import { FormModal } from '../components/form_modal';
import { PlusIcon } from '../components/icons';
import { PageHead } from '../components/page_head';
import { StackTrail } from '../components/stack_trail';
import { CardGridSkeleton, DetailSkeleton } from '../components/skeleton';
import { WatchTable } from '../components/watch_table';
import { use_auth } from '../context/auth_context';
import { use_ui } from '../context/ui_context';
import { use_async } from '../hooks/use_async';
import { use_delete } from '../hooks/use_delete';
import { use_document_title } from '../hooks/use_document_title';
import { api } from '../lib/api';
import { brand_fields, brand_initial, brand_payload, category_fields, category_initial, category_payload } from '../lib/forms';
import { plural } from '../lib/format';
import type { BrandListItem } from '../lib/types';

type Dialog = { kind: 'brand'; brand: BrandListItem | null } | { kind: 'category' } | null;

export function CategoryPage() {
  const { category_id = '' } = useParams();
  const { is_admin } = use_auth();
  const { notify } = use_ui();
  const state = use_async(() => api.get_category(category_id), [category_id]);
  const { request_delete, is_busy } = use_delete(state.reload);
  const [dialog, set_dialog] = useState<Dialog>(null);
  use_document_title(state.data?.category.name ?? null);

  return (
    <AsyncView
      state={state}
      skeleton={
        <>
          <DetailSkeleton />
          <CardGridSkeleton />
        </>
      }
    >
      {({ category, brands, watch }) => {
        const actions = is_admin ? (
          <>
            <button type="button" className="button" onClick={() => set_dialog({ kind: 'category' })}>
              Edit Category
            </button>
            <button type="button" className="button button_primary" onClick={() => set_dialog({ kind: 'brand', brand: null })}>
              <PlusIcon />
              Add Brand
            </button>
          </>
        ) : undefined;

        return (
          <>
            <StackTrail levels={[{ label: 'Categories', to: '/browse' }, { label: category.name }]} />
            <PageHead title={category.name} subtitle={category.description || 'Pick a brand to see its products.'} image_url={category.image_url} actions={actions} />

            <section className="section" aria-labelledby="brands_heading">
              <h2 id="brands_heading" className="section_title">
                Brands
              </h2>
              {brands.length === 0 ? (
                <EmptyState title="No Brands Yet" message={is_admin ? 'Add the first brand for this category.' : 'No brands have been added yet.'} />
              ) : (
                <ul className="card_grid">
                  {brands.map((brand) => (
                    <li key={brand.id}>
                      <EntityCard
                        to={`/brands/${brand.id}`}
                        title={brand.name}
                        subtitle={brand.origin || undefined}
                        meta={plural(brand.product_count, 'product')}
                        image_url={brand.image_url}
                        with_media
                        is_busy={is_busy}
                        on_edit={is_admin ? () => set_dialog({ kind: 'brand', brand }) : undefined}
                        on_delete={
                          is_admin
                            ? () =>
                                request_delete({
                                  resource: 'brands',
                                  id: brand.id,
                                  title: 'Delete Brand',
                                  message: `Delete "${brand.name}" with its products and batches? This cannot be undone.`,
                                  success: 'Brand Deleted',
                                })
                            : undefined
                        }
                      />
                    </li>
                  ))}
                </ul>
              )}
            </section>

            <section className="section" aria-labelledby="watch_heading">
              <h2 id="watch_heading" className="section_title">
                Expiry Watch
              </h2>
              {watch.length === 0 ? (
                <EmptyState title="Nothing Close to Expiry" message="No batches in this category expire in the next 30 days." />
              ) : (
                <>
                  <WatchTable rows={watch} />
                  <p className="section_note">
                    <Link to={`/watch?category_id=${category.id}`}>See the full expiry watch for this category</Link>
                  </p>
                </>
              )}
            </section>

            {dialog?.kind === 'category' && (
              <FormModal
                title="Edit Category"
                fields={category_fields}
                initial={category_initial(category)}
                submit_label="Save Changes"
                on_submit={async (values) => {
                  await api.save('categories', category.id, category_payload(values));
                  notify('Category Updated', 'success');
                  state.reload();
                }}
                on_close={() => set_dialog(null)}
              />
            )}
            {dialog?.kind === 'brand' && (
              <FormModal
                title={dialog.brand ? 'Edit Brand' : 'Add Brand'}
                fields={brand_fields}
                initial={brand_initial(dialog.brand)}
                submit_label={dialog.brand ? 'Save Changes' : 'Add Brand'}
                on_submit={async (values) => {
                  await api.save('brands', dialog.brand?.id ?? null, brand_payload(values, category.id));
                  notify(dialog.brand ? 'Brand Updated' : 'Brand Added', 'success');
                  state.reload();
                }}
                on_close={() => set_dialog(null)}
              />
            )}
          </>
        );
      }}
    </AsyncView>
  );
}
