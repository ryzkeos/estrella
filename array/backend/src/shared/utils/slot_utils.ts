import crypto from "node:crypto";

const CODE_ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";

export function row_label(row: number): string {
  let value = row;
  let label = "";
  do {
    label = String.fromCharCode(65 + (value % 26)) + label;
    value = Math.floor(value / 26) - 1;
  } while (value >= 0);
  return label;
}

export function slot_label(row: number, col: number): string {
  return `${row_label(row)}-${String(col + 1).padStart(2, "0")}`;
}

export function slot_index(row: number, cols: number, col: number): number {
  return row * cols + col;
}

export function ticket_code(): string {
  const bytes = crypto.randomBytes(8);
  const pick = (offset: number) => Array.from({ length: 4 }, (_, i) => CODE_ALPHABET[bytes[offset + i] % CODE_ALPHABET.length]).join("");
  return `SS-${pick(0)}-${pick(4)}`;
}

export function dated_number(prefix: string, iso: string, id: number): string {
  return `${prefix}-${iso.slice(0, 10).replaceAll("-", "")}-${String(id).padStart(6, "0")}`;
}
