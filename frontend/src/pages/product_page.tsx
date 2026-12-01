import { useState, type ReactNode } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { AsyncView } from '../components/async_view';
import { BatchRow } from '../components/batch_row';
import { EmptyState } from '../components/empty_state';
import { FormModal } from '../components/form_modal';
import { EditIcon, PlusIcon, TrashIcon } from '../components/icons';
import { Marquee } from '../components/marquee';
import { PageHead } from '../components/page_head';
import { ProductRow } from '../components/product_row';
import { DetailSkeleton } from '../components/skeleton';
import { StackTrail } from '../components/stack_trail';
import { use_auth } from '../context/auth_context';
import { use_ui } from '../context/ui_context';
import { use_async } from '../hooks/use_async';
import { use_delete } from '../hooks/use_delete';
import { use_document_title } from '../hooks/use_document_title';
import { api } from '../lib/api';
import { batch_fields, batch_initial, batch_payload, product_fields, product_initial, product_payload } from '../lib/forms';
import { format_grams, format_money, format_shelf_life, show } from '../lib/format';
import { format_text } from '../lib/text_case';
import type { Batch } from '../lib/types';

function InfoItem({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="info_item">
      <dt>{label}</dt>
      <dd>
        <Marquee>{children}</Marquee>
      </dd>
    </div>
  );
}

function per_100(value: number | null, unit: string): string {
  return value === null ? '—' : `${value} ${unit}`;
}

type Dialog = { kind: 'batch'; batch: Batch | null } | { kind: 'product' } | null;

