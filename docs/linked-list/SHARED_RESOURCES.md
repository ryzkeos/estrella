# Shared resources

Things other agents should reuse instead of recreating.

## Backend (`backend/src`)

- `linked_list.ts`: the only place that changes `decks.head_id` and `slides.next_id`. Exports get_deck, traverse, insert_slide, remove_slide, move_slide, reverse_deck, update_slide, verify_deck. Every mutation runs in a transaction and returns a pointer `trace`
- `database.ts`: the only place that opens sqlite. Exports db, transaction(), migrations by `PRAGMA user_version`. Add schema changes as a new migration, never edit an old one
- `queries.ts`: every sql statement. Routes never write sql
- `validate.ts`: req_text, opt_text, opt_int, req_int, parse_id, check_deck_input, check_slide_input, check_placement
- `router.ts`: route table with `access: 'public' | 'user' | 'admin'`. Reads default to `user`, every other method defaults to `admin`, so a new write route is admin only until you say otherwise. `server.ts` enforces it (401 without a session, 403 without the admin role)
- `cors.ts`: origin rules and `is_trusted_origin()`, checked on admin routes
- `users.ts`: `ensure_admin()` creates the admin and keeps its role. `types.ts` has `roles` and `Role`. Roles live in `users.role` and are read from the database on every request, never from the cookie
- `http_utils.ts`, `rate_limit.ts`, `passwords.ts`, `auth.ts`, `static_files.ts`: http helpers, limiters, scrypt, session cookie, static serving
- `server.ts`: `create_server()` used by `index.ts` and the api tests
- `seed.ts`, `seed_data.ts`: `seed`, `seed:info`, `seed:reset`

## Frontend (`frontend/src`)

- `lib/api.ts`: the only place that calls fetch
- `lib/format.ts`: show, format_money, format_temperature, plural, format_shelf_life, format_day, address (shows None for an empty pointer), capitalize, role_label, initial_of
- `lib/slide_form.ts`: slide form options, validation and payload builders
- `lib/router.tsx`: history api router with Link and use_router
- `context/ui_context.tsx`: use_ui() gives notify (toasts) and confirm. Never use window.alert or window.confirm
- `context/auth_context.tsx`: use_auth() gives user and `is_admin`. Hide write controls with it, the server is what actually blocks them
- `context/theme_context.tsx`, `workspace_context.tsx`: theme, presentations
- `components/node_chain.tsx`: one scrollable row of nodes with next arrows
- `components/slide_stage.tsx`: 16:9 slide renderer, scales with container units
- `components/button.tsx`: `Button` wraps its text in `.button_label`, which the container queries in `views.css` and `layout.css` hide (visually only) when a row gets narrow. Use `Button` for anything inside `.action_bar`, `.present_tools` or `.modal_foot`
- `components/pointer_log.tsx`, `modal.tsx`, `fields.tsx`, `icons.tsx`, `state_panel.tsx`

## Layout rules

- Rows of buttons or cards never wrap: they scroll sideways (`overflow-x: auto`) or drop to icon only through a container query
- `.shell` and `.panel` use `minmax(0, 1fr)` columns so a wide child cannot stretch the page
