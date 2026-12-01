import type { ReactNode } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { AsyncView } from '../components/async_view';
import { EmptyState } from '../components/empty_state';
import { PageHead } from '../components/page_head';
import { CardGridSkeleton } from '../components/skeleton';
import { use_async } from '../hooks/use_async';
import { use_document_title } from '../hooks/use_document_title';
import { api } from '../lib/api';
import type { SearchResults, SearchType } from '../lib/types';

const TYPE_OPTIONS: { value: SearchType | ''; label: string }[] = [
  { value: '', label: 'All' },
  { value: 'categories', label: 'Categories' },
  { value: 'brands', label: 'Brands' },
  { value: 'products', label: 'Products' },
];

function is_search_type(value: string): value is SearchType {
  return TYPE_OPTIONS.some((option) => option.value === value && value !== '');
}

function ResultGroup({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="section">
      <h2 className="section_title">{title}</h2>
      <ul className="result_list">{children}</ul>
    </section>
  );
}

function Results({ results }: { results: SearchResults }) {
  const total = results.categories.length + results.brands.length + results.products.length;
  if (total === 0) {
    return <EmptyState title="No Results" message="Try a different word or remove the filter." />;
  }
  return (
    <>
      {results.categories.length > 0 && (
        <ResultGroup title="Categories">
          {results.categories.map((category) => (
            <li key={category.id}>
              <Link to={`/categories/${category.id}`}>{category.name}</Link>
            </li>
          ))}
        </ResultGroup>
      )}
      {results.brands.length > 0 && (
        <ResultGroup title="Brands">
          {results.brands.map((brand) => (
            <li key={brand.id}>
              <Link to={`/brands/${brand.id}`}>{brand.name}</Link>
              <span className="result_meta">{brand.category_name}</span>
            </li>
          ))}
        </ResultGroup>
      )}
      {results.products.length > 0 && (
        <ResultGroup title="Products">
          {results.products.map((product) => (
            <li key={product.id}>
              <Link to={`/products/${product.id}`}>{product.name}</Link>
              <span className="result_meta">{`${product.brand_name} · ${product.category_name}`}</span>
            </li>
          ))}
        </ResultGroup>
      )}
    </>
  );
}

export function SearchPage() {
  const [params, set_params] = useSearchParams();
  const query = (params.get('q') ?? '').trim();
  const type_param = params.get('type') ?? '';
  const type: SearchType | '' = is_search_type(type_param) ? type_param : '';
  const is_valid = query.length >= 2;
  const state = use_async(() => (is_valid ? api.search(query, type) : Promise.resolve(null)), [query, type]);
  use_document_title(is_valid ? `Search: ${query}` : 'Search');

  const choose_type = (value: SearchType | '') => {
    const next = new URLSearchParams(params);
    if (value) next.set('type', value);
    else next.delete('type');
    set_params(next);
  };

  return (
    <>
      <PageHead title="Search" subtitle={is_valid ? `Results for "${query}"` : 'Type at least 2 characters in the search box.'} />
      <div className="filter_row" role="group" aria-label="Filter by type">
        {TYPE_OPTIONS.map((option) => (
          <button
            key={option.value || 'all'}
            type="button"
            className={`button chip${type === option.value ? ' chip_active' : ''}`}
            aria-pressed={type === option.value}
            onClick={() => choose_type(option.value)}
          >
            {option.label}
          </button>
        ))}
      </div>
      {is_valid && (
        <AsyncView state={state} skeleton={<CardGridSkeleton count={3} />}>
          {(results) => (results ? <Results results={results} /> : null)}
        </AsyncView>
      )}
    </>
  );
}
