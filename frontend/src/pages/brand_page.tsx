import { useState } from 'react';
import { useParams } from 'react-router-dom';
import { AsyncView } from '../components/async_view';
import { EmptyState } from '../components/empty_state';
import { FormModal } from '../components/form_modal';
import { EditIcon, PlusIcon } from '../components/icons';
import { PageHead } from '../components/page_head';
import { ProductRow } from '../components/product_row';
import { StackTrail } from '../components/stack_trail';
import { CardGridSkeleton, DetailSkeleton } from '../components/skeleton';
import { use_auth } from '../context/auth_context';
import { use_ui } from '../context/ui_context';
import { use_async } from '../hooks/use_async';
import { use_delete } from '../hooks/use_delete';
import { use_document_title } from '../hooks/use_document_title';
import { api } from '../lib/api';
import { brand_fields, brand_initial, brand_payload, product_fields, product_initial, product_payload } from '../lib/forms';
import { format_text } from '../lib/text_case';
import type { ProductListItem } from '../lib/types';

type Dialog = { kind: 'product'; product: ProductListItem | null } | { kind: 'brand' } | null;

export function BrandPage() {
  const { brand_id = '' } = useParams();
  const { is_admin } = use_auth();
  const { notify } = use_ui();
  const state = use_async(() => api.get_brand(brand_id), [brand_id]);
  const { request_delete, is_busy } = use_delete(state.reload);
  const [dialog, set_dialog] = useState<Dialog>(null);
  use_document_title(state.data?.brand.name ?? null);

  return (
    <AsyncView
      state={state}
      skeleton={
        <>
          <DetailSkeleton />
          <CardGridSkeleton count={3} />
        </>
      }
    >
      {({ brand, category, brands, products }) => {
        const facts = [brand.origin, brand.founded_year ? `Founded ${brand.founded_year}` : ''].filter(Boolean).join(' · ');
        const actions = is_admin ? (
          <>
            <button type="button" className="button" onClick={() => set_dialog({ kind: 'brand' })}>
              <EditIcon />
              Edit Brand
            </button>
            <button type="button" className="button button_primary" onClick={() => set_dialog({ kind: 'product', product: null })}>
              <PlusIcon />
              Add Product
            </button>
          </>
        ) : undefined;

        return (
          <>
            <StackTrail levels={[{ label: 'Categories', to: '/browse' }, { label: category.name, to: `/categories/${category.id}` }, { label: brand.name }]} />
            <PageHead title={brand.name} subtitle={facts || undefined} image_url={brand.image_url} actions={actions} />
            {brand.description && (
              <div className="text_block">
                <p>{format_text(brand.description)}</p>
              </div>
            )}

            <section className="section" aria-labelledby="products_heading">
              <h2 id="products_heading" className="section_title">
                Products
              </h2>
              {products.length === 0 ? (
                <EmptyState title="No Products Yet" message={is_admin ? 'Add the first product for this brand.' : 'No products have been added yet.'} />
              ) : (
                <ul className="product_list">
                  {products.map((product) => (
                    <ProductRow
                      key={product.id}
                      product={product}
                      is_busy={is_busy}
                      on_edit={is_admin ? () => set_dialog({ kind: 'product', product }) : undefined}
                      on_delete={
                        is_admin
                          ? () =>
                              request_delete({
                                resource: 'products',
                                id: product.id,
                                title: 'Delete Product',
                                message: `Delete "${product.name}" with all of its batches? This cannot be undone.`,
                                success: 'Product Deleted',
                              })
                          : undefined
                      }
                    />
                  ))}
                </ul>
              )}
            </section>

            {dialog?.kind === 'brand' && (
              <FormModal
                title="Edit Brand"
                fields={brand_fields}
                initial={brand_initial(brand)}
                submit_label="Save Changes"
                on_submit={async (values) => {
                  await api.save('brands', brand.id, brand_payload(values, category.id));
                  notify('Brand Updated', 'success');
                  state.reload();
                }}
                on_close={() => set_dialog(null)}
              />
            )}
            {dialog?.kind === 'product' && (
              <FormModal
                title={dialog.product ? 'Edit Product' : 'Add Product'}
                fields={product_fields(brands)}
                initial={product_initial(dialog.product, brand.id)}
                submit_label={dialog.product ? 'Save Changes' : 'Add Product'}
                on_submit={async (values) => {
                  await api.save('products', dialog.product?.id ?? null, product_payload(values));
                  notify(dialog.product ? 'Product Updated' : 'Product Added', 'success');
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
