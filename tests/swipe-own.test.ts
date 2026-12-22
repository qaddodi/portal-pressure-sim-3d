// One recogniser for the whole slide (Mohammad, 20 Nov): the axis of a touch is decided once, in its first few pixels; the sideways and vertical recognisers never both take a touch;
// and only real controls are left alone.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { axisStart, axisOf, axisEnd, AXIS_AT } from '../src/ui/cards/swipe-own.ts';

test('the axis is undecided under 8 px, then sideways when further across than up, else vertical, and it stays', () => {
  axisStart(1);
  assert.equal(axisOf(1, 5, 3), null);
  assert.equal(axisOf(1, AXIS_AT + 2, 4), 'x');
  assert.equal(axisOf(1, 10, 60), 'x', 'a touch that went sideways first stays sideways');
  axisStart(2);
  assert.equal(axisOf(2, 3, -9), 'y');
  assert.equal(axisOf(2, 80, -10), 'y');
  axisEnd(2);
  assert.equal(axisOf(2, 9, 1), 'x', 'a new touch with the same id starts again');
});

test('the sideways recogniser listens on the window for touches (the figure, either card and the space between), the vertical one asks the same axis', () => {
  const card = readFileSync(new URL('../src/ui/cards/useCardDrag.ts', import.meta.url), 'utf8');
  const dock = readFileSync(new URL('../src/ui/cards/useDockSwipe.ts', import.meta.url), 'utf8');
  assert.match(card, /window\.addEventListener\(n, h as EventListener, \{ capture: true/);
  assert.match(card, /axisOf\(g\.id, dx, dy\) !== 'x'/);
  assert.match(dock, /axisOf\(g\.id, dx, dy\) !== 'y'/);
  assert.match(card, /isPrimary/, 'a second finger gives the swipe up');
});

// Eyes on 69eb86d (20 Nov): an up-swipe that began on the WORDS card pushed the instrument card away with the finger and, on release, it came straight back; the same swipe on the figure docked it.
// Root cause: a card-started touch is also reported to the card recogniser's onEnd on the same pointerup. The dock lands at once when the card was pushed all the way (level already 1), the store
// re-renders between the two listeners (a microtask), `plan.strip` is then the docked card's edge, and onEnd read the same swipe again as the wallet's swap, which brings a docked card back.
test('a vertical swipe the dock took is never also the wallet\'s swap', async () => {
  const { readFileSync } = await import('node:fs');
  const layer = readFileSync(new URL('../src/ui/cards/CardLayer.tsx', import.meta.url), 'utf8');
  const i = layer.indexOf('onEnd: (g, e) => {');
  assert.ok(i > 0 && layer.slice(i, layer.indexOf('swapWallet()', i)).includes('if (justDocked()) return;'), 'onEnd lets a swipe the dock took go before it can swap the wallet');
});

// Mohammad, 23 Nov: "when there is a timeline or a procedure steps in the teaching card, swiping to right should NOT make the cards move". One shared rule: a strip a finger moves along is marked
// `data-scrub` and `ownsTouch` leaves it alone, so the card recogniser, the dock swipe and the wheel never take a touch that starts on it.
// The procedure's step rail is NOT such a strip (16 Dec, 07 interactions INT-08 d, open since 3 Dec I-22): nothing on it moves under a finger, so marking it left a swipe that started on it with no owner, and
// it did nothing. Its swipe is the slide's like everywhere else on the card, and on a slide with steps that is "step through the steps, no card moves" (24 Nov, below).
test('a touch that starts on a scrub strip is its own; the step rail is not one, so a swipe from it steps the procedure like the rest of the card', async () => {
  const { ownsTouch } = await import('../src/ui/cards/swipe-own.ts');
  const strip = { closest: (s: string) => (s.includes('[data-scrub]') ? {} : null) } as unknown as Element;
  const plain = { closest: () => null } as unknown as Element;
  assert.equal(ownsTouch(strip), true);
  assert.equal(ownsTouch(plain), false);
  const read = (f: string) => readFileSync(new URL(f, import.meta.url), 'utf8');
  const rail = read('../src/ui/cards/ProcRow.tsx');
  assert.doesNotMatch(rail, /data-scrub|data-own|data-no-swipe/, 'the rail takes no touch for itself: a swipe that starts on it is the slide\'s');
});

// Mohammad, 24 Nov: "on slides where there is a procedure with steps, swiping shouldn't move the teaching card or instrument card. Just steps through the steps."
// Root cause: useCardDrag made the cards follow the finger for EVERY sideways drag the talk could answer, deciding "will the cards go" from apply(stops, pos, m) alone; but the presenter's
// move() hands Next/Back to the procedure (procStep) or the data card (toolStep) first, so on those slides the cards were dragged (and sent out) for a swipe that only took a step.
test('a drag that is only a step of the slide (procedure, tool reading) takes no card along', async () => {
  const { setProcStep, procCanStep } = await import('../src/ui/deck/proc-step.ts');
  setProcStep(Object.assign(() => true, { can: (d: 1 | -1) => d > 0 }));
  assert.equal(procCanStep(1), true); assert.equal(procCanStep(-1), false);
  setProcStep(null); assert.equal(procCanStep(1), false);
  const drag = readFileSync(new URL('../src/ui/cards/useCardDrag.ts', import.meta.url), 'utf8');
  const layer = readFileSync(new URL('../src/ui/cards/CardLayer.tsx', import.meta.url), 'utf8');
  assert.match(drag, /opts\.current\.stays\?\.\(dx\)\) g\.cards = \[\]/);
  assert.match(layer, /stays: stepsHere/);
  assert.match(layer, /stepsHere = .*lapseCanSkip\(\).*procCanStep\(d\) \|\| toolCanStep\(d\)/);
});

// Mohammad, 24 Nov ("good idea"): on a stepped slide the vertical swipe moves no card either (the dock's instrument card, the wallet swap).
test('a stepped slide locks the vertical swipes too', () => {
  const dock = readFileSync(new URL('../src/ui/cards/useDockSwipe.ts', import.meta.url), 'utf8');
  const layer = readFileSync(new URL('../src/ui/cards/CardLayer.tsx', import.meta.url), 'utf8');
  assert.match(dock, /opts\.current\.locked\?\.\(\)\) \{ g = null; return; \}/);
  assert.match(layer, /useDockSwipe\(\{\s+enabled: dockable[^\n]*locked: steppedSlide/);
  assert.match(layer, /isSwapSwipe\(g\) && !steppedSlide\(\)/);
});

test('a running time-lapse (a timeline slide) is a step of its slide: a probe says so without running the days', async () => {
  const { setLapseSkip, lapseCanSkip } = await import('../src/ui/deck/lapse-next.ts');
  let ran = 0;
  setLapseSkip(Object.assign(() => { ran++; return true; }, { can: () => true }));
  assert.equal(lapseCanSkip(), true); assert.equal(ran, 0);
  setLapseSkip(null); assert.equal(lapseCanSkip(), false);
});
