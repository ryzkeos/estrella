export type UserRole = "admin" | "staff" | "buyer";
export type SlotStatus = "available" | "held" | "taken" | "blocked";
export type PaymentMethod = "card" | "ewallet" | "bank";
export type ConcertStatus = "draft" | "published" | "cancelled";
export type OrderStatus = "pending" | "paid" | "cancelled" | "expired" | "refunded";
export type TicketStatus = "valid" | "used" | "cancelled";

export interface Profile {
  id: number; full_name: string; username: string; email: string; phone: string | null; role: UserRole;
  last_login_at: string | null; created_at: string; avatar_version: string | null;
}
export interface UserRecord extends Profile { is_active: number }

export interface Concert {
  id: number; title: string; artist: string; genre: string; venue: string; city: string; description: string | null;
  starts_at: string; status: ConcertStatus; max_per_order: number; poster_version: string | null;
  min_price_cents: number; max_price_cents: number; capacity: number; available: number; taken: number; held: number; blocked: number;
}
export interface SectionSummary {
  id: number; name: string; rows: number; cols: number; price_cents: number; sort_order: number; capacity: number;
  available: number; taken: number; held: number; blocked: number; first_free_index: number | null;
}
export interface ConcertDetail extends Concert { sections: SectionSummary[] }

export interface BoardSlot { id: number; index: number; row: number; col: number; label: string; status: SlotStatus; mine: boolean; reason: string | null }
export interface BoardSection { id: number; name: string; rows: number; cols: number; price_cents: number; slots: BoardSlot[] }
export interface Board { sections: BoardSection[] }

export interface OrderItem {
  slot_id: number; slot_index: number; label: string; section_name: string; price_cents: number;
  ticket_id?: number; ticket_code?: string; ticket_status?: TicketStatus; checked_in_at?: string | null;
}
export interface Order {
  id: number; order_no: string; status: OrderStatus; total_cents: number; payment_method: PaymentMethod | null;
  expires_at: string | null; paid_at: string | null; refunded_at: string | null; created_at: string; user_id: number;
  concert_id: number; concert_title: string; artist: string; venue: string; city: string; starts_at: string;
  concert_status: ConcertStatus; poster_version: string | null; buyer_name: string; buyer_email: string;
  ticket_count: number; slot_count: number; items: OrderItem[];
}
export interface Ticket {
  id: number; ticket_code: string; slot_index: number; label: string; section_name: string; price_cents: number;
  status: TicketStatus; checked_in_at: string | null; created_at: string; concert_id: number; concert_title: string;
  artist: string; venue: string; city: string; starts_at: string; concert_status: ConcertStatus; poster_version: string | null;
  order_id: number; order_no: string; order_status: OrderStatus; buyer_name: string;
}

export interface SalesReport {
  revenue_cents: number; orders: number; tickets: number; refunded_orders: number; refunded_cents: number;
  by_concert: { concert_id: number; concert_title: string; revenue_cents: number; orders: number; tickets: number; capacity: number }[];
  by_section: { section_id: number; concert_title: string; section_name: string; capacity: number; tickets: number; revenue_cents: number }[];
  by_method: { method: PaymentMethod; orders: number; revenue_cents: number }[];
}
export interface AuditEntry {
  id: number; action: string; entity: string; entity_id: number | null; details: string | null;
  ip_address: string | null; created_at: string; user_name: string | null; user_role: UserRole | null;
}
export interface Paged<T> { data: T[]; meta: { page: number; page_size: number; total: number; genres?: string[] } }
