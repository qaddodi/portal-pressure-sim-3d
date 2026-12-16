// The printed figures' names over every talk (design lead's routing, 15 Dec 2026, section 1): all 662 figures the render at 0a3d65c2e captured (renders/notes-15dec/<talk>/figures.json, their
// pictures and ink grids left out: tests/fixtures/notes-captures/talks-15dec.json.gz), each laid as the notes lay it (columnAll, then layNames on the one type scale) at a column's and a
// plate's width. Each rule is judged on every name of every talk, not on a sample: a fault the review found in one talk has a shared cause.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { PRINT_CAPTION_PT, PRINT_NAME_PT } from '../src/ui/deck/figures/grow.ts';
import { columnAll, layNames, PRINT_STAY, EDGE_MM, WIDTH_SLACK, POINT_CLEAR, WORDS_CLEAR, PROBE_CLEAR, STUB } from '../src/ui/deck/figures/names-dom.ts';

class E {
  children: E[] = []; attrs: Record<string, string> = {}; className = ''; readonly tagName: string; readonly ownerDocument: D;
  constructor(tagName: string, ownerDocument: D) { this.tagName = tagName; this.ownerDocument = ownerDocument; }
  getAttribute(k: string): string | null { return this.attrs[k] ?? null; }
  getAttributeNames(): string[] { return Object.keys(this.attrs); }
  setAttribute(k: string, v: string): void { this.attrs[k] = v; }
  removeAttribute(k: string): void { delete this.attrs[k]; }
  textContent: string | null = null; parent: E | null = null;
  get parentElement(): E | null { return this.parent; }
  append(...xs: E[]): void { for (const x of xs) { x.parent = this; this.children.push(x); } }
  replaceChildren(...xs: E[]): void { this.children = [...xs]; for (const x of xs) x.parent = this; }
}
class D { createElementNS(_ns: string, t: string): E { return new E(t, this); } }
const unesc = (s: string): string => s.replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&amp;/g, '&');
function parse(svg: string): E {
  const d = new D(), root = new E('root', d), stack: E[] = [root];
  const tok = /<(\/?)([\w:-]+)((?:\s+[\w:-]+="[^"]*")*)\s*(\/?)>|([^<]+)/g;
  for (let m = tok.exec(svg); m; m = tok.exec(svg)) {
    const top = stack.at(-1)!;
    if (m[5] != null) { top.textContent = (top.textContent ?? '') + unesc(m[5]); continue; }
    if (m[1]) { stack.pop(); continue; }
    const e = new E(m[2]!, d);
    for (const a of m[3]!.matchAll(/([\w:-]+)="([^"]*)"/g)) e.setAttribute(a[1]!, unesc(a[2]!));
    top.append(e);
    if (!m[4]) stack.push(e);
  }
  return root.children[0]!;
}
const deep = (e: E): string => e.textContent ?? e.children.map(deep).join('');

/** Every captured figure, by talk and the app's figure id ("sites/cardiac"). */
const FIGS = JSON.parse(gunzipSync(readFileSync(new URL('./fixtures/notes-captures/talks-15dec.json.gz', import.meta.url))).toString('utf8')) as Record<string, string>;
type Box = { x: number; y: number; w: number; h: number; f: number };
const nameGroups = (svg: E): E[] => svg.children.filter((g) => g.getAttribute('data-name') != null);
const boxOf = (g: E): Box => { const [x, y, w, h, f] = g.getAttribute('data-name')!.split(' ').map(Number) as number[]; return { x: x!, y: y!, w: w!, h: h!, f: f! }; };
const anchorOf = (g: E): [number, number] | null => { const a = g.getAttribute('data-anchor'); return a ? (a.split(' ').map(Number) as [number, number]) : null; };
/** A name as its ink says it (its halo copy left out). */
const said = (g: E): string => g.children.filter((t) => t.tagName === 'text' && !(t.children.length ? t.children : [t]).some((r) => r.getAttribute('stroke') != null)).map(deep).join(' ').trim();
const isCaption = (g: E): boolean => /^[A-Z]{4,}( [A-Z]+)*$/.test(said(g)) && !/^(TIPS|DIPS)$/.test(said(g));
const PT = 25.4 / 72;

/** A figure laid as the notes lay it, `mm` wide; `cut`: its view cut down by that share each side first, as the notes cut a figure's empty sides (notes-wrap.ts trimEmpty). */
function laid(key: string, mm: number, cut = 0): E {
  const svg = parse(FIGS[key]!), d = svg.ownerDocument, pic = new E('div', d), root = new E('div', d);
  pic.className = 'fig-pic'; pic.append(svg); root.append(pic);
  if (cut > 0) {
    const [x, y, w, h] = svg.getAttribute('viewBox')!.split(' ').map(Number) as number[];
    svg.setAttribute('viewBox', `${x! + cut * w!} ${y!} ${w! * (1 - 2 * cut)} ${h!}`);
  }
  columnAll(root as unknown as Element, PRINT_STAY);
  layNames(svg as unknown as Element, mm, undefined, undefined, '', PRINT_STAY);
  return svg;
}
const KEYS = Object.keys(FIGS).filter((k) => /viewBox="/.test(FIGS[k]!.slice(0, 300)));

test('the captures hold every talk\'s figures', () => {
  const talks = new Set(KEYS.map((k) => k.split('/')[0]));
  assert.ok(KEYS.length > 600 && talks.size >= 40, `${KEYS.length} figures, ${talks.size} talks`);
});

test('every name and every organ caption lies wholly inside its figure\'s box, EDGE_MM in, with room for its letters to set wider than estimated (Sites Figs. 3 and 4 "STOMAC", "KIDNE", HVPG Fig. 14 "SPLEEI", 15 Dec)', () => {
  let judged = 0;
  for (const key of KEYS) for (const [mm, cut] of [[70, 0], [110, 0], [90, 0.05]] as const) {
    const svg = laid(key, mm, cut), [vx, vy, vw, vh] = svg.getAttribute('viewBox')!.split(' ').map(Number) as number[];
    const im = svg.children.find((e) => e.tagName === 'image'), pw = im ? Number(im.getAttribute('width')) : vw!, ph = im ? Number(im.getAttribute('height')) : vh!;
    const air = EDGE_MM / (mm / vw!) - 0.15, x0 = Math.max(0, vx!) + air, x1 = Math.min(pw, vx! + vw!) - air, y0 = Math.max(0, vy!) + air, y1 = Math.min(ph, vy! + vh!) - air;
    for (const g of nameGroups(svg)) {
      const b = boxOf(g);
      assert.ok(b.x >= x0 && b.y >= y0 && b.x + b.w * (1 + WIDTH_SLACK) <= x1 && b.y + b.h <= y1,
        `${key} at ${mm} mm${cut ? ', its sides cut' : ''}: "${said(g)}" [${b.x.toFixed(0)}, ${(b.x + b.w).toFixed(0)}] x [${b.y.toFixed(0)}, ${(b.y + b.h).toFixed(0)}] inside [${x0.toFixed(0)}, ${x1.toFixed(0)}] x [${y0.toFixed(0)}, ${y1.toFixed(0)}]`);
      judged++;
    }
  }
  assert.ok(judged > 5000, `${judged} names judged`);
});

// (design lead's N3 remainder, 15 Dec 2026: lobule Fig. 1a's "Portal venule 9.1" stood beside the arteriole's tip, so the arteriole's leader read as ending on the venule's name; at the portal
//  tract the corner names stood on each other's points. A name's words keep WORDS_CLEAR of POINT_CLEAR of its lines from every point another name names, as its leader keeps POINT_CLEAR.)
test('no name\'s words stand at another name\'s point, over every talk (N3)', () => {
  let judged = 0;
  for (const key of KEYS) for (const mm of [80, 110]) {
    const svg = laid(key, mm), gs = nameGroups(svg).filter((g) => !isCaption(g));
    for (const g of gs) {
      const a = anchorOf(g), b = boxOf(g), rho = POINT_CLEAR * 1.25 * b.f;
      if (!a) continue;
      for (const o of gs) {
        const p = anchorOf(o);
        // (two readings that cannot both step off within two lines both stay, met: of two alike neither says less, clearNames)
        if (!p || o === g || Math.hypot(p[0] - a[0], p[1] - a[1]) < rho || (/\d/.test(said(g)) && /\d/.test(said(o)))) continue;
        const d = Math.hypot(Math.max(0, b.x - p[0], p[0] - b.x - b.w), Math.max(0, b.y - p[1], p[1] - b.y - b.h));
        assert.ok(d >= WORDS_CLEAR * rho - 0.2, `${key} at ${mm} mm: "${said(g)}" stands ${d.toFixed(1)} from the point of "${said(o)}"`);
        judged++;
      }
    }
  }
  assert.ok(judged > 1500, `${judged} pairs judged`);
});

// (design lead's N4, 15 Dec 2026: Sites Fig. 14 printed the left hepatic vein's "LHV" as an organ's caption (its halo and ink read as six capitals), at a caption's size with no leader, beside
//  the middle vein's point; "DIPS" printed twice on one stent, its mark and its reading)
test('a station\'s short capitals and a shunt\'s name are names, not organ captions: PRINT_NAME_PT, with a leader to their point (Sites Fig. 14, N4)', () => {
  let judged = 0;
  for (const key of KEYS) for (const mm of [80]) {
    const svg = laid(key, mm), unit = mm / Number(svg.getAttribute('viewBox')!.split(' ')[2]);
    for (const g of nameGroups(svg)) {
      if (!/^(?:[A-Z]{2,3}|TIPS|DIPS)\b/.test(said(g))) continue;
      const pt = (boxOf(g).f * unit) / PT;
      assert.ok(Math.abs(pt - PRINT_NAME_PT) < 0.05, `${key}: "${said(g)}" prints at ${pt.toFixed(2)} pt, a name's size`);
      judged++;
    }
  }
  assert.ok(judged > 150, `${judged} names judged`);
  const svg = laid('sites/cardiac', 80), lines = svg.children.filter((k) => k.tagName === 'line' && k.getAttribute('data-halo') == null);
  for (const vein of ['Right hepatic vein', 'Middle hepatic vein', 'LHV']) {
    const g = nameGroups(svg).find((n) => said(n) === vein);
    assert.ok(g, `${vein} is named once`);
    const a = anchorOf(g!)!, b = boxOf(g!), off = Math.hypot(Math.max(0, b.x - a[0], a[0] - b.x - b.w), Math.max(0, b.y - a[1], a[1] - b.y - b.h));
    const reach = lines.some((l) => [['x1', 'y1'], ['x2', 'y2']].some(([x, y]) => Math.hypot(Number(l.getAttribute(x!)) - a[0], Number(l.getAttribute(y!)) - a[1]) < 1.5));
    assert.ok(off <= 0.6 * b.h || reach, `${vein} stands on its own vein or has a leader that ends there`);
  }
});

test('one structure is named once in a figure: a name with no reading that another name of the figure already says is left off ("DIPS" twice on one stent, tips-complete Fig. 18, N4)', () => {
  let judged = 0;
  for (const key of KEYS) {
    const svg = laid(key, 90), gs = nameGroups(svg).filter((g) => !isCaption(g)).map(said);
    const lead = (w: string): string => w.split(/\s+/).filter((x, k, all) => all.slice(0, k + 1).every((y) => !/\d/.test(y))).join(' ').toLowerCase();
    gs.forEach((w, i) => {
      if (/\d/.test(w) || lead(w).length < 2) return;
      assert.ok(!gs.some((o, j) => j !== i && lead(o) === lead(w)), `${key}: "${w}" is said again by ${JSON.stringify(gs.filter((o, j) => j !== i && lead(o) === lead(w)))}`);
      judged++;
    });
  }
  assert.ok(judged > 200, `${judged} names judged`);
  for (const key of ['budd-chiari/shunt#2', 'tips-complete/dips#4']) assert.equal(nameGroups(laid(key, 90)).filter((g) => /^DIPS\b/.test(said(g))).length, 1, `${key}: one DIPS`);
});

// (design lead's N5 and the ruling of 15 Dec 2026: "Probe kPa tags print level, never turned, clear of the probe": the app turns the FibroScan's reading with the probe's body; on paper it
//  printed turned, struck through by the probe and cut, "28.3 kP": cause-treated Fig. 1, masld Figs. 6 and 9, ten-years Fig. 5, stiffness Figs. 3, 7 and 16, ncph Fig. 7)
test('every probe reading prints level on one line, its number and unit, PROBE_CLEAR off the probe\'s axis, inside its figure (N5)', () => {
  let judged = 0;
  for (const key of KEYS) {
    const turn = /transform="rotate\((-?[\d.]+) (-?[\d.]+) (-?[\d.]+)\)">[\d.]+<\/text>/.exec(FIGS[key]!);
    if (!/>kPa</.test(FIGS[key]!) || !turn) continue;
    for (const mm of [70, 110]) {
      const svg = laid(key, mm), g = nameGroups(svg).find((n) => /kPa/.test(said(n)));
      assert.ok(g, `${key}: the reading prints`);
      assert.match(said(g!), /^\d+(\.\d)? kPa$/, `${key}: "${said(g!)}" on one line`);
      assert.ok(!g!.children.some((t) => t.getAttribute('transform') != null), `${key}: level, never turned`);
      const th: number = (Number(turn[1]) * Math.PI) / 180, [ax, ay] = anchorOf(g!)!, b = boxOf(g!);
      // (every corner of the reading's box stands PROBE_CLEAR off the line of the probe's body through its screen)
      const offAxis = Math.min(...[[b.x, b.y], [b.x + b.w, b.y], [b.x, b.y + b.h], [b.x + b.w, b.y + b.h]].map(([x, y]) => Math.abs(-(x! - ax) * Math.sin(th) + (y! - ay) * Math.cos(th))));
      const side = new Set<number>([[b.x, b.y], [b.x + b.w, b.y], [b.x, b.y + b.h], [b.x + b.w, b.y + b.h]].map(([x, y]): number => Math.sign(-(x! - ax) * Math.sin(th) + (y! - ay) * Math.cos(th))));
      assert.ok(side.size === 1 && offAxis >= PROBE_CLEAR - 0.5, `${key} at ${mm} mm: the reading stands clear of the probe (${offAxis.toFixed(1)} off its axis)`);
      judged++;
    }
  }
  assert.ok(judged >= 30, `${judged} readings judged`);
});

// (fault 6 of the routing, 15 Dec 2026: the moving path (layNames when names move, after the lecture) grew names toward 8 pt and set a crowded figure's names smaller, down to 6 pt: a second
//  scale. It grows each name to the one type scale's size, a name PRINT_NAME_PT, an organ's caption PRINT_CAPTION_PT, and never sets one smaller.)
test('names that move on paper print on the one type scale too: PRINT_NAME_PT, organ captions PRINT_CAPTION_PT, at any print width, one figure per talk', () => {
  let judged = 0;
  const firsts = [...new Map(KEYS.map((k) => [k.split('/')[0], k] as const)).values()];
  for (const key of firsts) for (const mm of [70, 110]) {
    const svg = parse(FIGS[key]!), d = svg.ownerDocument, pic = new E('div', d), root = new E('div', d);
    pic.className = 'fig-pic'; pic.append(svg); root.append(pic);
    columnAll(root as unknown as Element);
    const unit = mm / Number(svg.getAttribute('viewBox')!.split(' ')[2]);
    layNames(svg as unknown as Element, mm);
    for (const g of nameGroups(svg)) {
      const runs = g.children.filter((t) => t.tagName === 'text' && t.getAttribute('transform') == null).flatMap((t) => (t.children.length ? t.children : [t]));
      const k = Number(/scale\(([\d.]+)\)/.exec(g.getAttribute('transform') ?? '')?.[1] ?? 1);
      for (const r of runs) {
        const pt = (Number(r.getAttribute('font-size') ?? r.parent?.getAttribute('font-size')) * k * unit) / PT;
        // (a name the screen set smaller than the scale's size is grown to it; one the screen set larger, at most GROW_MAX away, keeps its size and never shrinks)
        assert.ok(pt >= (isCaption(g) ? PRINT_CAPTION_PT : PRINT_NAME_PT) - 0.05 || (pt < PRINT_CAPTION_PT && k >= 2.99), `${key} at ${mm} mm: "${said(g)}" prints at ${pt.toFixed(2)} pt (k ${k}, ${r.getAttribute("font-size")})`);
        judged++;
      }
    }
  }
  assert.ok(judged > 200, `${judged} runs judged`);
});

// (design lead's N6, 15 Dec 2026: "a structure common to all panels of one view is named once, on the first panel; a structure drawn only in panel b or c is named there". Lobule Fig. 19
//  draws three views (the classic lobule, the acinus, the portal lobule) and printed b and c with no names: their "Central vein" and "Portal tract" were taken for panel a's)
test('group panels: a later panel of the same view leaves panel a\'s names off; a panel of another view keeps its own (N6)', () => {
  const group = (keys: string[]): E[] => {
    const d = new D(), root = new E('div', d), svgs = keys.map((k) => parse(FIGS[k]!));
    for (const svg of svgs) { const p = new E('div', d); p.className = 'fig-pic gp'; p.append(svg); root.append(p); }
    columnAll(root as unknown as Element, PRINT_STAY);
    return svgs;
  };
  const views = group(['lobule/units', 'lobule/units#2', 'lobule/units#3']).map((s) => nameGroups(s).map(said).sort());
  for (const [i, v] of views.entries()) assert.deepEqual(v, ['Central vein', 'Portal tract'], `lobule Fig. 19 panel ${'abc'[i]} names its own view`);
  const same = group(['two-inflows/clot', 'two-inflows/clot#2']).map((s) => nameGroups(s).map(said));
  assert.ok(same[0]!.includes('Hepatic artery') && !same[1]!.includes('Hepatic artery') && !same[1]!.includes('KIDNEY'), `one view: named once, on panel a (${JSON.stringify(same)})`);
});

// (design lead's N7, 15 Dec 2026: a 3 px pink mark beside a name, lobule Fig. 20b: a name the type scale set over the point its leader named kept its leader, now a stub a few units long,
//  printed 0.2 mm wide over its halo with round caps: a dot of ink. The cut words, "SPACE OF DISSE", "flow rev", "Portal tract", are the inside-the-box rule above.)
test('no printed leader is a stub: a name standing at its point keeps no leader, over every talk (N7)', () => {
  let judged = 0;
  for (const key of KEYS) for (const mm of [70, 110]) {
    const svg = laid(key, mm), f = Math.min(...nameGroups(svg).map((g) => boxOf(g).h), Infinity), boxes = nameGroups(svg).map(boxOf);
    // (a name's leader is a line that runs from the point the name names, its anchor: a figure's own drawn marks, a thrombus's strokes of 11 units, are not leaders and are not judged here)
    const points = nameGroups(svg).flatMap((g) => { const a = anchorOf(g); return a ? [a] : []; });
    const atPoint = (x: number, y: number): boolean => points.some((p) => Math.hypot(p[0] - x, p[1] - y) <= 1.5);
    for (const l of svg.children.filter((k) => k.tagName === 'line' && k.getAttribute('data-halo') == null && (atPoint(Number(k.getAttribute('x1')), Number(k.getAttribute('y1'))) || atPoint(Number(k.getAttribute('x2')), Number(k.getAttribute('y2')))))) {
      const len = Math.hypot(Number(l.getAttribute('x2')) - Number(l.getAttribute('x1')), Number(l.getAttribute('y2')) - Number(l.getAttribute('y1')));
      assert.ok(len >= STUB * f - 0.5, `${key} at ${mm} mm: a leader ${len.toFixed(1)} long`);
      judged++;
    }
  }
  assert.ok(judged > 500, `${judged} leaders judged`);
});
