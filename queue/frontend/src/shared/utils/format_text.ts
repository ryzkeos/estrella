const MINOR_WORDS = new Set(["to", "of", "for", "and", "or", "a", "the", "at", "in", "on", "by", "with", "an", "as", "is", "be"]);

function sentence_count(value: string): number {
  const parts = value.split(/[.!?]+(?:\s+|$)/).filter((part) => part.trim().length > 0);
  return parts.length;
}

function is_all_caps(word: string): boolean {
  const letters = word.replace(/[^A-Za-z]/g, "");
  return letters.length > 1 && letters === letters.toUpperCase();
}

function is_code_like(word: string): boolean {
  return /[@\d_/\\:]/.test(word) || /^https?:/i.test(word);
}

function title_word(word: string, index: number): string {
  if (!word || is_all_caps(word) || is_code_like(word)) return word;
  const lower = word.toLowerCase();
  if (index > 0 && MINOR_WORDS.has(lower)) return lower;
  const match = word.match(/^([^A-Za-z]*)([A-Za-z])(.*)$/);
  if (!match) return word;
  const rest = match[3] ?? "";
  return `${match[1] ?? ""}${(match[2] ?? "").toUpperCase()}${rest === rest.toUpperCase() ? rest : rest.toLowerCase()}`;
}

function sentence_case(value: string): string {
  return value.replace(/(^|[.!?]\s+)([a-z])/g, (_all, lead: string, letter: string) => `${lead}${letter.toUpperCase()}`);
}

export function format_text(value: string | null | undefined): string {
  if (value === null || value === undefined) return "";
  const text = String(value).trim();
  if (!text) return "";
  if (sentence_count(text) >= 3) return sentence_case(text);
  let sentence_start = true;
  return text
    .split(/(\s+)/)
    .map((part, index) => {
      if (/^\s+$/.test(part)) return part;
      const word = title_word(part, sentence_start ? 0 : Math.floor(index / 2) || 1);
      sentence_start = /[.!?]$/.test(part);
      return word;
    })
    .join("");
}

export function placeholder_text(value: unknown, fallback = "Not Set"): string {
  if (value === null || value === undefined || value === "") return fallback;
  return String(value);
}
