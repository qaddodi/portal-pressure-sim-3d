// A name safe in a file name, one rule for every file the app saves (notes, an exported script, a capture, the audit's and the lecture export's files): lower case, letters and digits of any
// script (an Arabic or a Chinese title keeps its letters, accents fold to their letter), dashes between, and at most `max` characters, so a long title never runs past the 255-byte limit of
// macOS and iOS. Five copies once kept only ASCII ("-.pps-script.json") and only one capped the length (review 4 Dec E-19).
export function fileSlug(s: string, max = 60, empty = 'untitled'): string {
  const t = s.normalize('NFKD').replace(/\p{M}+/gu, '').toLowerCase().replace(/[^\p{L}\p{N}]+/gu, '-').replace(/^-+|-+$/g, '');
  return [...t].slice(0, max).join('').replace(/-+$/, '') || empty;
}
