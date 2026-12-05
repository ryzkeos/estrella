import { useState, type FormEvent } from 'react';
import { Modal } from '../ui/modal';
import { TextField } from '../ui/field';
import { Select } from '../ui/select';
import { Switch } from '../ui/switch';
import { Spinner } from '../ui/feedback';
import { use_toast } from '../../context/toast_context';
import { ApiError, error_message, http } from '../../lib/api';
import { TAG_LABELS } from '../../lib/format';
import type { Category, Product } from '../../lib/types';

interface ProductModalProps {
  store_id: string;
  product: Product | null;
  categories: Category[];
  on_close: () => void;
  on_saved: () => void;
}

export function ProductModal({ store_id, product, categories, on_close, on_saved }: ProductModalProps) {
  const toast = use_toast();
  const [name, set_name] = useState(product?.name ?? '');
  const [brand, set_brand] = useState(product?.brand ?? '');
  const [category_id, set_category_id] = useState(product?.categoryId ?? categories[0]?.id ?? '');
  const [price, set_price] = useState(product ? String(product.price) : '');
  const [size_label, set_size_label] = useState(product?.sizeLabel ?? '');
  const [tags, set_tags] = useState<string[]>(product?.tags ?? []);
  const [in_stock, set_in_stock] = useState(product?.inStock ?? true);
  const [saving, set_saving] = useState(false);
  const [errors, set_errors] = useState<Record<string, string>>({});

  const toggle_tag = (tag: string) => set_tags(current => (current.includes(tag) ? current.filter(item => item !== tag) : [...current, tag]));

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    if (saving) return;
    const next: Record<string, string> = {};
    if (name.trim().length < 2) next.name = 'Name must be at least 2 characters';
    if (!category_id) next.categoryId = 'Choose a category';
    const amount = Number(price);
    if (price.trim() === '' || Number.isNaN(amount) || amount < 0) next.price = 'Enter a price of 0 or more';
    set_errors(next);
    if (Object.keys(next).length > 0) return;

    set_saving(true);
    const body = { categoryId: category_id, name: name.trim(), brand: brand.trim() || null, price: amount, sizeLabel: size_label.trim() || null, inStock: in_stock, tags };
    try {
      if (product) await http.patch(`/admin/products/${product.id}`, body);
      else await http.post('/admin/products', { ...body, storeId: store_id });
      toast.success(product ? 'Product updated' : 'Product added');
      on_saved();
    } catch (err) {
      if (err instanceof ApiError && err.details) set_errors(err.details);
      else toast.error(error_message(err));
    } finally {
      set_saving(false);
    }
  };

  return (
    <Modal title={product ? 'Edit Product' : 'Add Product'} on_close={on_close} wide>
      <form onSubmit={submit} noValidate className="modal-form">
        <div className="form-grid">
          <TextField label="Product Name" value={name} onChange={event => set_name(event.target.value)} error={errors.name} maxLength={120} wrapper_class="span-all" />
          <TextField label="Brand" value={brand} onChange={event => set_brand(event.target.value)} error={errors.brand} maxLength={80} />
          <Select label="Category" value={category_id} options={categories.map(category => ({ value: category.id, label: category.name }))} on_change={set_category_id} error={errors.categoryId} />
          <TextField label="Price" type="number" min="0" step="0.01" inputMode="decimal" value={price} onChange={event => set_price(event.target.value)} error={errors.price} />
          <TextField label="Size or Pack" value={size_label} onChange={event => set_size_label(event.target.value)} error={errors.sizeLabel} maxLength={60} />
        </div>
        <fieldset className="icon-picker">
          <legend>Dietary Tags</legend>
          <div className="chip-row">
            {Object.entries(TAG_LABELS).map(([tag, label]) => (
              <button key={tag} type="button" className="chip" aria-pressed={tags.includes(tag)} onClick={() => toggle_tag(tag)}>
                {label}
              </button>
            ))}
          </div>
        </fieldset>
        <Switch label="In Stock" checked={in_stock} on_change={set_in_stock} />
        <div className="modal-actions">
          <button type="button" className="btn btn-outline" onClick={on_close}>
            Cancel
          </button>
          <button type="submit" className="btn btn-primary" disabled={saving}>
            {saving && <Spinner label="Saving" />}
            {saving ? 'Saving' : 'Save Product'}
          </button>
        </div>
      </form>
    </Modal>
  );
}
