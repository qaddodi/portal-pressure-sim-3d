// A printed figure's names come out the same whatever browser drew the screen they were read from (owner's capture, 14 Dec 2026, The portal circulation Fig. 1 printed on his device:
// "ortal vei n", "Left gast ri c vein", "Inferior mesent eri c vein", a lone "P" on the leader line, wide gaps before "mmHg"; the same page drawn in Chromium printed the names whole).
// The capture reads a word one letter at a time wherever its canvas would set the word at another width than the browser did (Safari, tracked captions, tabular figures:
// ui/capture/capture-dom.ts). The rule pinned here, for every name of every figure: on paper a name's line is ONE text, set by the printing browser from the line's left; no word, number
// or unit after the first carries an x of its own (figures/names-dom.ts oneTextPerLine), no word is split across texts (figures/svg.ts wordRuns), and a number and its unit are one
// space apart in that text. Node only: figureSvg's SVG is read into a small element tree and laid as the notes lay it (columnAll, then layNames).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { figureSvg } from '../src/ui/deck/figures/svg.ts';
import { PRINT_CAPTION_PT, PRINT_NAME_PT } from '../src/ui/deck/figures/grow.ts';
import { columnAll, layNames, PRINT_STAY, POINT_CLEAR, LEAD_NEED, STUB, CLEAR_LINES, FAR_LINES, LEAVE_LINES } from '../src/ui/deck/figures/names-dom.ts';
import { readFileSync } from 'node:fs';
import type { Item } from '../src/ui/shell/figure-image.ts';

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
/** figureSvg's own SVG (well formed, no comments) read into the tree names-dom works on. */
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

// --- the screen as each browser's capture reads it ---------------------------------------------------------------------------------------------------------------------------------
type Look = { font: string; fill: string };
const NAME: Look = { font: 'normal 600 13.6px Inter, sans-serif', fill: '#8a1c4a' }, VALUE: Look = { font: 'normal 700 20.8px Inter, sans-serif', fill: '#8a1c4a' };
const CAP: Look = { font: 'normal 600 12px Inter, sans-serif', fill: '#555' };
const HALO = { halo: 'rgba(255, 255, 255, 0.9)', haloW: 3 };
const sizeOf = (l: Look): number => Number(/([\d.]+)px/.exec(l.font)![1]);
/** One element of a label, as the capture emits it: every halo first, then every letter's ink (capture-dom.ts emit). `apart`: one letter at a time, as Safari's capture reads it; else a
 *  word at a time, as Chromium's. `ls`: the element's tracking (a caption's). The screen font's advance is 0.6 of the size a letter, its space 0.28. */
function element(said: string, x0: number, y: number, look: Look, apart: boolean, ls = 0): Item[] {
  const size = sizeOf(look), adv = 0.6 * size + ls, sp = 0.28 * size + ls, pieces: { t: string; x: number; w: number; wb?: boolean }[] = [];
  let x = x0;
  for (const word of said.split(' ')) {
    if (apart || ls) [...word].forEach((c, k) => { pieces.push({ t: c, x, w: adv, wb: k === 0 }); x += adv; });
    else { pieces.push({ t: word, x, w: adv * word.length }); x += adv * word.length; }
    x += sp;
  }
  const one = (p: (typeof pieces)[number], halo: boolean): Item => ({ k: 'text', text: p.t, x: p.x, y, w: p.w, font: look.font, fill: halo ? 'rgba(0,0,0,0)' : look.fill,
    halo: halo ? HALO.halo : '', haloW: halo ? HALO.haloW : 0, spacing: ls && (apart || ls) ? ls : 0, rot: 0, alpha: 1, ...(p.wb === undefined ? {} : { wb: p.wb }) });
  return [...pieces.map((p) => one(p, true)), ...pieces.map((p) => one(p, false))];
}
const endOf = (said: string, x0: number, look: Look, ls = 0): number =>
  x0 + said.replace(/ /g, '').length * (0.6 * sizeOf(look) + ls) + (said.split(' ').length - 1) * (0.28 * sizeOf(look) + ls);
