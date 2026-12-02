import type { CounterStatus, TicketStatus, UserRole } from "../constants/domain.js";

export interface UserRow {
  id: number;
  name: string;
  email: string;
  password_hash: string;
  role: UserRole;
  active: number;
  created_at: string;
  updated_at: string;
}

export interface SessionUser {
  id: number;
  name: string;
  email: string;
  role: UserRole;
}

export interface ServiceRow {
  id: number;
  code: string;
  name: string;
  description: string | null;
  avg_minutes: number;
  active: number;
  created_at: string;
}

export interface CounterRow {
  id: number;
  number: number;
  name: string;
  status: CounterStatus;
  teller_user_id: number | null;
  created_at: string;
}

export interface TicketRow {
  id: number;
  business_date: string;
  service_id: number;
  seq: number;
  number: string;
  token: string;
  customer_name: string;
  status: TicketStatus;
  counter_id: number | null;
  source: "kiosk" | "staff";
  issued_by_user_id: number | null;
  served_by_user_id: number | null;
  recall_count: number;
  issued_at: string;
  called_at: string | null;
  completed_at: string | null;
}
