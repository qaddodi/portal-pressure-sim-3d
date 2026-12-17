// No two names of a printed figure ever print over each other (owner, 17 Dec 2026, review of the 12 core talks: "FHVP, WHVP and HVPG collide", about 30 figures in 11 talks).
// Cause: the placing keeps a name near the point it names, and a name the page mentions, or one the app gave no point (the catheter's WHVP / FHVP / HVPG readings, hung on paths), was left met where
// nothing within its reach was clear. names-dom.ts clearNames now settles every pair still met (settleMeets). Judged on all 662 captured figures, each laid as the notes lay it, at a column's and a
// plate's width, both with no name mentioned by the page and with every name mentioned (the hardest case: nothing may be left off).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { columnAll, layNames, markBoxes, marksOf, MARK_SHARE, PRINT_STAY, WIDTH_SLACK } from '../src/ui/deck/figures/names-dom.ts';
import { E, parse } from './helpers-svg-dom.ts';

const FIGS = JSON.parse(gunzipSync(readFileSync(new URL('./fixtures/notes-captures/talks-15dec.json.gz', import.meta.url))).toString('utf8')) as Record<string, string>;
const KEYS = Object.keys(FIGS).filter((k) => /viewBox="/.test(FIGS[k]!.slice(0, 300)));
const deep = (e: E): string => e.textContent ?? e.children.map(deep).join('');
const said = (g: E): string => g.children.filter((t) => t.tagName === 'text' && !(t.children.length ? t.children : [t]).some((r) => r.getAttribute('stroke') != null)).map(deep).join(' ').trim();
const names = (svg: E): E[] => svg.children.filter((g) => g.getAttribute('data-name') != null);
const box = (g: E): { x: number; y: number; w: number; h: number } => { const [x, y, w, h] = g.getAttribute('data-name')!.split(' ').map(Number) as number[]; return { x: x!, y: y!, w: w! * (1 + WIDTH_SLACK), h: h! }; };

/** A figure laid as the notes lay it, `mm` wide, the page's words being `words`. */
function laid(key: string, mm: number, words: string): E {
  const svg = parse(FIGS[key]!), d = svg.ownerDocument, pic = new E('div', d), root = new E('div', d);
  pic.className = 'fig-pic'; pic.append(svg); root.append(pic);
  columnAll(root as unknown as Element, PRINT_STAY);
  layNames(svg as unknown as Element, mm, undefined, undefined, words, PRINT_STAY);
  return svg;
}
/** The pairs of names whose boxes (the width the page's font may set them at) overlap. */
function met(svg: E): string[] {
  const gs = names(svg).map((g) => ({ b: box(g), t: said(g) })), out: string[] = [];
  gs.forEach((a, i) => gs.slice(i + 1).forEach((o) => {
    const ox = Math.min(a.b.x + a.b.w, o.b.x + o.b.w) - Math.max(a.b.x, o.b.x), oy = Math.min(a.b.y + a.b.h, o.b.y + o.b.h) - Math.max(a.b.y, o.b.y);
    if (ox > 1 && oy > 1) out.push(`"${a.t}" over "${o.t}" (${ox.toFixed(0)} x ${oy.toFixed(0)} units)`);
  }));
  return out;
}

test('no two names of any figure of any talk print over each other, whether the page mentions them or not, at a column\'s and a plate\'s width', () => {
  let judged = 0;
  for (const key of KEYS) {
    const all = names(parse(FIGS[key]!)).map(said).join(' ');
    for (const mm of [80, 110]) for (const words of ['', all]) {
      const pairs = met(laid(key, mm, words));
      assert.deepEqual(pairs, [], `${key} at ${mm} mm${words ? ', every name mentioned' : ''}: ${pairs.join('; ')}`);
      judged++;
    }
  }
  assert.ok(judged > 2000, `${judged} figures laid`);
});

test('the catheter\'s WHVP, FHVP and HVPG readings (no point of their own, three of them in one place) stand apart, each with its leader where it had one, in every talk that draws them', () => {
  let judged = 0;
  for (const key of KEYS) {
    if (!/>WHVP</.test(FIGS[key]!) || !/>HVPG</.test(FIGS[key]!)) continue;
    for (const mm of [70, 100]) {
      const svg = laid(key, mm, 'WHVP FHVP HVPG');
      assert.deepEqual(met(svg), [], `${key} at ${mm} mm`);
      judged++;
    }
  }
  assert.ok(judged >= 20, `${judged} figures judged`);
});

test('no name stands on the catheter\'s bracket (a small stroke that is no leader): its foot printed through the "H" of "HVPG" in hvpg Fig. 5 and carvedilol Fig. 5', () => {
  let judged = 0, marks = 0;
  for (const key of KEYS) {
    if (!/>WHVP</.test(FIGS[key]!) || !/>HVPG</.test(FIGS[key]!)) continue;
    for (const mm of [100, 130, 150]) {
      const svg = laid(key, mm, 'WHVP FHVP HVPG'), vb = svg.getAttribute('viewBox')!.split(' ').map(Number);
      // (the marks as the app drew them, before any leader is redrawn)
      const first = parse(FIGS[key]!) as unknown as Element, ms = markBoxes(first, new Set(marksOf(first).leads.map((l) => l.el)), MARK_SHARE * vb[2]!);
      marks += ms.length;
      for (const g of names(svg)) {
        // (the name's own box, not the width the page's font may set it at: the mark is a hair's width)
        const [bx, by, bw, bh] = g.getAttribute('data-name')!.split(' ').map(Number) as [number, number, number, number], b = { x: bx, y: by, w: bw, h: bh };
        const hit = ms.find((m) => b.x < m.x + m.w && m.x < b.x + b.w && b.y < m.y + m.h && m.y < b.y + b.h);
        assert.ok(!hit, `${key} at ${mm} mm: "${said(g)}" stands on a mark at ${hit?.x.toFixed(0)},${hit?.y.toFixed(0)}`);
      }
      judged++;
    }
  }
  assert.ok(judged >= 30 && marks > 0, `${judged} figures judged, ${marks} marks`);
});
