const ABBREVIATIONS = /\b(?:Mr|Mrs|Ms|Dr|St|Jr|Sr|vs|etc|feat)\./gi;
const DOTTED_INITIALS = /\b(?:[A-Za-z]\.){2,}/g;
const QUOTED = /("[^"\n]*"|“[^”\n]*”)/g;
const MARK = '\u0000';

function count_parts(text: string): number {
  const flat = text.replace(DOTTED_INITIALS, (match) => match.replace(/\./g, '')).replace(ABBREVIATIONS, (match) => match.slice(0, -1));
  return flat.split(/[.!?]+(?:\s+|$)|\n+/).filter((part) => part.trim().length > 0).length;
}

function is_preserved(word: string): boolean {
  if (word.includes(MARK) || word.includes('@') || word.includes('://') || /\d/.test(word) && /[a-z]/i.test(word) && /[A-Z]/.test(word.slice(1))) return true;
  return /[A-Z]/.test(word.slice(1).replace(/^[^A-Za-z]+/, ''));
}

function capitalize_first_letter(word: string): string {
  return word.replace(/[A-Za-z0-9\u00c0-\u024f]/, (character) => character.toUpperCase());
}

function title_word(word: string): string {
  if (is_preserved(word)) return word;
  if (/^(?:[A-Za-z]\.)+[A-Za-z]?[^A-Za-z]*$/.test(word) && word.includes('.')) return word.toUpperCase();
  return word
    .split(/(?<=[-/])/)
    .map((part) => capitalize_first_letter(part))
    .join('');
}

function title_case(text: string): string {
  return text
    .split(/(\s+)/)
    .map((chunk) => (chunk.trim() ? title_word(chunk) : chunk))
    .join('');
}

function sentence_case(text: string): string {
  return capitalize_first_letter(text).replace(/([.!?]["')”]*\s+)([a-zà-ÿ])/g, (_match, gap: string, letter: string) => gap + letter.toUpperCase());
}

export function format_text(text: string): string {
  const trimmed = text.trim();
  if (!trimmed) return text;
  const quotes: string[] = [];
  const masked = trimmed.replace(QUOTED, (match) => {
    quotes.push(match);
    return `${MARK}${quotes.length - 1}${MARK}`;
  });
  const formatted = count_parts(trimmed) <= 2 ? title_case(masked) : sentence_case(masked);
  return formatted.replace(new RegExp(`${MARK}(\\d+)${MARK}`, 'g'), (_match, index: string) => quotes[Number(index)] ?? '');
}
