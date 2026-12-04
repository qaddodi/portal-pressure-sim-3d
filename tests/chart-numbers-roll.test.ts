// Rec 74 (1 Dec, Opus first-principles card review): a chart gliding to new numbers swapped every word at the middle of the glide, so the old number and the new one changed in one frame
// ("digits that jump", HUMANIZED-DESIGN.md 2). Now a blended frame carries the words it is leaving (`was`), and the chart's text layer rolls the number part (MOTION.rollMs, the app's one roll
// time) or crosses other words over. Every chart on every card and slide draws through ChartPainter -> blend -> TextLayer, so these checks are the rule for all of them.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { blend } from '../src/ui/charts/morph.ts';
import { changeOf, ends, TextLayer, wordWidth } from '../src/ui/charts/text-layer.ts';
import { MOTION } from '../src/clock/tween.ts';
import { D_SMALL } from '../src/ui/a11y/motion.ts';
import type { Frame, Shape, TextShape } from '../src/ui/charts/scene.ts';

const word = (s: string, extra: Partial<TextShape> = {}): TextShape => ({ k: 'text', s, x: 10, y: 20, size: 13, color: [1, 1, 1, 1], ...extra });
const frame = (...shapes: Shape[]): Frame => ({ w: 200, h: 100, label: '', shapes });
const texts = (f: Frame) => f.shapes.filter((s): s is TextShape => s.k === 'text');

test('no blended frame shows the old words swapped for the new ones in one step: from the first frame each word carries what it leaves', () => {
  const a = frame(word('HVPG 12 mmHg'), word('Portal vein'), { k: 'rect', x: 0, y: 0, w: 10, h: 10 } as Shape);
  const b = frame(word('HVPG 18 mmHg'), word('Portal vein'), { k: 'rect', x: 0, y: 0, w: 20, h: 10 } as Shape);
  for (const t of [0.01, 0.25, 0.49, 0.5, 0.51, 0.75, 0.99]) {
    const [n, same] = texts(blend(a, b, t));
    assert.equal(n!.s, 'HVPG 18 mmHg', `t ${t}: the new words are given at once`);
    assert.equal(n!.was, 'HVPG 12 mmHg', `t ${t}: with the words they leave, for the roll`);
    assert.equal(same!.was, undefined, `t ${t}: an unchanged word has nothing to roll`);
  }
  assert.equal(texts(blend(a, b, 1))[0]!.was, undefined, 'the landed frame is the drawn frame itself');
});

test('only the number part rolls; the words round it stay; a number is never split', () => {
  assert.deepEqual(changeOf('HVPG 12 mmHg', 'HVPG 9 mmHg'), { pre: 'HVPG ', a: '12', b: '9', suf: ' mmHg', roll: true });
  assert.deepEqual(changeOf('12', '14'), { pre: '', a: '12', b: '14', suf: '', roll: true });
  assert.deepEqual(changeOf('11.1', '11.4'), { pre: '', a: '11.1', b: '11.4', suf: '', roll: true });
  assert.deepEqual(changeOf('45%', '52%'), { pre: '', a: '45%', b: '52%', suf: '', roll: true });
  assert.deepEqual(changeOf('PPG 12/8', 'PPG 14/8'), { pre: 'PPG ', a: '12', b: '14', suf: '/8', roll: true });
  assert.deepEqual(changeOf('−3', '4'), { pre: '', a: '−3', b: '4', suf: '', roll: true });
  assert.equal(changeOf('Normal', 'High').roll, false, 'words that are not a number cross over');
  assert.equal(changeOf('5 mmHg', 'Normal').roll, false);
});