/** A vessel's label (name, value, unit, as the app sets it: the value larger) with its leader and dot, and an organ caption in tracked capitals. */
function screen(apart: boolean): Item[] {
  const label = (name: string, value: string, x: number, y: number): Item[] => {
    const vx = endOf(name, x, NAME) + 0.3 * 13.6, ux = endOf(value, vx, VALUE) + 0.3 * 13.6;
    return [{ k: 'line', x1: x - 60, y1: y + 30, x2: x - 2, y2: y, w: 1, color: '#8a1c4a', alpha: 1 }, { k: 'box', x: x - 63, y: y + 27, w: 6, h: 6, r: 3, fill: '#8a1c4a', bw: 0, bc: '', alpha: 1 },
      ...element(name, x, y, NAME, apart), ...element(value, vx, y, VALUE, apart), ...element('mmHg', ux, y, NAME, apart)];
  };
  return [...label('Portal vein', '9.7', 200, 120), ...label('Left gastric vein', '10.4', 420, 260), ...label('Inferior mesenteric vein', '11.2', 300, 420),
    ...element('STOMACH', 600, 60, CAP, apart, 2.4), ...element('RIGHT ATRIUM', 600, 200, CAP, apart, 2.4)];
}

/** The figure as the notes print it: read from the capture, laid as a figure of `mm` mm. */
function printed(apart: boolean, mm = 120): E {
  const svg = parse(figureSvg({ stage: { x: 0, y: 0, w: 818, h: 560 }, picture: 'data:,', items: screen(apart), label: 'x' }));
  const d = svg.ownerDocument, pic = new E('div', d), root = new E('div', d);
  pic.className = 'fig-pic';
  pic.append(svg);
  root.append(pic);
  columnAll(root as unknown as Element);
  layNames(svg as unknown as Element, mm);
  return svg;
}
const nameGroups = (svg: E): E[] => svg.children.filter((g) => g.getAttribute('data-name') != null);
/** Each printed name as its ink texts say it, line after line (a name may be set in two lines: its words, then its value and unit). */
const linesOf = (svg: E): string[] => nameGroups(svg).map((g) => g.children.filter((t) => t.tagName === 'text' && !t.children.some((r) => r.getAttribute('stroke') != null))
  .map((t) => deep(t)).join(' '));

test('a name prints the same words whether the screen was read a word or a letter at a time: whole words, one space apart, numbers whole', () => {
  const safari = linesOf(printed(true)), chromium = linesOf(printed(false));
  assert.deepEqual(safari, chromium, 'the same lines from both captures');
  for (const want of ['Portal vein 10 mmHg', 'Left gastric vein 10 mmHg', 'Inferior mesenteric vein 11 mmHg', 'STOMACH']) {
    assert.ok(safari.includes(want), `"${want}" printed whole: ${JSON.stringify(safari)}`);
  }
});

