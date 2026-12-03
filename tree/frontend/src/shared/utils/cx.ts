export function cx(...items: (string | false | null | undefined)[]): string {
  return items.filter(Boolean).join(" ");
}
