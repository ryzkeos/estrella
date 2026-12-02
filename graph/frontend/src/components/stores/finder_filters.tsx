import { useState } from 'react';
import { Check, SlidersHorizontal, X } from 'lucide-react';
import { PRICE_LABELS, STORE_TYPE_LABELS, TAG_LABELS } from '../../lib/format';
import type { FinderParams } from '../../lib/finder_params';
import type { Category } from '../../lib/types';
import { CategoryIcon, StoreTypeIcon } from '../ui/icons';
import { Select } from '../ui/select';

interface FinderFiltersProps {
  params: FinderParams;
  categories: Category[];
  types: { type: string; count: number }[];
  tags: string[];
  has_origin: boolean;
  on_change: (patch: Partial<FinderParams>) => void;
}

const toggle_item = (items: string[], value: string) => (items.includes(value) ? items.filter(item => item !== value) : [...items, value]);

const QUICK_FLAGS: { key: 'open_now' | 'delivery' | 'pickup' | 'cold_chain' | 'in_stock'; label: string }[] = [
  { key: 'open_now', label: 'Open now' },
  { key: 'delivery', label: 'Delivery' },
  { key: 'pickup', label: 'Pickup' },
  { key: 'cold_chain', label: 'Cold chain' },
  { key: 'in_stock', label: 'In stock only' },
];

export function FinderFilters({ params, categories, types, tags, has_origin, on_change }: FinderFiltersProps) {
  const [expanded, set_expanded] = useState(false);

  const sort_options = [
    ...(has_origin ? [{ value: 'nearest', label: 'Nearest by road' }, { value: 'fastest', label: 'Fastest to reach' }] : []),
    { value: 'rating', label: 'Top rated' },
    { value: 'reviews', label: 'Most reviewed' },
    { value: 'price', label: 'Lowest price' },
    { value: 'open', label: 'Open first' },
    { value: 'name', label: 'Name A to Z' },
  ];
  const current_sort = sort_options.some(option => option.value === params.sort) ? params.sort : sort_options[0].value;

  return (
    <div className="finder-filters">
      <div className="chip-scroller" role="group" aria-label="Food categories">
        {categories.map(category => (
          <button key={category.id} type="button" className="chip" aria-pressed={params.category.includes(category.slug)} onClick={() => on_change({ category: toggle_item(params.category, category.slug) })}>
            <CategoryIcon name={category.icon} size={16} />
            {category.name}
          </button>
        ))}
      </div>

      <div className="filter-row">
        <div className="chip-scroller" role="group" aria-label="Quick filters">
          {QUICK_FLAGS.map(item => (
            <button key={item.key} type="button" className="chip" aria-pressed={params[item.key]} onClick={() => on_change({ [item.key]: !params[item.key] })}>
              {params[item.key] && <Check size={14} aria-hidden="true" />}
              {item.label}
            </button>
          ))}
        </div>
        <div className="filter-row-end">
          <Select compact label="Sort by" value={current_sort} options={sort_options} on_change={value => on_change({ sort: value })} wrapper_class="filter-select" />
          <button type="button" className="btn btn-outline btn-sm" aria-expanded={expanded} aria-controls="more_filters" onClick={() => set_expanded(value => !value)}>
            {expanded ? <X size={16} aria-hidden="true" /> : <SlidersHorizontal size={16} aria-hidden="true" />}
            {expanded ? 'Fewer filters' : 'More filters'}
          </button>
        </div>
      </div>

      {expanded && (
        <div id="more_filters" className="filter-panel card">
          <fieldset className="filter-group">
            <legend>Store type</legend>
            <div className="chip-wrap">
              {types.map(item => (
                <button key={item.type} type="button" className="chip" aria-pressed={params.type.includes(item.type)} onClick={() => on_change({ type: toggle_item(params.type, item.type) })}>
                  <StoreTypeIcon type={item.type} size={16} />
                  {STORE_TYPE_LABELS[item.type] ?? item.type}
                  <span className="chip-count">{item.count}</span>
                </button>
              ))}
            </div>
          </fieldset>
          <fieldset className="filter-group">
            <legend>Dietary needs</legend>
            <div className="chip-wrap">
              {tags.map(tag => (
                <button key={tag} type="button" className="chip" aria-pressed={params.tag.includes(tag)} onClick={() => on_change({ tag: toggle_item(params.tag, tag) })}>
                  {TAG_LABELS[tag] ?? tag}
                </button>
              ))}
            </div>
          </fieldset>
          <div className="filter-selects">
            <Select
              label="Minimum rating"
              value={String(params.min_rating)}
              options={[{ value: '0', label: 'Any rating' }, { value: '3', label: '3 stars and up' }, { value: '4', label: '4 stars and up' }, { value: '4.5', label: '4.5 stars and up' }]}
              on_change={value => on_change({ min_rating: Number(value) })}
            />
            <Select
              label="Price level"
              value={String(params.max_price_level)}
              options={[{ value: '3', label: 'Any price' }, { value: '1', label: PRICE_LABELS[1] + ' only' }, { value: '2', label: 'Fair or cheaper' }]}
              on_change={value => on_change({ max_price_level: Number(value) })}
            />
            <Select
              label="Distance limit"
              value={String(params.max_km)}
              disabled={!has_origin}
              options={[{ value: '0', label: has_origin ? 'No limit' : 'Set your location first' }, { value: '1', label: 'Within 1 km' }, { value: '3', label: 'Within 3 km' }, { value: '5', label: 'Within 5 km' }, { value: '10', label: 'Within 10 km' }]}
              on_change={value => on_change({ max_km: Number(value) })}
            />
          </div>
        </div>
      )}
    </div>
  );
}