test('every line of every printed name is one text: no run after its first carries an x, no word is split across runs, a number and its unit one space apart in it', () => {
  for (const apart of [true, false]) {
    for (const mm of [60, 120]) {
      const svg = printed(apart, mm), at = `${apart ? 'letter' : 'word'} capture, ${mm} mm`;
      for (const g of nameGroups(svg)) {
        const texts = g.children.filter((t) => t.tagName === 'text');
        assert.ok(texts.length > 0, `${at}: a name keeps its texts`);
        // (a halo line and an ink line for each line of the name: the halo under the letters)
        const ys = new Set(texts.map((t) => t.getAttribute('y')));
        assert.equal(texts.length, 2 * ys.size, `${at}: one halo and one ink text a line (${texts.map(deep).join(' | ')})`);
        for (const t of texts) {
          assert.ok(t.getAttribute('x') != null, `${at}: the line starts at its own left`);
          const runs = t.children;
          assert.ok(runs.length > 0 && runs.every((r) => r.tagName === 'tspan'), `${at}: its words are runs of the one text`);
          for (const r of runs) {
            assert.equal(r.getAttribute('x'), null, `${at}: "${deep(r)}" sets no x of its own`);
            assert.equal(r.getAttribute('y'), null);
          }
          const said = deep(t);
          assert.ok(!/\s{2}/.test(said) && said === said.trim(), `${at}: one space between words in "${said}"`);
          // (no run is a lone letter of a longer word: "P" | "ortal")
          runs.forEach((r, k) => {
            const w = deep(r).trim();
            if (k + 1 < runs.length && w.length === 1 && /\p{L}/u.test(w)) assert.ok(deep(runs[k + 1]!).startsWith(' '), `${at}: "${w}" is not a word's first letter cut off`);
          });
          if (/\d/.test(said)) assert.match(said, /\d mmHg$/, `${at}: the unit follows its number by one space in "${said}"`);
        }
      }
    }
  }
});

test('a tracked caption read letter by letter prints as one word with its tracking', () => {
  const svg = printed(true), cap = nameGroups(svg).find((g) => deep(g).includes('STOMACH'));
  assert.ok(cap, 'the caption stands');
  const ink = cap!.children.filter((t) => t.tagName === 'text').at(-1)!;
  assert.equal(ink.children.length, 1, 'one run');
  assert.equal(deep(ink), 'STOMACH');
  assert.equal(ink.children[0]!.getAttribute('letter-spacing'), '2.4', 'set with its tracking');
});

test('two words the screen set touching are never fused on paper: a name and its reading, or two names side by side, keep a space; a sign keeps its mark (review, 14 Dec 2026: "Azygos11.6", "Bile ductuleHepatic arteriole")', () => {
  for (const apart of [true, false]) {
    for (const gapEm of [0.08, 0, -0.04]) {
      const g = gapEm * 13.6, nx = 200, vx = endOf('Azygos', nx, NAME) + g, ux = endOf('11.6', vx, VALUE) + 0.3 * 13.6;
      const bx = endOf('Bile ductule', 300, NAME) + g, px = endOf('+763', 500, VALUE) + g;
      const items: Item[] = [...element('Azygos', nx, 120, NAME, apart), ...element('11.6', vx, 120, VALUE, apart), ...element('mmHg', ux, 120, NAME, apart),
        ...element('Bile ductule', 300, 300, NAME, apart), ...element('Hepatic arteriole', bx, 300, NAME, apart),
        ...element('Sinusoids', 500, 420, NAME, apart), ...element('+763', endOf('Sinusoids', 500, NAME) + 0.3 * 13.6, 420, VALUE, apart), ...element('%', px + endOf('Sinusoids', 500, NAME) + 0.3 * 13.6 - 500, 420, VALUE, apart)];
      const svg = parse(figureSvg({ stage: { x: 0, y: 0, w: 818, h: 560 }, picture: 'data:,', items, label: 'x' }));
      const d = svg.ownerDocument, pic = new E('div', d), root = new E('div', d);
      pic.className = 'fig-pic'; pic.append(svg); root.append(pic);
      columnAll(root as unknown as Element);
      layNames(svg as unknown as Element, 120);
      const said = linesOf(svg).join(' | ').replace(/\s+/g, ' ');
      const how = `${apart ? 'letters' : 'words'} at ${gapEm} em: ${said}`;
      assert.match(said, /Azygos \d/, `the name and its reading keep a space (${how})`);
      assert.match(said, /Bile ductule Hepatic arteriole|Bile ductule \| Hepatic arteriole|Hepatic arteriole \| Bile ductule/, `two names side by side keep a space (${how})`);
      assert.match(said, /\+763%/, `a sign keeps its mark (${how})`);
      assert.doesNotMatch(said, /[a-z][A-Z0-9]{2}|[a-z]\d/, `no word runs into the next (${how})`);
    }
  }
});

