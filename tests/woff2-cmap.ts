// The characters a woff2 file has a glyph for, read in node with nothing but zlib's brotli: the cmap table is never transformed in a woff2 file, so it is the stream's bytes as they are.
// Used by tests/font-coverage.test.ts to hold the faces the page and the notes' @font-face rules name against what the real files carry (a range that names a code point its file lacks
// sends the browser to a system face for it: Liberation Serif, Times, Georgia, a different one on every device).
import { readFileSync } from 'node:fs';
import { brotliDecompressSync } from 'node:zlib';

const KNOWN = ['cmap', 'head', 'hhea', 'hmtx', 'maxp', 'name', 'OS/2', 'post', 'cvt ', 'fpgm', 'glyf', 'loca', 'prep', 'CFF ', 'VORG', 'EBDT', 'EBLC', 'gasp', 'hdmx', 'kern', 'LTSH', 'PCLT', 'VDMX', 'vhea', 'vmtx',
  'BASE', 'GDEF', 'GPOS', 'GSUB', 'EBSC', 'JSTF', 'MATH', 'CBDT', 'CBLC', 'COLR', 'CPAL', 'SVG ', 'sbix', 'acnt', 'avar', 'bdat', 'bloc', 'bsln', 'cvar', 'fdsc', 'feat', 'fmtx', 'fvar', 'gvar', 'hsty', 'just',
  'lcar', 'mort', 'morx', 'opbd', 'prop', 'trak', 'Zapf', 'Silf', 'Glat', 'Gloc', 'Feat', 'Sill'];

const cache = new Map<string, ReadonlySet<number>>();

/** The code points a woff2 file maps to a glyph (a glyph that is not .notdef). */
export function woff2Chars(path: string): ReadonlySet<number> {
  const hit = cache.get(path);
  if (hit) return hit;
  const b = readFileSync(path);
  if (b.toString('latin1', 0, 4) !== 'wOF2') throw new Error(`${path} is not a woff2 file`);
  const n = b.readUInt16BE(12), compressed = b.readUInt32BE(20);
  let at = 48;
  const base128 = (): number => { let v = 0; for (let i = 0; i < 5; i++) { const c = b[at++]!; v = v * 128 + (c & 0x7f); if (!(c & 0x80)) return v; } throw new Error('bad UIntBase128'); };
  const tables: { tag: string; len: number }[] = [];
  for (let i = 0; i < n; i++) {
    const flags = b[at++]!, idx = flags & 0x3f, version = flags >> 6;
    const tag = idx === 63 ? (() => { const t = b.toString('latin1', at, at + 4); at += 4; return t; })() : KNOWN[idx]!;
    const orig = base128();
    const transformed = tag === 'glyf' || tag === 'loca' ? version === 0 : version !== 0;
    tables.push({ tag, len: transformed ? base128() : orig });
  }
  const data = brotliDecompressSync(b.subarray(at, at + compressed));
  let off = 0, cmap: Buffer | null = null;
  for (const t of tables) { if (t.tag === 'cmap') cmap = data.subarray(off, off + t.len); off += t.len; }
  if (!cmap) throw new Error(`${path} has no cmap`);
  const out = new Set<number>();
  const records = cmap.readUInt16BE(2);
  for (let r = 0; r < records; r++) {
    const platform = cmap.readUInt16BE(4 + r * 8), enc = cmap.readUInt16BE(6 + r * 8), o = cmap.readUInt32BE(8 + r * 8);
    if (!(platform === 0 || (platform === 3 && (enc === 1 || enc === 10)))) continue;
    const format = cmap.readUInt16BE(o);
    if (format === 4) {
      const segs = cmap.readUInt16BE(o + 6) / 2, end = o + 14, start = end + segs * 2 + 2, delta = start + segs * 2, range = delta + segs * 2;
      for (let s = 0; s < segs; s++) {
        const e = cmap.readUInt16BE(end + s * 2), st = cmap.readUInt16BE(start + s * 2), d = cmap.readInt16BE(delta + s * 2), ro = cmap.readUInt16BE(range + s * 2);
        for (let c = st; c <= e && c < 0xffff; c++) {
          const g = ro === 0 ? (c + d) & 0xffff : cmap.readUInt16BE(range + s * 2 + ro + (c - st) * 2);
          if (g !== 0 && (ro === 0 || ((g + d) & 0xffff) !== 0)) out.add(c);
        }
      }
    } else if (format === 12) {
      const groups = cmap.readUInt32BE(o + 12);
      for (let g = 0; g < groups; g++) {
        const s = cmap.readUInt32BE(o + 16 + g * 12), e = cmap.readUInt32BE(o + 20 + g * 12), gid = cmap.readUInt32BE(o + 24 + g * 12);
        for (let c = s; c <= e; c++) if (gid + (c - s) !== 0) out.add(c);
      }
    }
  }
  cache.set(path, out);
  return out;
}

/** The faces a stylesheet declares, in order: family, file and the code points of its unicode-range (null: every one). */
export interface Face { family: string; file: string; ranges: [number, number][] | null; adjust: string; text: string }
export function facesOf(css: string): Face[] {
  const out: Face[] = [];
  for (const block of css.match(/@font-face\s*\{[^}]*\}/g) ?? []) {
    const fam = /font-family:\s*['"]?([^'";]+?)['"]?\s*;/.exec(block)?.[1], file = /url\(['"]?(?:[^)'"]*\/)?([\w.-]+\.woff2)['"]?\)/.exec(block)?.[1], range = /unicode-range:\s*([^;}]+)/.exec(block)?.[1], adjust = /size-adjust:\s*([\d.]+%)/.exec(block)?.[1] ?? '';
    if (!fam || !file) continue;
    const ranges = range ? range.split(',').map((p) => p.trim().replace(/^U\+/i, '')).filter(Boolean).map((p): [number, number] => {
      const [a, z] = p.split('-');
      return [parseInt(a!, 16), parseInt(z ?? a!, 16)];
    }) : null;
    out.push({ family: fam, file, ranges, adjust, text: `${fam}|${file}|${range ?? ''}|${adjust}` });
  }
  return out;
}

/** The file the browser draws a code point from in a family: the last declared face whose range names it and whose file has the glyph is NOT how a browser works; it asks the faces
 *  of the family in reverse declaration order and takes the first whose RANGE names the code point, and when that file has no glyph for it falls to the next family in the stack.
 *  Null when the family has no glyph for it. */
export function faceFor(faces: readonly Face[], family: string, cp: number, dir: string): string | null {
  for (const f of [...faces].reverse()) {
    if (f.family !== family) continue;
    if (f.ranges && !f.ranges.some(([a, z]) => cp >= a && cp <= z)) continue;
    return woff2Chars(`${dir}${f.file}`).has(cp) ? f.file : null;
  }
  return null;
}
