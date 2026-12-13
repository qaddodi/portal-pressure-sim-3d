// A source map follows the text it was made for. hash-data.mjs rewrites the data files' names inside the built chunks (`anatomy/skins.bin` becomes `assets/skins-<hash>.bin`, eight characters longer), after the
// bundler has written each chunk's map, so every mapped place after a rewritten name on the same line is that many columns off. This moves them: `shiftMappings` takes a map's `mappings` string and a function that says
// how far a generated place has moved. (13 Dec 2026, hidden source maps: a tester's stack trace is read against these maps, so a map that is off by a few columns would name the wrong function.)
const B64 = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';
const DIGIT = Object.fromEntries([...B64].map((c, i) => [c, i]));

/** The numbers of one VLQ segment ('AAgBC' -> [0, 0, 16, 1]). */
export function decodeSegment(seg) {
  const out = [];
  let value = 0, shift = 0;
  for (const c of seg) {
    const d = DIGIT[c];
    if (d === undefined) throw new Error(`not a base64 digit in a source map: ${c}`);
    value += (d & 31) << shift;
    if (d & 32) { shift += 5; continue; }
    out.push(value & 1 ? -(value >> 1) : value >> 1);
    value = 0; shift = 0;
  }
  return out;
}
/** One VLQ segment from its numbers (the inverse of decodeSegment). */
export function encodeSegment(nums) {
  let s = '';
  for (const n of nums) {
    let v = n < 0 ? (-n << 1) | 1 : n << 1;
    do { let d = v & 31; v >>>= 5; if (v) d |= 32; s += B64[d]; } while (v);
  }
  return s;
}

/**
 * `mappings` with each generated column moved by `shiftAt(line, column)` (lines and columns as the map has them: from 0, in UTF-16 units). The other fields of a segment are kept as they were.
 * @param {string} mappings
 * @param {(line: number, column: number) => number} shiftAt
 */
export function shiftMappings(mappings, shiftAt) {
  return mappings.split(';').map((lineText, line) => {
    if (!lineText) return '';
    let col = 0, prevNew = 0;
    return lineText.split(',').map((seg) => {
      const n = decodeSegment(seg);
      col += n[0];
      const next = col + shiftAt(line, col);
      n[0] = next - prevNew;
      prevNew = next;
      return encodeSegment(n);
    }).join(',');
  }).join(';');
}

/** The places `names` stand at in `text`, as [{ line, col, from, to }] (the text before they are rewritten); `names` maps each old text to its new one. */
export function editsOf(text, names) {
  const out = [];
  const starts = [0];
  for (let i = text.indexOf('\n'); i !== -1; i = text.indexOf('\n', i + 1)) starts.push(i + 1);
  for (const [from, to] of Object.entries(names)) {
    for (let at = text.indexOf(from); at !== -1; at = text.indexOf(from, at + from.length)) {
      let line = starts.length - 1;
      while (starts[line] > at) line--;
      out.push({ line, col: at - starts[line], from: from.length, to: to.length });
    }
  }
  return out;
}

/** How far a generated place has moved when every edit that ends at or before it has been made. */
export const shiftOf = (edits) => (line, col) => edits.reduce((a, e) => (e.line === line && e.col + e.from <= col ? a + e.to - e.from : a), 0);