// --- real captures: the Lobule and Sites figures as the render at 39805c89f captured them (design lead, 14 Dec 2026: random figures passed while the real page failed) -------------
const CAPTURES = ['lobule-schisto-stain', 'lobule-fig7', 'lobule-fig4', 'lobule-cirr', 'sites-sin', 'sites-postsin'];
const captured = (name: string): { svg: E; root: E } => {
  const svg = parse(readFileSync(new URL(`./fixtures/notes-captures/${name}.svg`, import.meta.url), 'utf8'));
  const d = svg.ownerDocument, pic = new E('div', d), root = new E('div', d);
  pic.className = 'fig-pic'; pic.append(svg); root.append(pic);
  return { svg, root };
};
type Box = { x: number; y: number; w: number; h: number };
const standsAt = (g: E): Box => {
  const [bx, by, w, h] = g.getAttribute('data-name')!.split(' ').map(Number) as [number, number, number, number];
  const m = /translate\(([-\d.]+) ([-\d.]+)\) scale\(([\d.]+)\)/.exec(g.getAttribute('transform') ?? '');
  const k = m ? Number(m[3]) : 1, cx = m ? Number(m[1]) : bx + w / 2, cy = m ? Number(m[2]) : by + h / 2;
  return { x: cx - (w * k) / 2, y: cy - (h * k) / 2, w: w * k, h: h * k };
};
const leaderEnds = (svg: E): { el: E; ends: [number, number][] }[] => svg.children.filter((k) => k.tagName === 'line' && k.getAttribute('data-halo') == null)
  .map((el) => ({ el, ends: [[Number(el.getAttribute('x1')), Number(el.getAttribute('y1'))], [Number(el.getAttribute('x2')), Number(el.getAttribute('y2'))]] as [number, number][] }));
const anchorOf = (g: E): [number, number] | null => { const a = g.getAttribute('data-anchor'); return a ? a.split(' ').map(Number) as [number, number] : null; };
/** Every leader of the printed figure seen on paper: at least 0.2 mm wide, nearly opaque, its ink at full strength, over a paper halo of the same run just under it. */
function seenAll(svg: E, mm: number, where: string): number {
  const unit = mm / Number(svg.getAttribute('viewBox')!.split(' ')[2]);
  let n = 0;
  for (const { el } of leaderEnds(svg)) {
    assert.ok(Number(el.getAttribute('stroke-width')) * unit >= 0.2 - 0.01, `${where}: a leader at least 0.2 mm wide on paper`);
    assert.ok(Number(el.getAttribute('opacity') ?? 1) >= 0.9, `${where}: nearly opaque`);
    assert.doesNotMatch(el.getAttribute('stroke') ?? '', /rgba\([^)]*,\s*0?\.\d+\s*\)/, `${where}: its ink at full strength`);
    const halo = svg.children[svg.children.indexOf(el) - 1]!;
    assert.equal(halo.getAttribute('data-halo'), '', `${where}: over a paper halo`);
    assert.equal(['x1', 'y1', 'x2', 'y2'].map((a) => halo.getAttribute(a)).join(), ['x1', 'y1', 'x2', 'y2'].map((a) => el.getAttribute(a)).join(), `${where}: the halo runs under it`);
    n++;
  }
  return n;
}

