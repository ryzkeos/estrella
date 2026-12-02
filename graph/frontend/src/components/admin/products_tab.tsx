import { useState } from 'react';
import { Package, Pencil, Plus, Trash2 } from 'lucide-react';
import { EmptyState, ErrorState } from '../ui/feedback';
import { use_confirm } from '../ui/modal';
import { Select } from '../ui/select';
import { Switch } from '../ui/switch';
import { use_toast } from '../../context/toast_context';
import { error_message, http, query_string } from '../../lib/api';
import { format_price, TAG_LABELS } from '../../lib/format';
import { use_debounced } from '../../lib/hooks';
import type { Category, Product } from '../../lib/types';
import { ProductModal } from './product_modal';
import { SearchField } from './search_field';
import { TableSkeleton, Toolbar } from './page_header';
import { use_load } from './use_load';

export function ProductsTab({ store_id }: { store_id: string }) {
  const toast = use_toast();
  const confirm = use_confirm();
  const [search, set_search] = useState('');
  const [category, set_category] = useState('');
  const [editing, set_editing] = useState<Product | 'new' | null>(null);
  const [busy_id, set_busy_id] = useState<string | null>(null);
  const q = use_debounced(search);

  const categories = use_load(signal => http.get<{ data: Category[] }>('/categories', signal), []);
  const products = use_load(signal => http.get<{ data: Product[] }>(`/stores/${store_id}/products${query_string({ q, category })}`, signal), [store_id, q, category]);

  const category_list = categories.data?.data ?? [];

  const toggle_stock = async (product: Product, checked: boolean) => {
    set_busy_id(product.id);
    try {
      await http.patch(`/admin/products/${product.id}`, { inStock: checked });
      products.set_data(current => (current ? { data: current.data.map(item => (item.id === product.id ? { ...item, inStock: checked } : item)) } : current));
    } catch (err) {
      toast.error(error_message(err));
    } finally {
      set_busy_id(null);
    }
  };

  const remove = async (product: Product) => {
    const ok = await confirm({ title: 'Delete product', message: `Delete ${product.name}?`, confirm_label: 'Delete product', danger: true });
    if (!ok) return;
    set_busy_id(product.id);
    try {
      await http.delete(`/admin/products/${product.id}`);
      toast.success('Product deleted');
      products.reload();
    } catch (err) {
      toast.error(error_message(err));
    } finally {
      set_busy_id(null);
    }
  };

  return (
    <section className="card card-pad">
      <Toolbar>
        <SearchField label="Search products" value={search} on_change={set_search} />
        <Select label="Category" value={category} options={[{ value: '', label: 'All categories' }, ...category_list.map(item => ({ value: item.slug, label: item.name }))]} on_change={set_category} />
        <button type="button" className="btn btn-primary admin-toolbar-action" onClick={() => set_editing('new')} disabled={category_list.length === 0}>
          <Plus size={18} aria-hidden="true" />
          Add product
        </button>
      </Toolbar>
      {products.error ? (
        <ErrorState message={products.error} on_retry={products.reload} />
      ) : products.loading && !products.data ? (
        <TableSkeleton cols={6} />
      ) : products.data && products.data.data.length === 0 ? (
        <EmptyState icon={<Package size={52} strokeWidth={1.5} />} title={q || category ? 'No products match' : 'No products yet'} message={q || category ? 'Try a different search or category.' : 'Add the frozen products this store sells.'} />
      ) : (
        products.data && (
          <div className={`table-wrap ${products.loading ? 'is-refreshing' : ''}`}>
            <table className="table">
              <thead>
                <tr>
                  <th>Product</th>
                  <th>Category</th>
                  <th>Size</th>
                  <th className="num">Price</th>
                  <th>Tags</th>
                  <th>Stock</th>
                  <th>
                    <span className="visually-hidden">Actions</span>
                  </th>
                </tr>
              </thead>
              <tbody>
                {products.data.data.map(product => (
                  <tr key={product.id}>
                    <td>
                      <span className="cell-truncate" title={`${product.name}${product.brand ? ` by ${product.brand}` : ''}`}>
                        {product.name}
                      </span>
                      {product.brand && <span className="admin-muted cell-truncate">{product.brand}</span>}
                    </td>
                    <td>
                      <span className="cell-truncate" title={product.categoryName ?? ''}>
                        {product.categoryName}
                      </span>
                    </td>
                    <td>{product.sizeLabel || 'Not listed'}</td>
                    <td className="num">{format_price(product.price, product.currency)}</td>
                    <td>
                      <span className="badge-row">
                        {product.tags.length === 0 ? <span className="admin-muted">None</span> : product.tags.map(tag => <span key={tag} className="badge">{TAG_LABELS[tag] ?? tag}</span>)}
                      </span>
                    </td>
                    <td>
                      <Switch label={product.inStock ? 'In stock' : 'Out'} checked={product.inStock} disabled={busy_id === product.id} on_change={checked => toggle_stock(product, checked)} />
                    </td>
                    <td>
                      <div className="table-actions">
                        <button type="button" className="icon-btn" aria-label={`Edit ${product.name}`} onClick={() => set_editing(product)}>
                          <Pencil size={18} aria-hidden="true" />
                        </button>
                        <button type="button" className="icon-btn" aria-label={`Delete ${product.name}`} disabled={busy_id === product.id} onClick={() => remove(product)}>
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
        <ProductModal
          store_id={store_id}
          product={editing === 'new' ? null : editing}
          categories={category_list}
          on_close={() => set_editing(null)}
          on_saved={() => {
            set_editing(null);
            products.reload();
          }}
        />
      )}
    </section>
  );
}
