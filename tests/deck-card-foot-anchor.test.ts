// A phone's words card hangs from the screen's foot (eyes on c70021f, 20 Nov: opening a quick-check answer, the words stood outside the card, the card overshot and then jumped ~65 px).
// Root cause: every card kept its TOP when its height changed, so a card on the foot grew down past the screen's foot at its old place and the plan's new place (a React round trip later)
// jumped it up by the growth. Now the card's place IS its foot: it grows and shrinks at its top, in the frame its words change, and its rows' own glide counts the shift.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const src = (f: string) => readFileSync(new URL(f, import.meta.url), 'utf8');
const frame = src('../src/ui/cards/CardFrame.tsx'), css = src('../src/ui/deck-ui.css'), check = src('../src/ui/cards/CheckCard.tsx');

test('a words card on a phone or an upright tablet hangs from its foot', () => {
  assert.match(frame, /centredKind\(entry\.id\) \? 'mid' : !data && \(lay0 === 'stack' \|\| lay0 === 'tab'\) \? 'foot' : 'top'/);
  assert.match(frame, /data-anchor=\{anchor !== 'top' \? anchor : undefined\}/);
  assert.match(frame, /anchor === 'foot' \? rect\.y \+ rect\.h : anchor === 'mid' \? rect\.y \+ rect\.h \/ 2 : rect\.y/, 'its place is its foot (or its middle): the same before and after a growth');
  // (the card stands in its glide windows, card-window.ts: the outer window hangs from the edge and the card fills it)
  assert.match(css, /\.dk-pos\[data-anchor="foot"\] > \.dk-win \{ top: auto; bottom: 0; \}/);
  assert.match(css, /data-anchor="mid"\] > \.dk-win \{ bottom: auto; \}/);
  assert.ok(css.indexOf('.dk-pos[data-anchor] > .dk-win') > css.indexOf('.deck-ui.pz .dk-card[data-card].pz-shade'), 'after the original reset rules');
});

test('it is revealed from its foot up and sinks from the top down, the shadow plate scaled from the foot', () => {
  // (the box is cut by the card's sliding windows, card-window.ts; tests/card-window.test.ts checks every frame against the old inset)
  const win = readFileSync(new URL('../src/ui/cards/card-window.ts', import.meta.url), 'utf8');
  assert.match(win, /revealSpan = \(a: Anchor, h: number, g: number\): Span => \(a === 'foot' \? \[g, h\] : a === 'mid' \? \[g \/ 2, h - g \/ 2\] : \[0, h - g\]\)/, 'growing: the new top is revealed upward; a centred card from its middle');
  assert.match(win, /sinkSpan = \(a: Anchor, h: number, d: number\): Span => \(a === 'foot' \? \[d, h\]/, 'shrinking: cut from the top');
  assert.match(frame, /transformOrigin: org/);
  assert.match(frame, /shrinkNow\(h\)/, 'a shrink starts in the measuring callback too, like a growth');
  // the words stand at their final places while the frame sinks (card-glide.ts wordShift: all of d on the foot, half when centred), shifted child by child and put back with the held height (Plan 46)
  const glide = readFileSync(new URL('../src/ui/cards/card-glide.ts', import.meta.url), 'utf8');
  assert.match(frame, /beginSink\(host, prev, next, a\)/);
  assert.match(glide, /anchor === 'foot' \? d : anchor === 'mid' \? d \/ 2 : 0/);
  assert.match(frame, /committed\(host, animH\)/);
});

test('the quick check\'s rows read the card\'s shift, after the card has taken it (tests/check-answer-glide.test.ts)', () => {
  assert.match(check, /tellCardResized\(root\)/);
  assert.match(check, /flipOffsets\(from,/);
});
