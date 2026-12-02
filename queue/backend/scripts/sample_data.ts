import { randomBytes } from "node:crypto";
import { hash_password } from "../src/core/security/password.js";
import { db } from "../src/infrastructure/database/database_client.js";
import { TICKET_TOKEN_ALPHABET } from "../src/shared/constants/domain.js";
import { date_key, pad_number } from "../src/shared/utils/time_utils.js";

export const SAMPLE_DOMAIN = "sample.local";
export const SAMPLE_PASSWORD = "Sample1234";

const FIRST = ["Alex", "Bianca", "Carlo", "Dana", "Elena", "Felix", "Grace", "Hugo", "Isla", "Jon", "Kira", "Liam", "Mina", "Noel", "Olive", "Paolo", "Queenie", "Rafael", "Sofia", "Tomas", "Uma", "Victor", "Wendy", "Yuri"];
const LAST = ["Reyes", "Santos", "Cruz", "Garcia", "Mendoza", "Torres", "Flores", "Ramos", "Aquino", "Castro", "Bautista", "Villanueva", "Navarro", "Salazar", "Domingo", "Pascual", "Lim", "Tan", "Rivera", "Soriano", "Padilla", "Gonzales", "Fernandez", "Dizon"];

const COUNTERS = [
  { number: 1, name: "Counter 1", codes: ["D", "W", "P"], teller: 0, status: "open" },
  { number: 2, name: "Counter 2", codes: ["D", "W", "I"], teller: 1, status: "open" },
  { number: 3, name: "Counter 3", codes: ["A", "L"], teller: 2, status: "open" },
  { number: 4, name: "Counter 4", codes: ["I", "P", "D"], teller: 3, status: "break" },
];
const TELLERS = ["Marco Dizon", "Lena Evangelista", "Paulo Ocampo", "Rica Valdez"];
const MIX: [string, number][] = [["D", 28], ["W", 24], ["P", 16], ["A", 8], ["L", 6], ["I", 18]];

function seeded(seed: number) {
  let state = seed;
  return () => {
    state = (state * 1664525 + 1013904223) % 4294967296;
    return state / 4294967296;
  };
}

const make_token = () => Array.from(randomBytes(8), (byte) => TICKET_TOKEN_ALPHABET[byte % TICKET_TOKEN_ALPHABET.length]).join("");

export function wipe_operational(): void {
  const like = `%@${SAMPLE_DOMAIN}`;
  db.transaction(() => {
    db.exec("DELETE FROM activity_log");
    db.exec("DELETE FROM tickets");
    db.exec("DELETE FROM counter_services");
    db.exec("DELETE FROM counters");
    db.prepare("DELETE FROM sessions WHERE user_id IN (SELECT id FROM users WHERE email LIKE ?)").run(like);
    db.prepare("DELETE FROM users WHERE email LIKE ?").run(like);
  })();
}

interface Plan {
  service_code: string;
  issued: Date;
}