// (and the render at 6b1eeecc4: the drop lens with a zero drop, organ captions, a turned catheter reading)
const TYPE_CAPTURES = [...CAPTURES, 'prehepatic-drop', 'prehepatic-liver', 'circuit-ohm', 'treatment-target', 'treatment-prop', 'hyperdynamic-forward'];
const PT = 25.4 / 72;
const gap = (a: Box, b: Box): number => Math.hypot(Math.max(0, a.x - b.x - b.w, b.x - a.x - a.w), Math.max(0, a.y - b.y - b.h, b.y - a.y - a.h));
const cross = (a: number[], b: number[], c: number[], d: number[]): boolean => {
  const o = (p: number[], q: number[], r: number[]): number => (q[0]! - p[0]!) * (r[1]! - p[1]!) - (q[1]! - p[1]!) * (r[0]! - p[0]!);
  return o(a, b, c) * o(a, b, d) < -1e-6 && o(c, d, a) * o(c, d, b) < -1e-6;
};
const isCaption = (g: E): boolean => /^[A-Z]{4,}( [A-Z]+)*$/.test(deep(g.children.find((t) => t.tagName === 'text' && !t.children.some((r) => r.getAttribute('stroke') != null)) ?? g).trim());

test('every printed figure is set on one type scale (design lead, 15 Dec 2026): every name and value PRINT_NAME_PT, every caption PRINT_CAPTION_PT, whatever the print width; no name grown or shrunk; a name that met another slid at most two lines along its leader or left off; no two leaders cross; no zero drop', () => {
  let judged = 0;
  for (const name of TYPE_CAPTURES) for (const mm of [70, 90, 110, 160]) {
    const { svg, root } = captured(name);
    const before = new Map(nameGroups(svg).map((g) => [g, g.getAttribute('data-name')!] as const));
    const crossedBefore = new Set<string>();
    const lines0 = leaderEnds(svg);
    lines0.forEach((a, i) => lines0.forEach((b, j) => { if (j > i && cross(a.ends[0]!, a.ends[1]!, b.ends[0]!, b.ends[1]!)) crossedBefore.add(`${a.ends} ${b.ends}`); }));
    columnAll(root as unknown as Element, PRINT_STAY);
    layNames(svg as unknown as Element, mm, undefined, undefined, '', PRINT_STAY);
    const where = `${name} at ${mm} mm`, unit = mm / Number(svg.getAttribute('viewBox')!.split(' ')[2]);
    const sizes = new Set<number>();
    for (const g of nameGroups(svg)) {
      // (judged on the printed figure, not on source text)
      assert.ok(!/scale/.test(g.getAttribute('transform') ?? ''), `${where}: "${deep(g).slice(0, 30)}" is not grown or shrunk`);
      const runs = g.children.filter((t) => t.tagName === 'text').flatMap((t) => (t.children.length ? t.children : [t]));
      for (const r of runs) {
        const pt = (Number(r.getAttribute('font-size')) * unit) / PT;
        assert.ok(pt >= PRINT_CAPTION_PT - 0.02 && pt <= PRINT_NAME_PT + 0.2, `${where}: "${deep(r)}" prints at ${pt.toFixed(2)} pt`);
        if (!isCaption(g)) sizes.add(Math.round(pt * 100) / 100);
      }
      for (const t of g.children.filter((t) => t.tagName === 'text' && !t.children.some((r) => r.getAttribute('stroke') != null))) {
        assert.ok(!/(^|\s)[+\u2212-]?0(\.0)?\s*(mmHg\s*)?(drop|above|below|vs)\b/.test(deep(t)), `${where}: no zero change prints ("${deep(t)}")`);
      }
      // (where it stands: within CLEAR_LINES of its lines of where the app set it; where the figure has no clear place that near (names the type scale made wider than the room round a crowded point
      // has), at the nearest clear one, never past FAR_LINES, with a leader that runs from its point to it: a name is moved off its place, not left off (owner, 15 Dec 2026: "every element"))
      const [bx, by, bw, bh] = before.get(g)!.split(' ').map(Number) as [number, number, number, number], b = standsAt(g), f = Number(g.getAttribute('data-name')!.split(' ')[4]);
      const away = gap(b, { x: bx, y: by, w: bw, h: bh }) / (1.25 * f);
      assert.ok(away <= Math.max(FAR_LINES, LEAVE_LINES) + 0.02, `${where}: "${deep(g).slice(0, 30)}" stands within ${LEAVE_LINES} lines of where the app set it (${away.toFixed(1)})`);
      if (away > CLEAR_LINES + 0.02) {
        const a = anchorOf(g)!, led = leaderEnds(svg).some((l) => l.ends.some(([x, y]) => Math.hypot(x - a[0], y - a[1]) < 1.5) && l.ends.some(([x, y]) => gap({ x, y, w: 0, h: 0 }, b) < 1.5));
        // (or stands at its point, where a leader would print as a stub: a name brought home to the structure it names, names-dom.ts homeOne)
        const home = gap({ x: a[0], y: a[1], w: 0, h: 0 }, b) < 0.5 * 1.25 * f;
        // (or was set again round its own point because the app stood it nearer another name's point than its own, names-dom.ts ownPlace: now half as near its point, within two lines of it)
        const was = gap({ x: a[0], y: a[1], w: 0, h: 0 }, { x: bx, y: by, w: bw, h: bh }), now = gap({ x: a[0], y: a[1], w: 0, h: 0 }, b);
        const own = now <= 0.5 * was && now <= 2 * 1.25 * f;
        assert.ok(led || home || own, `${where}: "${deep(g).slice(0, 30)}" stands ${away.toFixed(1)} lines from where the app set it, with a leader from its point`);
      }
      judged++;
    }
    assert.ok(sizes.size <= 1, `${where}: every name in the figure prints at one size (${[...sizes]})`);
    // (no two names left meeting, and no two leaders crossing that the app did not draw crossing)
    const gs = nameGroups(svg), bs = gs.map(standsAt);
    for (let i = 0; i < bs.length; i++) for (let j = i + 1; j < bs.length; j++) {
      const a = bs[i]!, o = bs[j]!;
      assert.ok(!(a.x < o.x + o.w && o.x < a.x + a.w && a.y < o.y + o.h && o.y < a.y + a.h), `${where}: "${deep(gs[i]!).slice(0, 20)}" and "${deep(gs[j]!).slice(0, 20)}" do not overlap`);
    }
    const ls = leaderEnds(svg);
    ls.forEach((a, i) => ls.forEach((b, j) => {
      if (j > i && !crossedBefore.has(`${a.ends} ${b.ends}`) && !crossedBefore.has(`${b.ends} ${a.ends}`)) assert.ok(!cross(a.ends[0]!, a.ends[1]!, b.ends[0]!, b.ends[1]!), `${where}: two leaders cross`);
    }));
    seenAll(svg, mm, where);
  }
  assert.ok(judged > 300, `${judged} names judged`);
});

