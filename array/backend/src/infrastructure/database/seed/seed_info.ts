import bcrypt from "bcryptjs";
import { query_all, query_one, run, with_transaction } from "../database_connection";
import { add_section, create_concert } from "../../../modules/concerts/concerts_service";
import { insert_paid_order } from "../../../modules/orders/orders_service";
import type { PaymentMethod } from "../../../shared/constants/user_roles";
import { seed_admin } from "./seed_admin";

export const MOCK_USERS = [
  { full_name: "Maria Santos", username: "msantos", email: "staff@local.com", phone: "0917 555 0102", role: "staff", password: "staff777" },
  { full_name: "Pedro Reyes", username: "preyes", email: "buyer@local.com", phone: "0917 555 0103", role: "buyer", password: "buyer777" },
  { full_name: "Ana Cruz", username: "acruz", email: "ana@local.com", phone: "0917 555 0104", role: "buyer", password: "buyer777" },
  { full_name: "Luis Garcia", username: "lgarcia", email: "luis@local.com", phone: "0917 555 0105", role: "buyer", password: "buyer777" },
] as const;

const DAY_MS = 86400000;

const CONCERTS = [
  { title: "Midnight Echoes Live", artist: "Luna Reyes", genre: "Pop", venue: "Harbor Hall", city: "Manila", days: 21, status: "published", description: "An evening of new songs and old favorites from Luna Reyes, with a full band and a light show built around the stage.", sections: [["Floor A", 5, 8, 350000], ["Floor B", 5, 8, 280000], ["Balcony", 6, 10, 150000]] },
  { title: "Rivermaker Fest", artist: "The Rivermakers", genre: "Rock", venue: "Open Air Grounds", city: "Valenzuela", days: 35, status: "published", description: "One loud night outdoors with The Rivermakers and two guest bands. Bring a jacket, the river wind gets cold.", sections: [["VIP", 4, 6, 500000], ["General", 8, 10, 120000]] },
  { title: "Acoustic Evenings", artist: "Mika Dela Torre", genre: "Acoustic", venue: "Cafe Lumen Stage", city: "Quezon City", days: 8, status: "published", description: "A small room, a guitar and a set list picked by the audience. Seats are limited to keep it close.", sections: [["Front", 3, 6, 180000], ["Back", 4, 6, 100000]] },
  { title: "Synth City Night", artist: "Neon Harbor", genre: "Electronic", venue: "Skyline Dome", city: "Pasay", days: 60, status: "published", description: "Neon Harbor brings the new synth set under the dome, with visuals that follow every beat.", sections: [["Pit", 6, 10, 250000], ["Tier", 5, 12, 150000]] },
  { title: "Throwback Tribute", artist: "The Old Radios", genre: "Classic Rock", venue: "Grand Plaza Theater", city: "Makati", days: -12, status: "published", description: "A tribute night that already happened. It stays here so the reports have past sales to read.", sections: [["Orchestra", 4, 8, 200000], ["Mezzanine", 4, 8, 120000]] },
  { title: "Jazz Under Stars", artist: "Cleo Marquez", genre: "Jazz", venue: "Rooftop Garden", city: "Taguig", days: 90, status: "draft", description: "A draft concert that is not on sale yet. Admins can finish the sections and publish it.", sections: [["Table", 3, 5, 220000]] },
] as const;

const PURCHASES: [string, string, string, number[], PaymentMethod, number, boolean?][] = [
  ["buyer@local.com", "Midnight Echoes Live", "Floor A", [0, 1, 2], "card", 6],
  ["buyer@local.com", "Midnight Echoes Live", "Balcony", [10, 11], "ewallet", 3],
  ["ana@local.com", "Midnight Echoes Live", "Floor A", [12, 13], "bank", 5],
  ["ana@local.com", "Midnight Echoes Live", "Floor B", [20, 21, 22, 23], "card", 2],
  ["luis@local.com", "Rivermaker Fest", "VIP", [0, 1], "card", 4],
  ["luis@local.com", "Rivermaker Fest", "General", [30, 31, 32, 33], "ewallet", 1],
  ["buyer@local.com", "Acoustic Evenings", "Front", [4, 5], "card", 2],
  ["ana@local.com", "Synth City Night", "Pit", [20, 21, 22], "card", 1],
  ["luis@local.com", "Throwback Tribute", "Orchestra", [8, 9], "card", 20, true],
  ["ana@local.com", "Throwback Tribute", "Mezzanine", [1, 2, 3], "ewallet", 18, true],
  ["buyer@local.com", "Throwback Tribute", "Orchestra", [20, 21], "bank", 15, true],
];

