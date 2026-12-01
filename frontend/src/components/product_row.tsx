import { Link } from 'react-router-dom';
import { format_day, format_grams, format_money, plural } from '../lib/format';
import type { ProductListItem } from '../lib/types';
import { Avatar } from './avatar';
import { EditIcon, TrashIcon } from './icons';

interface ProductRowProps {
  product: ProductListItem;
  is_busy?: boolean;
  on_edit?: () => void;
  on_delete?: () => void;
}

export function ProductRow({ product, is_busy = false, on_edit, on_delete }: ProductRowProps) {
  const sub = [product.form, format_grams(product.pack_size_g) === '—' ? '' : format_grams(product.pack_size_g), product.price_php === null ? '' : format_money(product.price_php)]
    .filter(Boolean)
    .join(' · ');
  return (
    <li className="product_row">
      <Avatar name={product.name} url={product.image_url} size="md" />
      <div className="product_main">
        <Link to={`/products/${product.id}`} className="product_title" title={product.name}>
          {product.name}
        </Link>
        <p className="product_sub" title={sub}>
          {sub || 'Details Not Set'}
        </p>
      </div>
      <div className="product_side">
        <span className="product_stock" title={product.next_expiry ? `Next expiry ${format_day(product.next_expiry)}` : undefined}>
          {plural(product.stock, 'pack')}
        </span>
        {on_edit && (
          <button type="button" className="icon_button" onClick={on_edit} disabled={is_busy} aria-label={`Edit ${product.name}`}>
            <EditIcon />
          </button>
        )}
        {on_delete && (
          <button type="button" className="icon_button" onClick={on_delete} disabled={is_busy} aria-label={`Delete ${product.name}`}>
            <TrashIcon />
          </button>
        )}
      </div>
    </li>
  );
}
