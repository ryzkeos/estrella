export const USER_ROLES = ["admin", "teller"] as const;
export type UserRole = (typeof USER_ROLES)[number];

export const COUNTER_STATUSES = ["open", "break", "closed"] as const;
export type CounterStatus = (typeof COUNTER_STATUSES)[number];

export const TICKET_STATUSES = ["waiting", "serving", "done", "skipped", "cancelled"] as const;
export type TicketStatus = (typeof TICKET_STATUSES)[number];

export const MAX_LOGIN_ATTEMPTS = 8;
export const LOGIN_WINDOW_MS = 15 * 60 * 1000;
export const MAINTENANCE_INTERVAL_MS = 60 * 1000;
export const DEFAULT_SERVICE_MINUTES = 5;
export const TICKET_TOKEN_ALPHABET = "abcdefghjkmnpqrstuvwxyz23456789";
