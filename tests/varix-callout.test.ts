import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { FigureCards, isVarixCallout, VARIX_CALIPERS, type CardDeps, type FigCaliper } from '../src/scene/labels/figure-cards.ts';
import { FADE } from '../src/scene/labels/alpha.ts';

// Mohammad 21 Nov (iPhone, Circulation 3): tucking the instrument card made the step numbers 1 and 2 vanish, leaving their dots and leaders. Root cause: when a card faded out (the picture moved) paintCard
// wrote `opacity: 0` on the card's ROOT, and nothing ever wrote it back (opacity belongs to the children), so the number came back "on" with every child lit inside an invisible root. Every figure card
// (marks, steps, sites) that had faded once stayed gone; a tuck is just a move of the picture. Here a card goes out and returns, and its root is never left at 0.
class Style { [k: string]: unknown; setProperty(n: string, v: string) { this[n] = v; } removeProperty(n: string) { delete this[n]; return ''; } getPropertyValue(n: string) { return String(this[n] ?? ''); } }
class El {
  style = new Style(); dataset: Record<string, string> = {}; attrs = new Map<string, string>(); kids: El[] = []; className = ''; textContent = '';
  tag: string;
  constructor(tag: string) { this.tag = tag; }
  appendChild(k: El) { this.kids.push(k); return k; } append(...ks: El[]) { this.kids.push(...ks); } remove() { /* no-op */ }
  setAttribute(n: string, v: string) { this.attrs.set(n, v); } removeAttribute(n: string) { this.attrs.delete(n); } hasAttribute(n: string) { return this.attrs.has(n); } getAttribute(n: string) { return this.attrs.get(n) ?? null; }
}
(globalThis as unknown as { document: unknown }).document = { createElement: (t: string) => new El(t), createElementNS: (_n: string, t: string) => new El(t) };


// Mohammad 3 Dec: "the caliper for the varices sucks; just make it a callout". The white H ruler and its "7.3 mm" are replaced by a callout in the figure's one label system: words with a thin leader to the
// varix's wall, no line or ticks across the vessel. The number is the caliper's own text (figure-calls.ts valueText 'varix'), the card's "Esoph. varix" source. Spleen length and stent widths keep their rulers.
test('only a line across a varix vessel is a callout; the spleen and the stents keep their rulers', () => {
  for (const id of VARIX_CALIPERS) assert.ok(isVarixCallout({ id, line: { across: 'C1a' } }), id);
  assert.ok(!isVarixCallout({ id: 'spleen', line: { organ: 'spleen' } }));
  assert.ok(!isVarixCallout({ id: 'TIPS', line: { across: 'TIPS' } }));
});

for (const id of ['varix', 'C1a', 'C1b']) {
  test(`a varix caliper (${id}) draws no line or ticks, stands its words clear of the vessel on a leader, eases in and out, and follows the vessel`, () => {
    let t = 0, shift = 0;
    const deps: CardDeps = {
      project: (p, out) => { out.x = 640 + p.x * 500 + shift; out.y = 400 - p.y * 500; return out; }, cameraMoving: () => false, view: () => ({ x0: 0, y0: 56, x1: 1280, y1: 800 }), blockers: () => [],
      vp: () => ({ w: 1280, h: 800, safe: { top: 0, right: 0, bottom: 0, left: 0 } }) as never, measure: (s: string, size: number) => s.length * size * 0.56, now: () => t, organEnds: () => false,
      lobule: () => null, lobuleRing: () => null, circuit: () => null,
    };
    const parent = new El('div'), fc = new FigureCards(parent as unknown as HTMLElement, deps);
    const cal: FigCaliper = { id, line: { across: id === 'varix' ? 'C1a' : id }, text: '7.3 mm' };
    fc.set([], [cal], 0, []);
    const run = (ms: number) => { for (let i = 0; i < ms / 16; i++) { t += 16; fc.tick(); } };
    const ruler = () => parent.kids.find((k) => k.className === 'cl-cal')!, tag = () => parent.kids.find((k) => k.className.includes('cl-fig'))!, lead = () => parent.kids.find((k) => k.className.includes('cl-lead'))!;
    run(1500);
    assert.ok(tag().attrs.has('data-on'), 'the words are in');
    assert.ok(!ruler().attrs.has('data-on'), 'the ruler (line and ticks) is never shown');
    const lineTx = () => String((lead().kids[0] as El).style.transform);
    const len = (tx: string) => Number(/scaleX\(([\d.]+)\)/.exec(tx)?.[1] ?? 0);
    assert.ok(len(lineTx()) > 4, `a leader runs to the wall (${lineTx()})`);
    const before = lineTx(); shift = 40; run(FADE.settleMs + 900);
    assert.notEqual(lineTx(), before, 'the callout follows the vessel when it moves');
    fc.set([], [], t, []); run(FADE.outMs + 400);
    assert.ok(!tag().attrs.has('data-on'), 'and the words ease out');
  });
}