export function load_samples(): { tellers: string[] } {
  const rand = seeded(2026);
  const hash = hash_password(SAMPLE_PASSWORD);
  const now = new Date();
  const tellers: string[] = [];

  const pick_service = (): string => {
    const total = MIX.reduce((sum, item) => sum + item[1], 0);
    let roll = rand() * total;
    for (const [code, weight] of MIX) {
      roll -= weight;
      if (roll <= 0) return code;
    }
    return "D";
  };

  db.transaction(() => {
    const services = new Map((db.prepare("SELECT id, code, avg_minutes FROM services").all() as { id: number; code: string; avg_minutes: number }[]).map((row) => [row.code, row]));
    const teller_ids = TELLERS.map((name, index) => {
      const email = `teller${index + 1}@${SAMPLE_DOMAIN}`;
      tellers.push(email);
      const stamp = new Date(now.getTime() - 14 * 86_400_000).toISOString();
      return Number(db.prepare("INSERT INTO users (name, email, password_hash, role, active, created_at, updated_at) VALUES (?, ?, ?, 'teller', 1, ?, ?)").run(name, email, hash, stamp, stamp).lastInsertRowid);
    });
    const counter_ids = COUNTERS.map((counter) => {
      const id = Number(db.prepare("INSERT INTO counters (number, name, status, teller_user_id, created_at) VALUES (?, ?, ?, ?, ?)").run(counter.number, counter.name, counter.status, teller_ids[counter.teller], now.toISOString()).lastInsertRowid);
      for (const code of counter.codes) db.prepare("INSERT INTO counter_services (counter_id, service_id) VALUES (?, ?)").run(id, services.get(code)?.id);
      return id;
    });

    const insert_ticket = db.prepare(
      `INSERT INTO tickets (business_date, service_id, seq, number, token, customer_name, status, counter_id, source, issued_by_user_id, served_by_user_id, recall_count, issued_at, called_at, completed_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 0, ?, ?, ?)`,
    );

    const simulate = (day: Date, plans: Plan[], is_today: boolean) => {
      plans.sort((a, b) => a.issued.getTime() - b.issued.getTime());
      const business_date = date_key(day);
      const seq_by_service = new Map<string, number>();
      const free_at = new Map<number, number>(counter_ids.map((id) => [id, 0]));
      const assigned = new Map<number, number>(counter_ids.map((id) => [id, 0]));
      for (const plan of plans) {
        const service = services.get(plan.service_code);
        if (!service) continue;
        const seq = (seq_by_service.get(plan.service_code) ?? 0) + 1;
        seq_by_service.set(plan.service_code, seq);
        const candidates = COUNTERS.map((counter, index) => ({ counter, index })).filter(({ counter }) => {
          if (!counter.codes.includes(plan.service_code)) return false;
          if (counter.status === "break" && is_today && plan.issued.getTime() > now.getTime() - 70 * 60_000) return false;
          return true;
        });
        const choice = candidates.sort((a, b) => Math.max(free_at.get(counter_ids[a.index] as number) ?? 0, plan.issued.getTime()) - Math.max(free_at.get(counter_ids[b.index] as number) ?? 0, plan.issued.getTime()) || (assigned.get(counter_ids[a.index] as number) ?? 0) - (assigned.get(counter_ids[b.index] as number) ?? 0))[0];
        if (!choice) continue;
        const counter_id = counter_ids[choice.index] as number;
        const teller_id = teller_ids[choice.counter.teller] as number;
        const called = Math.max(free_at.get(counter_id) ?? 0, plan.issued.getTime() + 20_000);
        const duration = (service.avg_minutes * (0.5 + rand() * 1.1)) * 60_000;
        const skipped = rand() < 0.04;
        const completed = called + (skipped ? 60_000 : duration);
        free_at.set(counter_id, completed);
        assigned.set(counter_id, (assigned.get(counter_id) ?? 0) + 1);
        let status = "done";
        let called_at: string | null = new Date(called).toISOString();
        let completed_at: string | null = new Date(completed).toISOString();
        if (is_today) {
          if (called > now.getTime()) {
            status = rand() < 0.04 ? "cancelled" : "waiting";
            called_at = null;
            completed_at = status === "cancelled" ? new Date(now.getTime() - 60_000).toISOString() : null;
          } else if (completed > now.getTime()) {
            status = "serving";
            completed_at = null;
          } else if (skipped) status = "skipped";
        } else if (skipped) status = "skipped";
        else if (rand() < 0.03) {
          status = "cancelled";
          called_at = null;
        }
        const waiting_or_serving = status === "waiting" || status === "serving";
        insert_ticket.run(
          business_date, service.id, seq, `${plan.service_code}-${pad_number(seq, 3)}`, make_token(),
          `${FIRST[Math.floor(rand() * FIRST.length)]} ${LAST[Math.floor(rand() * LAST.length)]}`, status,
          counter_id, rand() < 0.2 ? "staff" : "kiosk", null, status === "waiting" || status === "cancelled" ? null : teller_id,
          plan.issued.toISOString(), called_at, waiting_or_serving && status === "waiting" ? null : completed_at,
        );
      }
    };

    const today_plans: Plan[] = [];
    for (let minute = 300; minute > 2; minute -= 1) {
      const rate = minute < 30 ? 1.25 : minute > 240 ? 0.22 : 0.35;
      for (let count = Math.floor(rate + rand()); count > 0; count -= 1) today_plans.push({ service_code: pick_service(), issued: new Date(now.getTime() - minute * 60_000 + Math.floor(rand() * 50_000)) });
    }
    simulate(now, today_plans, true);

    for (let back = 1; back <= 6; back += 1) {
      const day = new Date(now.getFullYear(), now.getMonth(), now.getDate() - back);
      const plans: Plan[] = [];
      for (let minute = 8 * 60; minute < 16 * 60; minute += 1) {
        const peak = minute > 11 * 60 && minute < 14 * 60 ? 0.42 : 0.26;
        if (rand() < peak) plans.push({ service_code: pick_service(), issued: new Date(day.getFullYear(), day.getMonth(), day.getDate(), 0, minute) });
      }
      simulate(day, plans, false);
    }
  })();
  return { tellers };
}
