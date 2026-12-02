# Shared resources

Things other agents should reuse instead of recreating.

## Backend (`backend/src`)

- `core/data_structures/queue.ts`: linked Queue with enqueue, dequeue, peek, peek_last, size, is_empty, index_of, remove, to_array and clear
- `modules/tickets/queue_registry.ts`: one Queue per counter, rebuilt from the database when it changes or the day rolls over
- `modules/tickets/ticket_service.ts`: issue_ticket, least_busy, eligible_counters, serve_next, recall, complete_serving, skip_serving, cancel_waiting, set_counter_status, ticket_view
- `modules/counters/counter_service.ts`: counter_state, list_counters, create_counter, update_counter, delete_counter
- `shared/constants/domain.ts`: roles, counter and ticket statuses, timing constants
- `shared/types/rows.ts`: database row types
- `shared/utils/validation.ts`: zod helpers and shared field rules
- `shared/utils/lookups.ts`: get_service, get_counter, get_ticket or throw not found
- `shared/utils/time_utils.ts`: now_iso, date_key, today_key, pad_number
- `shared/utils/activity_log.ts`: audit log writer
- `core/middleware/authentication.ts`: sessions and the require_user role check
- `core/errors/application_error.ts`: the error shape used by every route

## Frontend (`frontend/src`)

- `components/common/`: row (justify-content layout), button, icon, fields, custom date and time pickers, popover, modal, confirm dialog, toast, banner, table wrapper, skeleton, empty and error states, status tag, page and section heads, logo
- `components/feature/queue_line.tsx`: a line drawn from front to rear with the Next tag
- `components/feature/bar_chart.tsx` and `position_track.tsx`: the charts and the people ahead track
- `components/navigation/` and `layouts/`: header, user menu, section nav, route guard, app, public and auth layouts
- `shared/utils/format_text.ts` and `formatters.ts`: title and sentence case helper, dates, times, numbers
- `shared/hooks/use_async_data.ts`: loading, error, success and polling
- `services/api_service.ts`: one api client and one error type
- `styles/tokens.css`: design tokens for the light and dark themes
