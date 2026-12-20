/**
 * BR-35: lower case, Vietnamese diacritics removed, đ becomes d. Must give the same result as
 * private.fold() in migration 20261220050000, which builds tasks.search_text.
 * Each character maps to exactly one character, so positions in the folded text match the original.
 */
export function foldSearch(text: string): string {
  let out = "";
  for (const ch of text) {
    if (ch === "đ" || ch === "Đ") out += "d";
    else out += ch.normalize("NFD")[0].toLowerCase();
  }
  return out;
}

/** Splits text into parts, marking those that match the keyword (diacritics ignored). */
export function highlight(text: string, keyword: string): { text: string; match: boolean }[] {
  const k = foldSearch(keyword.trim());
  if (!k) return [{ text, match: false }];
  const chars = Array.from(text);
  const folded = foldSearch(text);
  const parts: { text: string; match: boolean }[] = [];
  let from = 0;
  for (let at = folded.indexOf(k); at !== -1; at = folded.indexOf(k, at + k.length)) {
    if (at > from) parts.push({ text: chars.slice(from, at).join(""), match: false });
    parts.push({ text: chars.slice(at, at + k.length).join(""), match: true });
    from = at + k.length;
  }
  if (from < chars.length) parts.push({ text: chars.slice(from).join(""), match: false });
  return parts;
}

/** Escapes LIKE wildcards so a typed % or _ matches itself. */
export function likePattern(keyword: string): string {
  return `%${foldSearch(keyword.trim()).replace(/[\\%_]/g, (c) => `\\${c}`)}%`;
}
