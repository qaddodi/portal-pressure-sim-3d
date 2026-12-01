// Watch a procedure (docs/approved/card-controls.md, owner's pick B1, 1 Dec 2026). Pins: the card is in the Decide group; its rows are every treatment the IR card can play and PPG by IR last,
// all there whatever the patient allows (one this patient is not offered is quieter, never gone), so the card never changes size; the top's room is laid with the longest line it can say;
// a row's press plays through the IR runs the Tests card plays (one run, one owner).
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { PROC_KINDS } from '../src/scene/procedures/copied/proc-anim.js';
import { cardsOf, nameOf } from '../src/ui/widgets/catalogue-list.ts';
import { WATCH_IDLE, WATCH_LINE, WATCH_LONGEST, WATCH_ROWS } from '../src/ui/widgets/watch-words.ts';

const read = (p: string) => readFileSync(new URL(`../${p}`, import.meta.url), 'utf8');

test('Watch a procedure is a Decide card: every procedure and PPG by IR last, each with its line', () => {
  assert.ok(cardsOf('Decide').includes('watch'));
  assert.equal(nameOf('watch'), 'Watch a procedure');
  assert.deepEqual([...WATCH_ROWS], [...(PROC_KINDS as string[]), 'ppg'], 'every treatment the Watch row plays (watchButtons), then PPG by IR');
  for (const k of WATCH_ROWS) assert.ok(WATCH_LINE[k], `${k} has its line`);
  assert.ok(WATCH_LONGEST.length >= WATCH_IDLE.length && WATCH_LONGEST.length > 100, 'the room is laid with the longest step line');
  const src = read('src/ui/widgets/watch.tsx');
  assert.match(src, /rows\.map\(\(b\) => row\(b\.kind/, 'the rows are watchButtons, every one (watchButtons maps PROC_KINDS)');
  assert.match(src, /\{row\('ppg', 'PPG by IR', false, startPpg\)\}\n\s*<\/ul>/, 'PPG by IR last');
});

test('the card never changes size: rows are never removed, the top stacks idle and playing in one room sized by its longest line', () => {
  const src = read('src/ui/widgets/watch.tsx'), css = read('src/ui/widgets/controls.css');
  assert.doesNotMatch(src, /\.filter\(/, 'no row is ever filtered out');
  assert.match(src, /data-quiet=\{quiet \|\| undefined\}/);
  assert.match(src, /<span aria-hidden="true">\{WATCH_LONGEST\}<\/span>/, 'the longest line is laid unseen under the live one');
  assert.match(css, /\.wg-wlayer \{ grid-area: 1 \/ 1;/, 'idle and playing share one room');
  assert.match(css, /\.wg-wt-line > span\[aria-hidden\] \{ visibility: hidden; \}/);
  assert.match(src, /playProc\(b\.kind\)/);
  assert.match(src, /startPpg/);
});
