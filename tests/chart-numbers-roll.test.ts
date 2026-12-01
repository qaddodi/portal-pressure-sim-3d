// Rec 74 (1 Dec, Opus first-principles card review): a chart gliding to new numbers swapped every word at the middle of the glide, so the old number and the new one changed in one frame
// ("digits that jump", HUMANIZED-DESIGN.md 2). Now a blended frame carries the words it is leaving (`was`), and the chart's text layer rolls the number part (MOTION.rollMs, the app's one roll
// time) or crosses other words over. Every chart on every card and slide draws through ChartPainter -> blend -> TextLayer, so these checks are the rule for all of them.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { blend } from '../src/ui/charts/morph.ts';
import { changeOf, TextLayer } from '../src/ui/charts/text-layer.ts';
import { MOTION } from '../src/clock/tween.ts';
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

test('the text layer rolls a changed number in the shared roll time with transform and opacity only, holding the words round it still', () => {
  const l = new TextLayer(doc as unknown as Document);
  l.sync([word('HVPG 12 mmHg', { halo: { color: [0, 0, 0, 1], w: 3 } })]);
  const el = (l.root as unknown as Fake).kids[0]!;
  const [halo, txt] = el.kids as [Fake, Fake];
  l.sync([word('HVPG 18 mmHg', { halo: { color: [0, 0, 0, 1], w: 3 }, was: 'HVPG 12 mmHg' })]);
  for (const host of [txt, halo]) {
    const runs = all(host).flatMap((n) => n.anims);
    assert.equal(runs.length, 2, 'the old part out and the new part in');
    for (const r of runs) {
      assert.equal(r.o.duration, MOTION.rollMs, 'the app\'s one roll time');
      for (const k of r.k) for (const p of Object.keys(k)) assert.ok(p === 'opacity' || p === 'transform', `only transform and opacity animate (${p})`);
    }
    const moving = all(host).filter((n) => n.anims.length).map((n) => n.textContent);
    assert.deepEqual(moving, ['12', '18'], 'only the number moves');
    assert.equal(host.kids[0]!.textContent, 'HVPG ', 'the words before it stand still');
    assert.equal(host.kids[2]!.textContent, ' mmHg', 'and the words after it');
  }
  // the next frames of the same glide carry the same change: no second roll
  l.sync([word('HVPG 18 mmHg', { halo: { color: [0, 0, 0, 1], w: 3 }, was: 'HVPG 12 mmHg' })]);
  l.sync([word('HVPG 18 mmHg', { halo: { color: [0, 0, 0, 1], w: 3 } })]);
  assert.equal(all(txt).flatMap((n) => n.anims).length, 2);
  assert.deepEqual(l.words, ['HVPG 18 mmHg']);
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
