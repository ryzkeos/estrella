# Shared resources

Things other agents should reuse instead of recreating.

## Backend (`backend/src`)

- `types.ts`: Category, Brand, Product, Batch, BatchState, User, PublicUser
- `dates.ts`: today_iso, days_between, add_days, batch_state, expiring_days (30). Expiry state is always computed here, never stored
- `http_utils.ts`: HttpError, read_json_body, send_json, send_empty, cookies, security headers
- `validate.ts`: req_text, opt_text, opt_int, req_int, opt_image (uploaded images only, no remote urls), opt_date, req_date
- `lookup.ts`: get_category_or_404, get_brand_or_404, get_product_or_404, get_batch_or_404
- `config.ts`: loads SESSION_SECRET from the env or creates `data/session_secret` on first run
- `database.ts`: the only place that opens sqlite. Exports db, transaction(), migrations by `PRAGMA user_version` and the `ulower` function. Add schema changes as a new entry in `migrations`, never edit an old one
- `queries.ts`: every sql statement lives here, including `expiry_watch` and `search_all`. Routes never write sql
- `auth.ts`, `passwords.ts`, `users.ts`, `rate_limit.ts`: sessions, scrypt hashing, user helpers, limiters
- `cors.ts`: origin rules (`CORS_ORIGINS`, `CORS_ALLOW_LAN`)
- `router.ts`: route table; `{ admin: true }` marks write routes
- `uploads.ts`: detect_image (magic byte check), save_upload, serve_upload. Svg is never allowed
- `routes/public_routes.ts`: read only categories, brands, products and the expiry watch
- `routes/admin_routes.ts`: admin write routes for categories, brands, products, batches
- `routes/search_routes.ts`: GET /api/search with q, type, category_id
- `routes/user_routes.ts`: admin user management

## Frontend (`frontend/src`)

- `lib/api.ts`: the only place that calls fetch
- `lib/forms.ts`: field definitions, initial values and payload builders per entity
- `lib/format.ts`: show, plural, format_day, format_money, format_grams, format_days_left, format_shelf_life
- `lib/text_case.ts`: format_text casing rule
- `context/ui_context.tsx`: use_ui() gives notify (toasts) and confirm. Never use window.alert or window.confirm
- `context/auth_context.tsx`: use_auth() gives user, is_admin, login, register, logout
- `context/stack_context.tsx`, `components/stack_trail.tsx`, `components/browse_layout.tsx`: stack navigation (depth: categories 1, category 2, brand 3, product 4)
- `components/form_modal.tsx`, `image_field.tsx`, `modal.tsx`: dialogs and forms
- `components/entity_card.tsx`, `product_row.tsx`, `batch_row.tsx`, `watch_table.tsx`, `state_badge.tsx`: list items
- `components/marquee.tsx`, `avatar.tsx`, `skeleton.tsx`, `empty_state.tsx`, `async_view.tsx`
- `hooks/use_async.ts`, `use_delete.ts`, `use_document_title.ts`
