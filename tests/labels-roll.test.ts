// A number's roll never shows the old and the new value stacked: "IVC 4.6" with a grey 4.5 behind it, for seconds after a settings change or the Tests card opening (Mac play-test, 19 Nov).
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { roll } from '../src/scene/labels/roll.ts';

class Anim { o?: { duration: number }; k?: Keyframe[]; onfinish: (() => void) | null = null; oncancel: (() => void) | null = null; cancelled = false; cancel() { this.cancelled = true; this.oncancel?.(); } }
class El {
  className = ''; textContent = ''; style: Record<string, string> = {}; children: El[] = []; parentElement: El | null = null; anims: Anim[] = [];
  appendChild(e: El) { this.children.push(e); e.parentElement = this; }
  remove() { if (this.parentElement) { this.parentElement.children = this.parentElement.children.filter((c) => c !== this); this.parentElement = null; } }
  querySelectorAll(sel: string) { return this.children.filter((c) => sel === `.${c.className}`); }
  animate(k?: Keyframe[], o?: { duration: number }) { const a = new Anim(); a.k = k; a.o = o; this.anims.push(a); return a; }
}
const timers: (() => void)[] = [];
(globalThis as unknown as { document: unknown }).document = { createElement: () => new El() };
const realSet = globalThis.setTimeout;
(globalThis as unknown as { setTimeout: unknown }).setTimeout = (fn: () => void) => { timers.push(fn); return 0; };
test.after(() => { (globalThis as unknown as { setTimeout: unknown }).setTimeout = realSet; });

function setup() { const box = new El(), cur = new El(); box.appendChild(cur); cur.textContent = '4.5'; return { box, cur, r: { cur: cur as unknown as HTMLElement } }; }

test('before the animations start only the old number is seen: the new one is held at opacity 0, never both stacked', () => {
  const { cur, r } = setup();
  roll(r, '4.6', '4.5');
  assert.equal(cur.textContent, '4.6');
  assert.equal(cur.style.opacity, '0', 'the new number waits for its own animation (a busy first frame cannot show it over the old)');
});

test('when the roll ends the old number is gone and the new one shows by its own style', () => {
  const { box, cur, r } = setup();
  roll(r, '4.6', '4.5');
  const old = box.children.find((c) => c.className === 'lb-old')!;
  old.anims[0]!.onfinish!(); cur.anims[0]!.onfinish!();
  assert.ok(!box.children.includes(old), 'the old number is removed');
  assert.equal(cur.style.opacity, '', 'the new number is not held any more');
});

test('a cancelled animation leaves nothing behind either, and a roll whose animations never report is cleared by its own timer', () => {
  const a = setup();
  roll(a.r, '4.6', '4.5');
  const old = a.box.children.find((c) => c.className === 'lb-old')!;
  old.anims[0]!.oncancel!(); a.cur.anims[0]!.oncancel!();
  assert.ok(!a.box.children.includes(old));
  assert.equal(a.cur.style.opacity, '');
  const b = setup();
  timers.length = 0;
  roll(b.r, '4.7', '4.6');
  assert.ok(b.box.children.some((c) => c.className === 'lb-old'));
  timers.forEach((t) => t());
  assert.ok(!b.box.children.some((c) => c.className === 'lb-old'), 'no old number outlives its roll by more than a moment');
  assert.equal(b.cur.style.opacity, '');
});

test('a second value before the first roll ends joins it (4 Dec M-07): one old number fading, the coming number takes the newest text, no restart and no flicker', () => {
  const { box, cur, r } = setup();
  roll(r, '4.6', '4.5');
  const firstIn = cur.anims[0]!, old = box.children.find((c) => c.className === 'lb-old')!;
  roll(r, '4.7', '4.6');
  assert.equal(box.children.filter((c) => c.className === 'lb-old').length, 1);
  assert.equal(cur.anims.length, 1, 'no second animation: the running one carries the newest text');
  assert.equal(old.textContent, '4.5', 'the leaver is the first old number, never the half-arrived one at full opacity');
  assert.equal(cur.textContent, '4.7');
  firstIn.onfinish!();
  assert.equal(cur.style.opacity, '', 'the joined roll lands showing the newest number');
});

// ── a reading that flickers round a rounding boundary never rolls: it cross-fades in place, quickly ──
import { rollsFor, showNumber } from '../src/scene/labels/roll.ts';

test('a change under half an mmHg does not roll, a real change rolls', () => {
  assert.equal(rollsFor('4.6', '4.5'), false);
  assert.equal(rollsFor('4.5', '4.6'), false);
  assert.equal(rollsFor('5.1', '4.6'), true);
  assert.equal(rollsFor('—', '4.6'), false, 'a word is not rolled');
  assert.equal(rollsFor('4.6', ''), false);
});

test('a flicker 4.5 / 4.6 / 4.5 cross-fades in place over D_FLIP, never in one frame (4 Dec M-26), and however often it flips one number and at most one old one stand', () => {
  const { box, cur, r } = setup();
  showNumber(r, '4.6', '4.5');
  assert.equal(cur.anims.length, 1, 'a fade was started');
  assert.equal(cur.anims[0]!.o!.duration, 120, 'over D_FLIP');
  assert.ok(cur.anims[0]!.k!.every((f) => !('transform' in f)), 'in place');
  const old = box.children.find((c) => c.className === 'lb-old')!;
  for (let i = 0; i < 20; i++) showNumber(r, i % 2 ? '4.6' : '4.5', i % 2 ? '4.5' : '4.6');
  assert.equal(box.children.filter((c) => c.className === 'lb-old').length, 1);
  assert.equal(cur.anims.length, 1, 'the flips join the one fade');
  old.anims[0]!.onfinish!(); cur.anims[0]!.onfinish!();
  assert.equal(box.children.filter((c) => c.className === 'lb-old').length, 0);
  assert.equal(cur.style.opacity, '');
});

test('a flicker that comes while a real roll is running joins it: the old number fades out as it was going to, never cut in one frame, and the new text stands (4 Dec M-07)', () => {
  const { box, cur, r } = setup();
  showNumber(r, '5.6', '4.5');
  const old = box.children.find((c) => c.className === 'lb-old')!;
  showNumber(r, '5.5', '5.6');
  assert.equal(cur.textContent, '5.5');
  assert.equal(box.children.filter((c) => c.className === 'lb-old').length, 1, 'still fading');
  old.anims[0]!.onfinish!(); cur.anims[0]!.onfinish!();
  assert.equal(box.children.filter((c) => c.className === 'lb-old').length, 0, 'and then gone');
  assert.equal(cur.style.opacity, '');
});

test('a card\'s Roll joins a value that comes mid-roll the same way: the leaver stays the first old number and the roll is not restarted (4 Dec M-07)', async () => {
  const { rollNext } = await import('../src/ui/cards/roll-next.ts');
  let s = { cur: '4.5', prev: null as string | null, n: 0 };
  s = rollNext(s, '4.6');
  assert.deepEqual(s, { cur: '4.6', prev: '4.5', n: 1 });
  s = rollNext(s, '4.7');
  assert.deepEqual(s, { cur: '4.7', prev: '4.5', n: 1 }, 'same n: neither span is remounted');
  s = rollNext({ ...s, prev: null }, '4.8');
  assert.deepEqual(s, { cur: '4.8', prev: '4.7', n: 2 }, 'once landed, the next change rolls again');
});