// a DOM just deep enough: spans with children, styles and animations recorded
interface Fake {
  tag: string; kids: Fake[]; text: string; style: Record<string, string> & { cssText: string; setProperty(k: string, v: string): void };
  anims: { k: Record<string, unknown>[]; o: { duration: number } }[]; ownerDocument: unknown; textContent: string;
  append(...k: Fake[]): void; insertBefore(k: Fake, r: Fake): void; remove(): void; setAttribute(): void;
  animate(k: Record<string, unknown>[], o: { duration: number }): { onfinish: null | (() => void) };
}
const make = (doc: unknown): Fake => {
  const f: Fake = {
    tag: 'span', kids: [], text: '', anims: [], ownerDocument: doc,
    style: { cssText: '', setProperty() {} } as unknown as Fake['style'],
    get textContent() { return f.kids.length ? f.kids.map((k) => k.textContent).join('') : f.text; },
    set textContent(v: string) { f.kids = []; f.text = v; },
    append(...k: Fake[]) { f.kids.push(...k); }, insertBefore(k: Fake, r: Fake) { f.kids.splice(f.kids.indexOf(r), 0, k); }, remove() {}, setAttribute() {},
    animate(k, o) { const a = { onfinish: null }; f.anims.push({ k, o }); return a; },
  };
  return f;
};
const doc: { createElement(): Fake } = { createElement: () => make(doc) };
const all = (f: Fake): Fake[] => [f, ...f.kids.flatMap(all)];

test('the text layer rolls a changed number in the shared roll time with transform and opacity only; the words round it ease to their place, never step', () => {
  for (const anchor of ['start', 'middle', 'end'] as const) {
    const l = new TextLayer(doc as unknown as Document);
    const halo = { color: [0, 0, 0, 1] as [number, number, number, number], w: 3 };
    l.sync([word('HVPG 9 mmHg', { halo, anchor })]);
    const el = (l.root as unknown as Fake).kids[0]!;
    const [hl, txt] = el.kids as [Fake, Fake];
    l.sync([word('HVPG 18 mmHg', { halo, anchor, was: 'HVPG 9 mmHg' })]);
    const d = wordWidth('18', word('', {})) - wordWidth('9', word('', {}));
    assert.ok(d > 1, 'the new number is wider');
    const want = ends(anchor, d);
    for (const host of [txt, hl]) {
      const runs = all(host).flatMap((n) => n.anims);
      for (const r of runs) {
        assert.equal(r.o.duration, MOTION.rollMs, `${anchor}: the app's one roll time`);
        for (const k of r.k) for (const p of Object.keys(k)) assert.ok(p === 'opacity' || p === 'transform', `only transform and opacity animate (${p})`);
      }
      const [pre, cell, suf] = host.kids as [Fake, Fake, Fake];
      assert.equal(pre.textContent, 'HVPG '); assert.equal(suf.textContent, ' mmHg');
      assert.deepEqual(cell.kids.map((k) => [k.textContent, k.anims.length]), [['18', 1], ['9', 1]], `${anchor}: only the number rolls`);
      const from = (e: Fake) => (e.anims.length ? parseFloat(String(e.anims[0]!.k[0]!.transform).replace('translateX(', '')) : 0);
      assert.ok(Math.abs(from(pre) - want.pre) < 0.01 && Math.abs(from(suf) - want.suf) < 0.01, `${anchor}: the shared words start where they stood`);
      for (const e of [pre, suf]) for (const a of e.anims) assert.equal(a.k.at(-1)!.transform, 'none', `${anchor}: and end at their new place`);
    }
    // the next frames of the same glide carry the same change: no second roll
    const n = all(txt).flatMap((x) => x.anims).length;
    l.sync([word('HVPG 18 mmHg', { halo, anchor, was: 'HVPG 9 mmHg' })]);
    l.sync([word('HVPG 18 mmHg', { halo, anchor })]);
    assert.equal(all(txt).flatMap((x) => x.anims).length, n);
    assert.deepEqual(l.words, ['HVPG 18 mmHg']);
  }
});

test('ends(): at the start the shared words stand exactly where the old word put them, at the end where the new one does, for every anchor', () => {
  // a word laid out from its anchor x = 0: its left edge is 0, -W/2 or -W by anchor; pre starts at the left edge, the suffix after pre and the number
  const P = 40, S = 30, A = 12, B = 21;
  const left = (anchor: string, n: number) => { const W = P + n + S; return anchor === 'end' ? -W : anchor === 'middle' ? -W / 2 : 0; };
  for (const anchor of ['start', 'middle', 'end'] as const) {
    const e = ends(anchor, B - A);
    assert.ok(Math.abs(left(anchor, B) + e.pre - left(anchor, A)) < 1e-9, `${anchor}: the words before`);
    assert.ok(Math.abs(left(anchor, B) + P + B + e.suf - (left(anchor, A) + P + A)) < 1e-9, `${anchor}: the words after`);
  }
});

