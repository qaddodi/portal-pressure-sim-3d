// The golden layout plan of a laid talk (J-3, review of 19 Dec 2026): what the page maker made of a talk, as text a diff can read. Sheet by sheet: each region (a band, a plate, a pair of columns)
// and the boxes it holds, each with where it stands and how tall it is in mm and the first words it carries. The numbers are the node model's (tests/notes-model-dom.ts), not a printed page's.
import { createHash } from 'node:crypto';
import { PX, type Laid } from './notes-model-dom.ts';
import type { El } from './notes-wrap-dom.ts';

const mm = (px: number): string => (px / PX).toFixed(1);
const words = (e: El, n = 26): string => e.textContent.replace(/\s+/g, ' ').trim().slice(0, n);
const tag = (e: El): string => [e.tagName, ...e.className.split(' ').filter(Boolean)].join('.');
const box = (e: El, d: number): string => `${'  '.repeat(d)}${tag(e)} y${mm(e.offsetTop)} h${mm(e.offsetHeight)} w${mm(e.clientWidth)}${e.vars['--fh'] ? ` fig ${parseFloat(e.vars['--fw'] ?? '0').toFixed(1)}x${parseFloat(e.vars['--fh']).toFixed(1)}` : ''} "${words(e)}"`;

/** One region's lines: a column holds its units, a band its plates and their parts (head, body), both down to the box a reader tells apart. */
function region(r: El, out: string[]): void {
  out.push(box(r, 1));
  for (const k of r.children) {
    out.push(box(k, 2));
    for (const u of k.children) {
      out.push(box(u, 3));
      if (r.hasClass('band') && !u.hasClass('plate-sp')) for (const p of u.children) out.push(box(p, 4));
    }
  }
}

/** The plan of a laid talk: its sheets, each with the model's blank share, then its regions. */
export function planOf(t: Laid): string {
  const out = [`# golden plan: ${t.id} on ${t.paper}, ${t.sheets.length} sheets (the node model of tests/notes-model-dom.ts; record: node scripts/notes-golden.mjs ${t.id})`];
  t.sheets.forEach((s, i) => {
    out.push(`sheet ${i + 1} blank ${(t.blank[i]! * 100).toFixed(1)}% fill ${i === t.sheets.length - 1 ? t.lastFill.toFixed(2) : '1.00'}`);
    for (const r of s.children) if (r.hasClass('cols') || r.hasClass('band')) region(r, out);
  });
  return `${out.join('\n')}\n`;
}

/** A plan's fingerprint: a printed-page record (tests/fixtures/notes-real-blank.json) is good only for the plan it was measured at. */
export const planHash = (text: string): string => createHash('sha1').update(text).digest('hex').slice(0, 12);
export const goldenFile = (id: string): URL => new URL(`./fixtures/notes-golden/${id}.txt`, import.meta.url);
