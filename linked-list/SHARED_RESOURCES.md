# Shared resources

Things other agents should reuse instead of recreating.

## Backend (`backend/src`)

- `linked_list.ts`: the only place that changes `decks.head_id` and `slides.next_id`. Exports get_deck, traverse, insert_slide, remove_slide, move_slide, reverse_deck, update_slide, verify_deck. Every mutation runs in a transaction and returns a pointer `trace`
- `database.ts`: the only place that opens sqlite. Exports db, transaction(), migrations by `PRAGMA user_version`. Add schema changes as a new migration, never edit an old one
- `queries.ts`: every sql statement. Routes never write sql
- `validate.ts`: req_text, opt_text, opt_int, req_int, parse_id, check_deck_input, check_slide_input, check_placement
- `http_utils.ts`, `router.ts`, `cors.ts`, `rate_limit.ts`, `passwords.ts`, `auth.ts`, `users.ts`, `static_files.ts`: http helpers, route table (`{ public: true }` skips login), origin rules, limiters, scrypt, session cookie, static serving
- `server.ts`: `create_server()` used by `index.ts` and the api tests
- `seed.ts`, `seed_data.ts`: `seed`, `seed:info`, `seed:reset`

## Frontend (`frontend/src`)

- `lib/api.ts`: the only place that calls fetch
- `lib/format.ts`: show, format_money, format_temperature, plural, format_shelf_life, format_day, address, initial_of
- `lib/slide_form.ts`: slide form options, validation and payload builders
- `lib/router.tsx`: history api router with Link and use_router
- `context/ui_context.tsx`: use_ui() gives notify (toasts) and confirm. Never use window.alert or window.confirm
- `context/theme_context.tsx`, `auth_context.tsx`, `workspace_context.tsx`: theme, session, presentations
- `components/node_chain.tsx`: chain of nodes with next arrows and the NULL end
- `components/slide_stage.tsx`: 16:9 slide renderer, scales with container units
- `components/pointer_log.tsx`, `modal.tsx`, `fields.tsx`, `button.tsx`, `icons.tsx`, `state_panel.tsx`
