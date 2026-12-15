// One typographic pass over the printed notes' words (review item 5, 14 Dec 2026): a key line printed "liver's outflow" with a straight mark while the cases beside it printed
// "couldn’t", because each source kept the marks its author typed. The notes are set as a book is, so every quote and apostrophe the paper prints is a curly one, decided by the
// character before it, wherever the words came from (a slide, a case, a figure's names, a table). Left as typed: a mark after a digit (a prime: 5′ is not a quote), and everything
// inside a tag, a stylesheet or a script, which are code, not words.

/** Tags inside a run of words: a quote may open before one and close after it ("<b>word</b>"). Any other tag starts a new run of words. */
const INLINE = /^<\/?(?:b|i|em|strong|span|a|sup|sub|small|tspan|abbr|cite|q|mark|wbr)\b/i;
const OPENS_BEFORE = /[\s([{—–/‘“-]/u;
const LETTER = /[\p{L}\p{N}]/u;

/** The words of one text node with their quotes set; `prev` is the character before them, `next` reads ahead within the node. */
function setText(text: string, prev: string): { out: string; last: string } {
  const s = text.replace(/&quot;/g, '"').replace(/&#0?39;|&apos;/g, "'");
  let out = '', p = prev;
  for (let i = 0; i < s.length; i++) {
    const c = s[i]!, n = s[i + 1] ?? '';
    // (an apostrophe between a number and a letter is a possessive or a plural, "AASLD 2024’s", never a prime)
    if (c === "'" && /\d/.test(p) && /[a-z]/.test(n)) { out += '’'; p = c; continue; }
    if ((c === "'" || c === '"') && /\d/.test(p)) { out += c === '"' ? '&quot;' : c; p = c; continue; }
    if (c === '"') out += !p || OPENS_BEFORE.test(p) ? '“' : '”';
    else if (c === "'") out += (!p || OPENS_BEFORE.test(p)) && LETTER.test(n) ? '‘' : '’';
    else out += c;
    p = c;
  }
  return { out, last: p };
}

/** The document with every printed quote and apostrophe curly (above). */
export function curlyQuotes(html: string): string {
  let code = false, prev = '';
  return html.replace(/(<[^>]*>)|([^<]+)/g, (_m, tag: string | undefined, text: string | undefined) => {
    if (tag) {
      if (/^<(?:style|script)\b/i.test(tag)) code = true;
      else if (/^<\/(?:style|script)\b/i.test(tag)) code = false;
      if (!INLINE.test(tag)) prev = '';
      return tag;
    }
    if (code) return text!;
    const r = setText(text!, prev);
    prev = r.last;
    return r.out;
  });
}

/** The printed words of a document: its text outside tags, stylesheets and scripts (for a test to read). */
export function printedWords(html: string): string {
  return html.replace(/<(style|script)\b[\s\S]*?<\/\1>/gi, ' ').replace(/<[^>]*>/g, ' ').replace(/&quot;/g, '"');
}
