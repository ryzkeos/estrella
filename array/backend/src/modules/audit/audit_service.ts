import { query_all, query_one, run } from "../../infrastructure/database/database_connection";

export function write_audit(user_id: number | null, action: string, entity: string, entity_id: number | null, details: unknown, ip: string) {
  run(
    "INSERT INTO audit_logs (user_id, action, entity, entity_id, details, ip_address) VALUES (?,?,?,?,?,?)",
    user_id,
    action,
    entity,
    entity_id,
    details ? JSON.stringify(details) : null,
    ip,
  );
}

export function list_audit(limit: number, offset: number, action: string | null) {
  const where = action ? "WHERE a.action = ?" : "";
  const params = action ? [action] : [];
  const total = query_one<{ n: number }>(`SELECT COUNT(*) n FROM audit_logs a ${where}`, ...params)?.n ?? 0;
  const items = query_all(
    `SELECT a.id, a.action, a.entity, a.entity_id, a.details, a.ip_address, a.created_at, u.full_name AS user_name, u.role AS user_role
     FROM audit_logs a LEFT JOIN users u ON u.id = a.user_id ${where} ORDER BY a.id DESC LIMIT ? OFFSET ?`,
    ...params,
    limit,
    offset,
  );
  return { items, total };
}