test('every printed name stands on the point it names or has a leader that ends there (design lead\'s N1, 15 Dec 2026): a name off its anchor with no leader of its own takes one', () => {
  let led = 0, judged = 0;
  for (const name of TYPE_CAPTURES) for (const mm of [70, 110]) {
    const { svg, root } = captured(name);
    columnAll(root as unknown as Element, PRINT_STAY);
    layNames(svg as unknown as Element, mm, undefined, undefined, '', PRINT_STAY);
    const lines = leaderEnds(svg);
    for (const g of nameGroups(svg)) {
      const a = anchorOf(g);
      if (!a || isCaption(g)) continue;
      const b = standsAt(g), off = Math.hypot(Math.max(0, b.x - a[0], a[0] - b.x - b.w), Math.max(0, b.y - a[1], a[1] - b.y - b.h));
      judged++;
      if (off <= 0.6 * b.h) continue;
      const reach = lines.filter((l) => l.ends.some(([x, y]) => Math.hypot(x - a[0], y - a[1]) < 1.5) && l.ends.some(([x, y]) => x >= b.x - 2 && x <= b.x + b.w + 2 && y >= b.y - 2 && y <= b.y + b.h + 2));
      assert.ok(reach.length >= 1, `${name} at ${mm} mm: "${deep(g).slice(0, 30)}" stands ${off.toFixed(0)} off what it names and has a leader to it`);
      led++;
    }
  }
  assert.ok(judged > 60 && led > 20, `${judged} names judged, ${led} on a leader`);
});

