// A widget card's size is decided once and stands (unified cards plan step 3, owner 1 Dec 2026): unseen until its pictures have drawn, then never shorter on that screen; a new screen judges afresh.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { lockOf, mayShow, LOCK_WAIT_MS, type Lock } from '../src/ui/widgets/card-lock.ts';
import { CARD_IDS } from '../src/ui/widgets/catalogue-list.ts';

const ROOT = new URL('..', import.meta.url).pathname;
const SIZES = ['2560x1440', '1728x1117', '1440x900', '1180x820', '820x1180', '390x844'];

test('every card on every screen: the first height is the lock and stands either way; a taller need is a fresh card, never growth on screen; a new screen is judged afresh', () => {
  for (const id of CARD_IDS) for (const size of SIZES) {
    const key = `${id}|${size}`;
    let l: Lock | null = null;
    // a life: lands at 300, a reading prints shorter (296), a chart redraws (300), a font swap lets it need less (280)
    for (const h of [300, 296, 300, 280]) { const o = lockOf(l, key, h); assert.deepEqual([o.grew, o.fresh], [0, false]); l = o.lock; assert.equal(l.h, 300, `${key}: stands at 300 after ${h}`); }
    const tall = lockOf(l, key, 312);
    assert.deepEqual([tall.lock.h, tall.grew, tall.fresh], [312, 12, true], `${key}: never clipped: a fresh card at the new size, and the need is reported`);
    const other = lockOf(tall.lock, `${id}|1024x768`, 250);
    assert.deepEqual([other.lock.h, other.grew, other.fresh], [250, 0, false], `${key}: a new screen is a new box`);
  }
});

test('a card shows only once its pictures have drawn, or after its longest wait', () => {
  assert.equal(mayShow(2, false), false);
  assert.equal(mayShow(0, false), true);
  assert.equal(mayShow(1, true), true);
  assert.ok(LOCK_WAIT_MS >= 800 && LOCK_WAIT_MS <= 2000);
});

test('the card is wired to the lock: unseen while it waits, its min-height the lock, read with the lock let go, on the real clock', () => {
  const ui = readFileSync(`${ROOT}src/ui/widgets/WidgetsUi.tsx`, 'utf8');
  // (and while it is far from the gallery's view, undrawn: Fable rec 47)
  assert.match(ui, /data-wait=\{shown && near \? undefined : ''\}/);
  // a fixed height, not a least one: the card neither shrinks nor grows on screen
  assert.match(ui, /height: lockH \|\| undefined/);
  assert.doesNotMatch(ui.replace(/minHeight: CARD_MIN_H,/g, ""), /minHeight: /, "the lock is a fixed height, never a min-height (the one min-height is the tile floor, CARD_MIN_H)");
  assert.match(ui, /el\.style\.height = '';\n\s*const next = lockOf\(lock\.current, key, readMetric\(el, 'offsetHeight'\)\);/);
  // the only way to a new height on the same screen is the fresh card: faded out, the height set unseen, faded in
  assert.match(ui, /void fade\(1, 0\)\.then\(\(\) => \{ if \(!live\) return undefined; el\.style\.height = `\$\{next\.lock\.h\}px`; setLockH\(next\.lock\.h\); return fade\(0, 1\); \}\)/);
  assert.match(ui, /if \(!next\.fresh\) \{ setLockH\(next\.lock\.h\); setShown\(true\); return; \}/);
  assert.match(ui, /mayShow\(openCharts\(el\) \+ \(eager \? 0 : waitingCharts\(el\)\), out\)/, 'the slide cards\' own test of a picture not drawn yet, and its numbers still coming (review #7)');
  assert.match(ui, /clock\.afterReal\(/);
  assert.match(readFileSync(`${ROOT}src/ui/widgets/widgets.css`, 'utf8'), /\.wg-card\[data-wait\] \{ visibility: hidden; animation-play-state: paused; \}/);
});

test('a widget that outgrew its lock is logged with the slide cards\' own (rec 25)', async () => {
  const { readFileSync } = await import('node:fs');
  const ui = readFileSync(new URL('../src/ui/widgets/WidgetsUi.tsx', import.meta.url), 'utf8');
  assert.match(ui, /noteGrew\(\{ card: `widget:\$\{id\}`, slide: key, px: next\.grew \}\);/);
});