export function ProductPage() {
  const { product_id = '' } = useParams();
  const navigate = useNavigate();
  const { is_admin } = use_auth();
  const { notify } = use_ui();
  const state = use_async(() => api.get_product(product_id), [product_id]);
  const [dialog, set_dialog] = useState<Dialog>(null);
  const go_to_brand = () => navigate(state.data ? `/brands/${state.data.brand.id}` : '/browse');
  const batch_delete = use_delete(state.reload);
  const product_delete = use_delete(go_to_brand);
  const is_busy = batch_delete.is_busy || product_delete.is_busy;
  use_document_title(state.data?.product.name ?? null);

  return (
    <AsyncView state={state} skeleton={<DetailSkeleton />}>
      {({ product, brand, category, brands, batches, siblings }) => {
        const actions = is_admin ? (
          <>
            <button type="button" className="button" onClick={() => set_dialog({ kind: 'product' })} disabled={is_busy}>
              <EditIcon />
              Edit Info
            </button>
            <button type="button" className="button" onClick={() => set_dialog({ kind: 'batch', batch: null })} disabled={is_busy}>
              <PlusIcon />
              Add Batch
            </button>
            <button
              type="button"
              className="button button_danger"
              disabled={is_busy}
              onClick={() =>
                product_delete.request_delete({
                  resource: 'products',
                  id: product.id,
                  title: 'Delete Product',
                  message: `Delete "${product.name}" with all of its batches? This cannot be undone.`,
                  success: 'Product Deleted',
                })
              }
            >
              <TrashIcon />
              Delete
            </button>
          </>
        ) : undefined;
        const stock = batches.filter((batch) => batch.state !== 'expired').reduce((sum, batch) => sum + batch.quantity, 0);

        return (
          <>
            <StackTrail
              levels={[
                { label: 'Categories', to: '/browse' },
                { label: category.name, to: `/categories/${category.id}` },
                { label: brand.name, to: `/brands/${brand.id}` },
                { label: product.name },
              ]}
            />
            <PageHead title={product.name} subtitle={`${product.form || 'Product'} · ${brand.name}`} image_url={product.image_url} actions={actions} />

            <section className="section" aria-labelledby="info_heading">
              <h2 id="info_heading" className="section_title">
                Information
              </h2>
              <dl className="info_grid">
                <InfoItem label="Brand">
                  <Link to={`/brands/${brand.id}`}>{brand.name}</Link>
                </InfoItem>
                <InfoItem label="Category">
                  <Link to={`/categories/${category.id}`}>{category.name}</Link>
                </InfoItem>
                <InfoItem label="SKU">{show(product.sku)}</InfoItem>
                <InfoItem label="Form">{show(product.form)}</InfoItem>
                <InfoItem label="Pack Size">{format_grams(product.pack_size_g)}</InfoItem>
                <InfoItem label="Price">{format_money(product.price_php)}</InfoItem>
                <InfoItem label="Store At">{`${product.storage_temp_c} °C`}</InfoItem>
                <InfoItem label="Shelf Life">{format_shelf_life(product.shelf_life_days)}</InfoItem>
                <InfoItem label="Origin">{show(product.origin)}</InfoItem>
                <InfoItem label="Allergens">{show(product.allergens)}</InfoItem>
                <InfoItem label="In Stock">{`${stock} packs`}</InfoItem>
              </dl>
              {product.description && (
                <div className="text_block">
                  <p>{format_text(product.description)}</p>
                </div>
              )}
            </section>

            <section className="section" aria-labelledby="nutrition_heading">
              <h2 id="nutrition_heading" className="section_title">
                Nutrition per 100 g
              </h2>
              <dl className="info_grid">
                <InfoItem label="Calories">{per_100(product.calories_kcal, 'kcal')}</InfoItem>
                <InfoItem label="Protein">{per_100(product.protein_g, 'g')}</InfoItem>
                <InfoItem label="Fat">{per_100(product.fat_g, 'g')}</InfoItem>
                <InfoItem label="Carbs">{per_100(product.carbs_g, 'g')}</InfoItem>
              </dl>
              {product.ingredients && (
                <div className="text_block">
                  <p>
                    <strong>Ingredients: </strong>
                    {product.ingredients}
                  </p>
                </div>
              )}
            </section>

            <section className="section" aria-labelledby="batches_heading">
              <h2 id="batches_heading" className="section_title">
                Batches
              </h2>
              {batches.length === 0 ? (
                <EmptyState title="No Batches Yet" message={is_admin ? 'Add a batch to track stock and expiry.' : 'No stock is listed for this product.'} />
              ) : (
                <ul className="batch_list">
                  {batches.map((batch) => (
                    <BatchRow
                      key={batch.id}
                      batch={batch}
                      is_busy={is_busy}
                      on_edit={is_admin ? () => set_dialog({ kind: 'batch', batch }) : undefined}
                      on_delete={
                        is_admin
                          ? () =>
                              batch_delete.request_delete({
                                resource: 'batches',
                                id: batch.id,
                                title: 'Delete Batch',
                                message: `Delete lot ${batch.lot_code}?`,
                                success: 'Batch Deleted',
                              })
                          : undefined
                      }
                    />
                  ))}
                </ul>
              )}
            </section>

            {siblings.length > 0 && (
              <section className="section" aria-labelledby="siblings_heading">
                <h2 id="siblings_heading" className="section_title">
                  More From {brand.name}
                </h2>
                <ul className="product_list">
                  {siblings.map((item) => (
                    <ProductRow key={item.id} product={item} />
                  ))}
                </ul>
              </section>
            )}

            {dialog?.kind === 'product' && (
              <FormModal
                title="Edit Product"
                fields={product_fields(brands)}
                initial={product_initial(product, brand.id)}
                submit_label="Save Changes"
                on_submit={async (values) => {
                  await api.save('products', product.id, product_payload(values));
                  notify('Product Updated', 'success');
                  state.reload();
                }}
                on_close={() => set_dialog(null)}
              />
            )}
            {dialog?.kind === 'batch' && (
              <FormModal
                title={dialog.batch ? 'Edit Batch' : 'Add Batch'}
                fields={batch_fields}
                initial={batch_initial(dialog.batch)}
                submit_label={dialog.batch ? 'Save Changes' : 'Add Batch'}
                on_submit={async (values) => {
                  await api.save('batches', dialog.batch?.id ?? null, batch_payload(values, product.id));
                  notify(dialog.batch ? 'Batch Updated' : 'Batch Added', 'success');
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
