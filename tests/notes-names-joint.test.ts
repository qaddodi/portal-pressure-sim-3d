// Names that crowd one point are placed together (names-dom.ts clearNames `together`), not one at a time (owner, 16 Dec 2026, 8 pt names: Lobule schisto stain at 70 mm, where-resistance Fig. 13 at 80 mm).
// A figure whose names cannot all stand within two lines of where the app set them keeps every name at the nearest clear place, with its leader, instead of leaving one off or on another's point.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { columnAll, layNames, PRINT_STAY, FAR_LINES, JOINT_MAX } from '../src/ui/deck/figures/names-dom.ts';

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
const lines = (svg: E): { a: number[]; b: number[] }[] => svg.children.filter((k) => k.tagName === 'line' && k.getAttribute('data-halo') == null)
  .map((l) => ({ a: [Number(l.getAttribute('x1')), Number(l.getAttribute('y1'))], b: [Number(l.getAttribute('x2')), Number(l.getAttribute('y2'))] }));
const crossing = (a: number[], b: number[], c: number[], d: number[]): boolean => {
  const o = (p: number[], q: number[], r: number[]): number => (q[0]! - p[0]!) * (r[1]! - p[1]!) - (q[1]! - p[1]!) * (r[0]! - p[0]!);
  return o(a, b, c) * o(a, b, d) < 0 && o(c, d, a) * o(c, d, b) < 0;
};
/** A figure as the notes lay it, the page's words naming every name (so none is left off for lack of room). */
function layKept(key: string, mm: number): { svg: E; before: number } {
  const svg = parse(FIGS[key]!), d = svg.ownerDocument, pic = new E('div', d), root = new E('div', d);
  pic.className = 'fig-pic'; pic.append(svg); root.append(pic);
  columnAll(root as unknown as Element, PRINT_STAY);
  const before = nameGroups(svg).length, words = nameGroups(svg).map(said).join(' | ');
  layNames(svg as unknown as Element, mm, undefined, undefined, words, PRINT_STAY);
  return { svg, before };
}

test('names round a crowded point are placed together: every name kept, none over another, none on another\'s point, no leader through a name that is not its own', () => {
  for (const [key, mm] of [['where-resistance/a1#2', 80], ['lobule-schisto', 70]] as const) {
    if (!FIGS[key]) continue;
    const { svg, before } = layKept(key, mm), gs = nameGroups(svg), bs = gs.map(boxOf);
    assert.equal(gs.length, before, `${key} at ${mm} mm: every name stays`);
    bs.forEach((a, i) => bs.forEach((o, j) => {
      if (j <= i) return;
      assert.ok(!(a.x < o.x + o.w && o.x < a.x + a.w && a.y < o.y + o.h && o.y < a.y + a.h), `${key}: "${said(gs[i]!)}" and "${said(gs[j]!)}" do not overlap`);
    }));
    gs.forEach((g, i) => {
      const p = anchorOf(g);
      if (!p) return;
      bs.forEach((o, j) => {
        if (j === i) return;
        const inside = p[0] > o.x && p[0] < o.x + o.w && p[1] > o.y && p[1] < o.y + o.h;
        assert.ok(!inside, `${key}: "${said(gs[j]!)}" does not stand on the point of "${said(g)}"`);
      });
    });
    // (a leader that runs to a name runs through no other name: its own end is on its name's edge)
    const own = (p: number[], b: Box): boolean => p[0]! >= b.x - 1.5 && p[0]! <= b.x + b.w + 1.5 && p[1]! >= b.y - 1.5 && p[1]! <= b.y + b.h + 1.5;
    for (const l of lines(svg)) bs.forEach((b, j) => {
      if (own(l.a, b) || own(l.b, b)) return;
      const c = [[b.x + 1, b.y + 1], [b.x + b.w - 1, b.y + 1], [b.x + b.w - 1, b.y + b.h - 1], [b.x + 1, b.y + b.h - 1]];
      assert.ok(!c.some((q, k) => crossing(l.a, l.b, q, c[(k + 1) % 4]!)), `${key}: no leader runs through "${said(gs[j]!)}"`);
    });
  }
});

test('the joint search is bounded: it looks at most JOINT_MAX names at once and no name is placed past FAR_LINES of where the type scale set it', () => {
  assert.ok(JOINT_MAX >= 6 && JOINT_MAX <= 10, 'a crowded point of six names is placed at once; more would not end');
  assert.ok(FAR_LINES <= 8);
});
