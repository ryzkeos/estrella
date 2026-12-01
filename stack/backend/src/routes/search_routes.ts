import { HttpError, send_json } from '../http_utils.js';
import { get_category, search_all, type SearchOptions } from '../queries.js';
import type { Router } from '../router.js';

const max_query_length = 100;
const max_results_per_type = 20;
const search_types = ['categories', 'brands', 'products'] as const;

export function register_search_routes(router: Router): void {
  router.add('GET', '/api/search', async ({ req, res }) => {
    const params = new URL(req.url ?? '/', 'http://localhost').searchParams;
    const query = (params.get('q') ?? '').trim().toLowerCase();
    if (query.length < 2) throw new HttpError(400, 'search text must be at least 2 characters');
    if (query.length > max_query_length) throw new HttpError(400, `search text must be at most ${max_query_length} characters`);

    const raw_type = params.get('type');
    if (raw_type && !(search_types as readonly string[]).includes(raw_type)) throw new HttpError(400, 'type must be categories, brands or products');
    const type = (raw_type ?? 'all') as SearchOptions['type'];
    const category_id = params.get('category_id');
    if (category_id && !get_category(category_id)) throw new HttpError(404, 'category not found');

    send_json(res, 200, { query, ...search_all({ query, type, category_id, limit: max_results_per_type }) });
  });
}
