const MINOR_WORDS = new Set(["to", "of", "for", "and", "or", "a", "the", "at", "in", "on", "by", "with"]);
const PHRASAL_VERBS = new Set(["log", "sign", "check", "opt", "fill", "turn"]);

function is_protected(token: string): boolean {
  if (!/[A-Za-z]/.test(token)) return true;
  if (/[0-9@_/\\]/.test(token) || /^https?:/i.test(token)) return true;
  const letters = token.replace(/[^A-Za-z]/g, "");
  if (letters.length >= 2 && letters === letters.toUpperCase()) return true;
  return /[A-Z]/.test(letters.slice(1));
}

function capitalize_first_letter(token: string): string {
  const index = token.search(/[A-Za-z]/);
  if (index === -1) return token;
  return token.slice(0, index) + token.charAt(index).toUpperCase() + token.slice(index + 1);
}

function sentence_count(text: string): number {
  return text.split(/[.!?]+(?:\s+|$)/).filter((part) => part.trim().length > 0).length;
}

function title_case(text: string): string {
  const parts = text.split(/(\s+)/);
  let sentence_start = true;
  let previous_word = "";
  return parts
    .map((part) => {
      if (/^\s*$/.test(part)) return part;
      const word = part;
      const core = word.replace(/[^A-Za-z]/g, "").toLowerCase();
      const after_phrasal = PHRASAL_VERBS.has(previous_word);
      let result = word;
      if (!is_protected(word)) {
        const minor = MINOR_WORDS.has(core) && !sentence_start && !after_phrasal;
        if (!minor) {
          result = word
            .split("-")
            .map((piece, index) => (index === 0 || !MINOR_WORDS.has(piece.toLowerCase()) ? capitalize_first_letter(piece) : piece))
            .join("-");
        }
      }
      sentence_start = /[.!?:]["')\]]*$/.test(word);
      previous_word = core;
      return result;
    })
    .join("");
}

function sentence_case(text: string): string {
  return text
    .split(/(?<=[.!?])(\s+)/)
    .map((part) => (/^\s*$/.test(part) ? part : is_protected(part.split(/\s+/)[0] ?? "") ? part : capitalize_first_letter(part)))
    .join("");
}

export function format_text(value: string | null | undefined): string {
  if (!value) return "";
  const text = value.trim();
  if (!text) return "";
  return sentence_count(text) >= 3 ? sentence_case(text) : title_case(text);
}