const BLOCKED: [string, string, number, string][] = [
  ["Midnight Echoes Live", "Floor A", 39, "Sound booth"],
  ["Midnight Echoes Live", "Balcony", 0, "Camera position"],
  ["Rivermaker Fest", "VIP", 23, "Reserved for the band"],
];

function user_id(email: string): number {
  return query_one<{ id: number }>("SELECT id FROM users WHERE email = ?", email)!.id;
}

function slot_ids(concert_title: string, section_name: string, indexes: number[]): number[] {
  return query_all<{ id: number }>(
    `SELECT sl.id FROM slots sl JOIN sections se ON se.id = sl.section_id JOIN concerts c ON c.id = se.concert_id
     WHERE c.title = ? AND se.name = ? AND sl.slot_index IN (${indexes.map(() => "?").join(",")}) ORDER BY sl.slot_index`,
    concert_title, section_name, ...indexes,
  ).map((row) => row.id);
}

export function seed_info() {
  const admin = seed_admin();
  with_transaction(() => {
    for (const u of MOCK_USERS) {
      run("INSERT OR IGNORE INTO users (full_name, username, email, phone, role, password_hash) VALUES (?,?,?,?,?,?)", u.full_name, u.username, u.email, u.phone, u.role, bcrypt.hashSync(u.password, 12));
    }
    if (query_one("SELECT id FROM concerts LIMIT 1")) return;
    const admin_id = user_id(admin.email);
    const now = Date.now();
    for (const c of CONCERTS) {
      const starts = new Date(now + c.days * DAY_MS);
      starts.setUTCHours(12, 0, 0, 0);
      const id = create_concert({ title: c.title, artist: c.artist, genre: c.genre, venue: c.venue, city: c.city, description: c.description, starts_at: starts.toISOString(), status: c.status }, admin_id);
      for (const [name, rows, cols, price] of c.sections) add_section(id, { name, rows, cols, price_cents: price });
    }
    for (const [concert, section, index, reason] of BLOCKED) {
      run("UPDATE slots SET status = 'blocked', blocked_reason = ? WHERE id = ?", reason, slot_ids(concert, section, [index])[0]);
    }
    for (const [email, concert, section, indexes, method, days_ago, used] of PURCHASES) {
      const concert_id = query_one<{ id: number }>("SELECT id FROM concerts WHERE title = ?", concert)!.id;
      const paid_at = new Date(now - days_ago * DAY_MS).toISOString();
      const order_id = insert_paid_order(user_id(email), concert_id, slot_ids(concert, section, indexes), method, paid_at);
      if (used) run("UPDATE tickets SET status = 'used', checked_in_at = ?, checked_in_by = ? WHERE order_id = ?", paid_at, user_id("staff@local.com"), order_id);
    }
    const refund_concert = query_one<{ id: number }>("SELECT id FROM concerts WHERE title = 'Rivermaker Fest'")!.id;
    const refunded = insert_paid_order(user_id("ana@local.com"), refund_concert, slot_ids("Rivermaker Fest", "General", [50, 51]), "card", new Date(now - 3 * DAY_MS).toISOString());
    run("UPDATE tickets SET status = 'cancelled' WHERE order_id = ?", refunded);
    run("UPDATE slots SET status = 'available', order_id = NULL WHERE order_id = ?", refunded);
    run("UPDATE orders SET status = 'refunded', refunded_at = ? WHERE id = ?", new Date(now - 2 * DAY_MS).toISOString(), refunded);
  });
  const counts = {
    concerts: query_one<{ n: number }>("SELECT COUNT(*) n FROM concerts")!.n,
    sections: query_one<{ n: number }>("SELECT COUNT(*) n FROM sections")!.n,
    slots: query_one<{ n: number }>("SELECT COUNT(*) n FROM slots")!.n,
    orders: query_one<{ n: number }>("SELECT COUNT(*) n FROM orders")!.n,
    tickets: query_one<{ n: number }>("SELECT COUNT(*) n FROM tickets")!.n,
  };
  return { admin, users: MOCK_USERS, counts };
}
