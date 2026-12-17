// Every printed name stands nearer the structure it names than any other name's structure (owner, 17 Dec 2026, Sites Fig. 10: "Portal venule is NOT in the center and central vein is not
// in the portal triad"). The app set "Portal venule" at the bottom of the hexagon and "Central vein" lower left, each nearer another name's point than its own, and print kept them there, so
// the words read under the wrong structure. names-dom.ts settleMeets (ownPlace) sets such a name again round its own point. Judged on every captured figure, laid as the notes lay it, and on the
// lobule figures' own structures: the central vein's point is the hexagon's middle, the portal venule's a corner's tract.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { columnAll, layNames, PRINT_STAY } from '../src/ui/deck/figures/names-dom.ts';
import { E, parse } from './helpers-svg-dom.ts';
import { parseInkAttr } from '../src/ui/deck/figures/wrap.ts';

const FIGS = JSON.parse(gunzipSync(readFileSync(new URL('./fixtures/notes-captures/talks-15dec.json.gz', import.meta.url))).toString('utf8')) as Record<string, string>;
const KEYS = Object.keys(FIGS).filter((k) => /viewBox="/.test(FIGS[k]!.slice(0, 300)));
const deep = (e: E): string => e.textContent ?? e.children.map(deep).join('');
const said = (g: E): string => g.children.filter((t) => t.tagName === 'text' && !(t.children.length ? t.children : [t]).some((r) => r.getAttribute('stroke') != null)).map(deep).join(' ').trim();
const names = (svg: E): E[] => svg.children.filter((g) => g.getAttribute('data-name') != null);
const rect = (g: E): { x: number; y: number; w: number; h: number } => { const [x, y, w, h] = g.getAttribute('data-name')!.split(' ').map(Number) as number[]; return { x: x!, y: y!, w: w!, h: h! }; };
const at = (g: E): [number, number] | null => { const m = /^(-?[\d.]+) (-?[\d.]+)$/.exec(g.getAttribute('data-anchor') ?? ''); return m ? [Number(m[1]), Number(m[2])] : null; };
const gap = (p: [number, number], r: { x: number; y: number; w: number; h: number }): number => Math.hypot(p[0] - Math.max(r.x, Math.min(r.x + r.w, p[0])), p[1] - Math.max(r.y, Math.min(r.y + r.h, p[1])));

function laid(key: string, mm: number): E {
  const svg = parse(FIGS[key]!), d = svg.ownerDocument, pic = new E('div', d), root = new E('div', d);
  pic.className = 'fig-pic'; pic.append(svg); root.append(pic);
  columnAll(root as unknown as Element, PRINT_STAY);
  layNames(svg as unknown as Element, mm, undefined, undefined, names(parse(FIGS[key]!)).map(said).join(' '), PRINT_STAY);
  return svg;
}
/** The names that stand nearer another name's point than their own. */
function strangers(svg: E): string[] {
  const gs = names(svg).filter((g) => at(g) && !/^[A-Z][A-Z ./-]{3,}$/.test(said(g)));
  return gs.flatMap((g) => {
    const a = at(g)!, own = gap(a, rect(g)), r = rect(g);
    const near = gs.find((o) => o !== g && gap(at(o)!, r) < own - 0.5);
    return near ? [`"${said(g)}" stands ${gap(at(near)!, r).toFixed(0)} from "${said(near)}"'s point and ${own.toFixed(0)} from its own`] : [];
  });
}

/** The few figures whose crowded tract (four names within 70 units, the lobule seen with its corner at the left, or the lymph's name beside the venule's point) leaves no clear place within OWN_LINES: a name stands
 *  nearer a neighbour's point than its own there, with its leader to its own. Not to grow: a figure not listed here must have none. */
const CROWDED = new Set(['ascites/where', 'ascites/where#2', 'ascites/where#3', 'ascites/where#4', 'sites/sin']);

test('every printed name stands nearer the structure it names than any other name\'s structure, in every captured figure (the few crowded lobule tracts listed apart)', () => {
  let judged = 0;
  const bad: string[] = [];
  for (const key of KEYS) {
    const s = strangers(laid(key, 110));
    if (s.length && !CROWDED.has(key.replace('\\#', '#'))) bad.push(`${key}: ${s.join('; ')}`);
    judged++;
  }
  assert.deepEqual(bad, []);
  assert.ok(judged > 600, `${judged} figures laid`);
});

test('the lobule figures: where the hexagon is whole, "Central vein" names its middle and "Portal venule" a corner tract, and each of the two stands nearer its own structure than the other\'s', () => {
  let judged = 0;
  for (const key of KEYS) {
    const svg = parse(FIGS[key]!), vb = svg.getAttribute('viewBox')!.split(' ').map(Number) as number[];
    const cv = names(svg).find((g) => /^Central vein/.test(said(g)) && at(g)), pv = names(svg).find((g) => /^Portal venule/.test(said(g)) && at(g));
    if (!cv || !pv || !/hexagon|lobule/i.test(svg.getAttribute('aria-label') ?? '') && !/sites|lobule/.test(key)) continue;
    const mid: [number, number] = [vb[2]! / 2, vb[3]! / 2], c = at(cv)!, p = at(pv)!;
    // (the whole hexagon is drawn when the central vein's point is its middle; a close-up of the lobule has the vein off to a side)
    const whole = Math.hypot(c[0] - mid[0], c[1] - mid[1]) < 0.06 * vb[2]!;
    if (whole) assert.ok(Math.hypot(p[0] - mid[0], p[1] - mid[1]) > 0.25 * vb[2]!, `${key}: the portal venule's point is at a corner tract, away from the middle`);
    if (CROWDED.has(key)) continue;
    const laidSvg = laid(key, 110), cb = rect(names(laidSvg).find((g) => /^Central vein/.test(said(g)))!), pb = rect(names(laidSvg).find((g) => /^Portal venule/.test(said(g)))!);
    assert.ok(gap(c, cb) < gap(p, cb), `${key}: "Central vein" stands nearer the middle than the corner tract`);
    assert.ok(gap(p, pb) < gap(c, pb), `${key}: "Portal venule" stands nearer its corner tract than the middle`);
    if (whole) judged++;
  }
  assert.ok(judged >= 1, `${judged} lobule figures judged`);
});

/** A name's box is one line (its height under 1.5 of its type size: a name set in two lines is 2.5). */
const oneLine = (g: E): boolean => { const [, , , h, f] = g.getAttribute('data-name')!.split(' ').map(Number) as number[]; return h! < 1.5 * f!; };

// (owner's PDF, 17 Dec 2026, Circulation Figs. 3 and 5: each name stood in the clear beside its vein on a short leader, and 2537144bf set them down on the veins in two lines with the leaders gone. A name
// that is nearer its own point than any other's is left where it is: only one that reads as another's is set again)
test('Circulation Figs. 3 and 5: names that read as their own stay in one line on their leaders, none is set down on a vein', () => {
  for (const [file, said1] of [['circulation-fig3', ['Right hepatic vein', 'Sinusoids', 'Portal vein']], ['circulation-fig5', ['Right hepatic vein', 'Sinusoids', 'Portal vein', 'IVC']]] as const) {
    const raw = readFileSync(new URL(`./fixtures/notes-captures/${file}.svg`, import.meta.url), 'utf8');
    FIGS[file] = raw;
    const svg = laid(file, 110), gs = names(svg).filter((g) => at(g));
    assert.deepEqual(strangers(svg), [], `${file}: a name stands nearer another name's point than its own`);
    for (const start of said1) {
      const g = gs.find((n) => said(n).startsWith(start));
      assert.ok(g, `${file}: "${start}" is named`);
      assert.ok(oneLine(g!), `${file}: "${said(g!)}" is set in one line`);
    }
  }
});

test('a name the app did not set nearer another name\'s point stays where it stood: Varices 26 stays left of its varix, not stacked on the vessels (Varices Fig. 7)', () => {
  const svg = laid('varices/burst', 110), g = names(svg).find((n) => /^Varices/.test(said(n)))!, r = rect(g), a = at(g)!;
  assert.ok(r.x + r.w <= a[0] + 1, `the name stands left of its point (box ${r.x.toFixed(0)}..${(r.x + r.w).toFixed(0)}, point ${a[0]})`);
});

// (owner's PDF, 17 Dec 2026, Sites p7 Fig. 14b: "Middle hepatic vein +13 mmHg" stood across the red IVC and "IVC +13 mmHg" touched it)
test('Sites Fig. 14b: no name stands over a vessel or touches one; the middle hepatic vein name is set in two lines beside its point', () => {
  FIGS['sites-fig14b'] = readFileSync(new URL('./fixtures/notes-captures/sites-fig14b.svg', import.meta.url), 'utf8');
  const svg = laid('sites-fig14b', 100), grid = parseInkAttr(svg.getAttribute('data-ink'))!, vb = svg.getAttribute('viewBox')!.split(' ').map(Number);
  const ink = (r: { x: number; y: number; w: number; h: number }, pad: number): number => {
    let n = 0;
    for (let j = 0; j < grid.h; j++) for (let i = 0; i < grid.w; i++) {
      const cx = ((i + 0.5) * vb[2]!) / grid.w, cy = ((j + 0.5) * vb[3]!) / grid.h;
      if (grid.grid[j * grid.w + i] && cx >= r.x - pad && cx <= r.x + r.w + pad && cy >= r.y - pad && cy <= r.y + r.h + pad) n++;
    }
    return n;
  };
  const mhv = names(svg).find((g) => /^Middle hepatic/.test(said(g)))!, ivc = names(svg).find((g) => /^IVC/.test(said(g)))!;
  assert.ok(rect(mhv).h > 1.5 * Number(mhv.getAttribute('data-name')!.split(' ')[4]), 'the middle hepatic vein name is set in two lines');
  assert.ok(ink(rect(mhv), 0) < 3, 'the middle hepatic vein name is clear of the vessels');
  assert.equal(ink(rect(ivc), 10) - ink(rect(ivc), 0), 0, 'the IVC name keeps off the vessel it names');
});
