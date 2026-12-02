const MINOR_WORDS = new Set(["to", "of", "for", "and", "or", "a", "the", "at", "in", "on", "by", "with"]);

function is_protected(word: string): boolean {
  if (/[0-9@:/_#]/.test(word)) return true;
  return /[A-Z]/.test(word) && word === word.toUpperCase();
}

function capitalize_word(word: string): string {
  if (is_protected(word)) return word;
  if (/[A-Z]/.test(word.slice(1))) return word.charAt(0).toUpperCase() + word.slice(1);
  return word
    .split("-")
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1).toLowerCase())
    .join("-");
}

function count_sentences(text: string): number {
  return text.split(/[.!?]+\s+/).filter((part) => part.trim()).length;
}

export function format_text(value: string | null | undefined): string {
  const text = (value ?? "").trim();
  if (!text) return "";
  if (count_sentences(text) >= 3) {
    return text.replace(/(^|[.!?]\s+)([a-z])/g, (_m, lead: string, letter: string) => lead + letter.toUpperCase());
  }
  return text
    .split(/\s+/)
    .map((word, index) => {
      if (is_protected(word)) return word;
      if (index > 0 && MINOR_WORDS.has(word.toLowerCase())) return word.toLowerCase();
      return capitalize_word(word);
    })
    .join(" ");
}
