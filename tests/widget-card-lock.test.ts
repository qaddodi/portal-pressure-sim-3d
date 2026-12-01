// A widget card's size is decided once and stands (unified cards plan step 3, owner 1 Dec 2026): unseen until its pictures have drawn, then never shorter on that screen; a new screen judges afresh.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { lockOf, mayShow, LOCK_WAIT_MS, type Lock } from '../src/ui/widgets/card-lock.ts';
import { CARD_IDS } from '../src/ui/widgets/catalogue-list.ts';

const ROOT = new URL('..', import.meta.url).pathname;
const SIZES = ['2560x1440', '1728x1117', '1440x900', '1180x820', '820x1180', '390x844'];

test('every card on every screen: the first height is the lock, a later measure never lowers it, a taller one is let through and reported, a new screen is judged afresh', () => {
  for (const id of CARD_IDS) for (const size of SIZES) {
    const key = `${id}|${size}`;
    let l: Lock | null = null;
    // a life: lands at 300, a reading prints shorter (296), a chart redraws (300), a font swap lets it need less (280)
    for (const h of [300, 296, 300, 280]) { const o = lockOf(l, key, h); assert.equal(o.grew, 0); l = o.lock; assert.equal(l.h, 300, `${key}: stands at 300 after ${h}`); }
    const tall = lockOf(l, key, 312);
    assert.deepEqual([tall.lock.h, tall.grew], [312, 12], `${key}: never clipped, and the growth is reported`);
    const other = lockOf(tall.lock, `${id}|1024x768`, 250);
    assert.deepEqual([other.lock.h, other.grew], [250, 0], `${key}: a new screen is a new box`);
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
  assert.match(ui, /data-wait=\{shown \? undefined : ''\}/);
  assert.match(ui, /minHeight: minH \|\| undefined/);
  assert.match(ui, /el\.style\.minHeight = '';\n\s*const next = lockOf\(lock\.current, key, readMetric\(el, 'offsetHeight'\)\);/);
  assert.match(ui, /mayShow\(openCharts\(el\), out\)/, 'the slide cards\' own test of a picture not drawn yet');
  assert.match(ui, /clock\.afterReal\(/);
  assert.match(readFileSync(`${ROOT}src/ui/widgets/widgets.css`, 'utf8'), /\.wg-card\[data-wait\] \{ visibility: hidden; animation-play-state: paused; \}/);
});
