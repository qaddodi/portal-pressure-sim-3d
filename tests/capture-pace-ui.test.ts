// The Capture panel's speed tick box (src/ui/debug/audit/capture-pace.ts), mounted on the stand-in DOM: off by default, ticked from the address, read when Capture is pressed,
// hidden when the run has no static method, and stepped aside while a run goes.
import test from 'node:test';
import assert from 'node:assert/strict';
import { installFakeDom, type FakeEl } from './fr-fake-dom.ts';

const root = installFakeDom();
Object.assign(document, { getElementById: () => null, head: root, body: root });
const { paceUi, PACE_OFF } = await import('../src/ui/debug/audit/capture-pace.ts');
type Box = { checked: boolean; onchange(): void };

test('one unticked box by default; ticking it changes the option', () => {
  const p = paceUi(document as unknown as Document, PACE_OFF), boxes = (p.el as unknown as FakeEl).querySelectorAll('input') as unknown as Box[];
  assert.equal(boxes.length, 1);
  assert.deepEqual(boxes.map((b) => b.checked), [false]);
  assert.deepEqual(p.read(), { skipTucked: false });
  boxes[0]!.checked = true; boxes[0]!.onchange();
  assert.deepEqual(p.read(), { skipTucked: true });
});

test('the label says what the box does, and an address that asks starts the box ticked', () => {
  const p = paceUi(document as unknown as Document, { skipTucked: true }), el = p.el as unknown as FakeEl;
  const words = el.querySelectorAll('label').map((l) => l.textContent);
  assert.ok(words.some((w) => w.includes('Skip tucked views')) && !words.some((w) => w.includes('Fast quiet')), words.join(' | '));
  assert.deepEqual((el.querySelectorAll('input') as unknown as Box[]).map((b) => b.checked), [true]);
});

test('the box is hidden when the run has no static method, and steps aside during a run without coming back early', () => {
  const p = paceUi(document as unknown as Document, PACE_OFF), el = p.el as unknown as { hidden: boolean };
  assert.ok(!el.hidden);
  p.aside(true); assert.equal(el.hidden, true);
  p.aside(false); assert.ok(!el.hidden);
  p.show(false); assert.equal(el.hidden, true);
  p.aside(true); p.aside(false); assert.equal(el.hidden, true, 'the run ending does not bring back a box that was never shown');
  p.show(true); assert.ok(!el.hidden);
});
