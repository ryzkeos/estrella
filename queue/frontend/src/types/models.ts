export type UserRole = "admin" | "teller";
export type CounterStatus = "open" | "break" | "closed";
export type TicketStatus = "waiting" | "serving" | "done" | "skipped" | "cancelled";

export interface SessionUser {
  id: number;
  name: string;
  email: string;
  role: UserRole;
}

export interface ServiceInfo {
  id: number;
  code: string;
  name: string;
}

export interface PublicService extends ServiceInfo {
  description: string | null;
  available: boolean;
  counters_open: number;
  waiting: number;
  wait_minutes: number | null;
}

export interface ServiceRecord extends ServiceInfo {
  description: string | null;
  avg_minutes: number;
  active: boolean;
}

export interface Ticket {
  id: number;
  number: string;
  token: string;
  customer_name: string;
  status: TicketStatus;
  source: "kiosk" | "staff";
  business_date: string;
  issued_at: string;
  called_at: string | null;
  completed_at: string | null;
  recall_count: number;
  service: ServiceInfo;
  counter: { id: number; number: number; name: string; status: CounterStatus } | null;
  ahead: number;
  is_next: boolean;
  wait_minutes: number | null;
}

export interface CounterState {
  id: number;
  number: number;
  name: string;
  status: CounterStatus;
  teller: { id: number; name: string } | null;
  services: ServiceInfo[];
  now_serving: Ticket | null;
  waiting_count: number;
  next: string | null;
  line: Ticket[];
  done_count: number;
  skipped_count: number;
  avg_service_minutes: number | null;
}

export interface DisplayCounter {
  id: number;
  number: number;
  name: string;
  status: CounterStatus;
  services: ServiceInfo[];
  now_serving: { number: string; recall_count: number; called_at: string | null } | null;
  next: string | null;
  waiting_count: number;
  done_count: number;
  line: { number: string }[];
}

export interface DisplayData {
  date: string;
  counters: DisplayCounter[];
  recent: { number: string; called_at: string; recall_count: number; counter_number: number; counter_name: string; service_name: string }[];
  totals: { issued: number; waiting: number; serving: number; done: number; skipped: number; cancelled: number };
}

export interface ManagedUser {
  id: number;
  name: string;
  email: string;
  role: UserRole;
  active: number;
  created_at: string;
  counter_name: string | null;
}

export interface ReportSummary {
  date: string;
  totals: { issued: number; waiting: number; serving: number; done: number; skipped: number; cancelled: number; avg_wait: number | null; avg_service: number | null };
  by_service: { code: string; name: string; issued: number; done: number }[];
  by_counter: { number: number; name: string; handled: number; done: number; avg_service: number | null }[];
  by_hour: { hour: number; count: number }[];
  daily: { date: string; issued: number; done: number }[];
}
