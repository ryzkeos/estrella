# Shared Resources

Reuse these before building new ones.

## Frontend (`frontend/src`)

- Layout: `components/common/row.tsx` (same type rows that span the parent, `cols` for balanced rows), `card_grid.tsx` (equal width and height cards), `card.tsx`, `page_head.tsx`, `section_head.tsx`
- Controls: `button`, `icon_button`, `text_field`, `select_field`, `toggle_field`, `search_field`, `tabs`, `modal`, `confirm_dialog`, `toast`, `banner`, `badge`
- Data display: `table_wrapper.tsx` (`Cols`, `Th`, `Td`), `stat_card`, `fact_tile`, `avatar`, `person_cell`, `pagination`
- States: `skeleton`, `empty_state`, `error_state`
- Icons: `components/common/icon.tsx` (one inline svg set, `category_icon`)
- Tree: `components/tree` (`tree_diagram`, `tree_outline`, `category_cards`, `level_steps`, `trail`), `shared/utils/tree_index.ts`
- Summary: `components/summary` (`product_panel`, `summary_panel`, `summary_view`)
- State: `state/auth_context`, `tree_context`, `selection_context`, `theme_context`
- Hooks: `use_async_data`, `use_debounced_value`, `use_media_query`, `use_page_title`
- Text and numbers: `shared/utils/format_text.ts` (Title Case rules), `formatters.ts` (money, weight, temperature, dates)
- Design tokens: `styles/tokens.css`, base rules: `styles/base.css`

## Backend (`backend/src`)

- `utils/validate.ts` (zod helpers), `errors.ts`, `helpers.ts`, `password.ts`, `image.ts`, `activity.ts`
- `services/summary_service.ts` (single source for summary totals), `tree_service.ts`
- `db/seed_core.ts` (wipe and insert helpers used by the seed commands)