test('words that are not a number cross over (opacity only); a word set without a glide, or a running count, changes in place', () => {
  const l = new TextLayer(doc as unknown as Document);
  l.sync([word('Normal'), word('0:12', { tab: true }), word('7')]);
  const [a, c, d] = (l.root as unknown as Fake).kids as [Fake, Fake, Fake];
  l.sync([word('High', { was: 'Normal' }), word('0:13', { tab: true, was: '0:12' }), word('9')]);
  const runs = all(a.kids[0]!).flatMap((n) => n.anims);
  assert.equal(runs.length, 2);
  for (const r of runs) for (const k of r.k) assert.deepEqual(Object.keys(k), ['opacity'], 'a crossing, never a slide');
  assert.equal(all(c.kids[0]!).flatMap((n) => n.anims).length, 0, 'a count that runs in place is written where it stood');
  assert.equal(c.kids[0]!.textContent, '0:13');
  assert.equal(all(d.kids[0]!).flatMap((n) => n.anims).length, 0, 'a frame set at once (no glide) has nothing to roll');
  assert.equal(d.kids[0]!.textContent, '9');
});

// Roll.tsx (a card's number): with no reserve its box eases to the new number's width on the same glide, never steps, at the start or when the roll lands
test('a card number\'s box eases from the width it showed to its new width over the roll time, and a change mid-ease starts from where it is', async () => {
  const { easeWidth } = await import('../src/ui/charts/fit.ts');
  const { ROLL_GLIDE } = await import('../src/clock/tween.ts');
  assert.equal(ROLL_GLIDE.duration, MOTION.rollMs);
  const g = globalThis as unknown as { getComputedStyle?: unknown };
  const had = g.getComputedStyle;
  g.getComputedStyle = () => ({ getPropertyValue: () => '' });
  try {
    const runs: { k: Record<string, string>[]; o?: { duration: number }; cancelled?: boolean; cancel(): void }[] = [];
    let widths: number[] = [30];
    const box = {
      ownerDocument: { body: null }, parentElement: null, style: { getPropertyValue: () => '' },
      getBoundingClientRect: () => ({ width: widths.length > 1 ? widths.shift()! : widths[0]! }),
      getAnimations: () => runs.filter((r) => !r.cancelled),
      animate(k: Record<string, string>[], o?: { duration: number }) { const r = { k, o, cancelled: false, cancel() { r.cancelled = true; } } as (typeof runs)[number]; runs.push(r); return r; },
    };
    const el = box as unknown as HTMLElement;
    let w = easeWidth(el, 0, false);
    assert.equal(runs.length, 0, 'the first number has nothing to ease from');
    assert.equal(w, 30);
    widths = [20];
    w = easeWidth(el, w, false);
    assert.deepEqual(runs[0]!.k, [{ width: '30px' }, { width: '20px' }], 'a narrower number: the box eases from 30 to 20, never steps');
    for (const k of runs[0]!.k) assert.deepEqual(Object.keys(k), ['width']);
    // (the box is mid-ease, drawn at 26; the new number's own width is 40)
    widths = [26, 40];
    easeWidth(el, w, false);
    assert.equal(runs[0]!.cancelled, true, 'the running ease is let go');
    assert.deepEqual(runs[1]!.k, [{ width: '26px' }, { width: '40px' }], 'and the next starts where the box stood');
    // (Reduce Motion, 4 Dec M-25: a resize is the same reveal over D_SMALL, never a step of the words beside it)
    runs.forEach((r) => r.cancel());
    widths = [12];
    const n = runs.length;
    easeWidth(el, 40, true);
    assert.equal(runs.length, n + 1, 'reduced motion still eases');
    assert.deepEqual(runs[n]!.k, [{ width: '40px' }, { width: '12px' }]);
    assert.equal(runs[n]!.o!.duration, D_SMALL);
  } finally { g.getComputedStyle = had; }
});

test('Roll.tsx eases its own width and no longer holds the old width until the roll lands', async () => {
  const { readFileSync } = await import('node:fs');
  const src = readFileSync('src/ui/cards/Roll.tsx', 'utf8');
  assert.match(src, /easeWidth\(box\.current/);
  assert.doesNotMatch(src, /latest\.prev\.length > latest\.cur\.length/, 'the sizer is the new text (or the reserve), never the old one held until the end');
});