test('one label\'s texts are one name however far apart the screen set them: a station\'s change chip a gap past its value prints with its name (bleed-72h Fig. 5 at 6b1eeecc4)', () => {
  const lab = { x: 300, y: 120 }, t = (text: string, x: number, look: Look, w: number): Item => ({ k: 'text', text, x, y: 120, w, font: look.font, fill: look.fill, halo: '', haloW: 0, spacing: 0, rot: 0, alpha: 1, lab });
  const items: Item[] = [t('Portal vein', 20, NAME, 72), t('19', 96, VALUE, 24), t('+9 vs healthy', 144, NAME, 90)];
  const svg = parse(figureSvg({ stage: { x: 0, y: 0, w: 818, h: 560 }, picture: 'data:,', items, label: 'x' }));
  const gs = nameGroups(svg);
  assert.equal(gs.length, 1, 'one name');
  assert.ok(/Portal vein.*19.*\+9 vs healthy/.test(deep(gs[0]!)), 'its chip with it');
});

test('on the type scale a name the page\'s words mention is never left off to clear another (design lead, 15 Dec 2026)', () => {
  let kept = 0;
  for (const name of TYPE_CAPTURES) {
    const { svg, root } = captured(name);
    const words = nameGroups(svg).flatMap((g) => g.children.filter((t) => t.tagName === 'text').map((t) => t.textContent ?? '')).join(' ');
    columnAll(root as unknown as Element, PRINT_STAY);
    // (a name is mentioned by its words of three letters or more: a zone's numeral is not)
    const worded = (): string[] => nameGroups(svg).map((g) => deep(g)).filter((w) => /[A-Za-z]{3}/.test(w));
    const n = worded();
    layNames(svg as unknown as Element, 70, undefined, undefined, words, PRINT_STAY);
    assert.equal(worded().length, n.length, `${name}: every mentioned name stays`);
    kept += n.length;
  }
  assert.ok(kept > 40, `${kept} names kept`);
});

test('the real Lobule and Sites captures, where names move (once the anchors are trusted): a name that moves has a leader from its anchor to where it now stands, and no other leader is left at that anchor', () => {
  let moved = 0;
  for (const name of CAPTURES) for (const mm of [70, 110]) {
    const { svg, root } = captured(name);
    const before = new Map(nameGroups(svg).map((g) => [g, g.getAttribute('data-name')!] as const));
    columnAll(root as unknown as Element);
    layNames(svg as unknown as Element, mm);
    const where = `${name} at ${mm} mm`, lines = leaderEnds(svg);
    for (const g of nameGroups(svg)) {
      const a = anchorOf(g), at = before.get(g), b = standsAt(g);
      if (!a || !at) continue;
      const [bx, by, bw, bh] = at.split(' ').map(Number) as [number, number, number, number];
      if (Math.hypot(b.x + b.w / 2 - (bx + bw / 2), b.y + b.h / 2 - (by + bh / 2)) < bh) continue;
      // (a name that stands at its point, within STUB of its heights, needs no leader: it would print a stub, names-dom.ts STUB; "HEPATOCYTE" at 8 pt, Lobule Fig. 20 at 70 mm)
      if (gap({ x: a[0], y: a[1], w: 0, h: 0 }, b) < STUB * b.h) continue;
      const atAnchor = lines.filter((l) => l.ends.some(([x, y]) => Math.hypot(x - a[0], y - a[1]) < 1.5));
      const reaching = atAnchor.filter((l) => l.ends.some(([x, y]) => x >= b.x - 1 && x <= b.x + b.w + 1 && y >= b.y - 1 && y <= b.y + b.h + 1));
      assert.equal(reaching.length, 1, `${where}: "${deep(g).slice(0, 30)}" moved, and one leader runs from its anchor (${a}) to it (${JSON.stringify(b)})`);
      assert.equal(atAnchor.length, 1, `${where}: no other leader is left at its anchor`);
      moved++;
    }
    seenAll(svg, mm, where);
  }
  assert.ok(moved > 10, `${moved} moved names judged`);
});

test('a tracked two-word caption prints its words one space apart whatever gap the screen set between them (hvpg Fig. 11, 15 Dec: "RIGHTATRIUM")', () => {
  const svg = parse(figureSvg({ stage: { x: 0, y: 0, w: 818, h: 560 }, picture: 'data:,', items: screen(true), label: 'x' }));
  const d = svg.ownerDocument, pic = new E('div', d), root = new E('div', d);
  pic.className = 'fig-pic';
  pic.append(svg);
  root.append(pic);
  columnAll(root as unknown as Element);
  layNames(svg as unknown as Element, 120);
  assert.ok(linesOf(svg).includes('RIGHT ATRIUM'), JSON.stringify(linesOf(svg)));
});

test('every letter the capture reads one at a time says whether it begins a word (capture-dom.ts), the printed words never depend on x', () => {
  const src = readFileSync(new URL('../src/ui/capture/capture-dom.ts', import.meta.url), 'utf8');
  assert.match(src, /let at = w\.index, first = true;/, 'the capture tracks a word\'s first letter');
  assert.match(src, /wb: first,/, 'and writes it on the letter it emits');
});

// (design lead's N3, 15 Dec 2026, the render at 6b1eeecc4: Lobule Fig. 5's "Portal venule 22.7" leader grazed the arteriole's disc and read as the arteriole's; at the portal tract the four
//  names stacked and their leaders ran past each other's points. On paper a name's leader keeps POINT_CLEAR of its lines from any point another name names, and no name stands on one: it steps
//  off within two lines, else of the two the one that says less (no reading beside a reading) and is not mentioned is left off; two alike both stay.)
test('no printed leader runs past another name\'s point and no name stands on one (design lead\'s N3)', () => {
  let judged = 0;
  for (const name of [...TYPE_CAPTURES, 'lobule-schisto', 'where-resistance-a1']) for (const mm of [70, 110]) {
    const { svg, root } = captured(name);
    columnAll(root as unknown as Element, PRINT_STAY);
    layNames(svg as unknown as Element, mm, undefined, undefined, '', PRINT_STAY);
    const gs = nameGroups(svg).filter((g) => !isCaption(g));
    for (const g of gs) {
      const a = anchorOf(g);
      if (!a) continue;
      const b = standsAt(g), f = Number(g.getAttribute('data-name')!.split(' ')[4]), rho = POINT_CLEAR * 1.25 * f, e = [Math.max(b.x, Math.min(b.x + b.w, a[0])), Math.max(b.y, Math.min(b.y + b.h, a[1]))] as const;
      const led = Math.hypot(e[0] - a[0], e[1] - a[1]) > LEAD_NEED * b.h;
      for (const o of gs) {
        const p = anchorOf(o);
        if (!p || o === g || Math.hypot(p[0] - a[0], p[1] - a[1]) < rho) continue;
        judged++;
        assert.ok(!(p[0] > b.x && p[0] < b.x + b.w && p[1] > b.y && p[1] < b.y + b.h), `${name} at ${mm} mm: "${deep(g).slice(0, 24)}" stands on the point of "${deep(o).slice(0, 24)}"`);
        const dx: number = e[0] - a[0], dy: number = e[1] - a[1], t: number = Math.max(0, Math.min(1, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / (dx * dx + dy * dy || 1)));
        assert.ok(!led || Math.hypot(a[0] + dx * t - p[0], a[1] + dy * t - p[1]) >= rho, `${name} at ${mm} mm: "${deep(g).slice(0, 24)}"'s leader runs past the point of "${deep(o).slice(0, 24)}"`);
      }
    }
  }
  assert.ok(judged > 200, `${judged} pairs judged`);
});
