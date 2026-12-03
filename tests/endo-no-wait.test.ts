// Mohammad, 3 Dec 2026, on the Tests card's Endoscopy pane: "the scope card should be really big scope" and "no need to wait for scope to be in position to render the image".
// (1) The disc takes all the room the pane leaves it, on every screen: its rule in endo.css is the screen's width and the pane's height less the rows round it, with the 100 px floor
//     (pane-need.ts SCOPE_MIN) and no other cap (the 200 / 300 px caps of the layout sheet are gone). Both views (the esophagus, the stomach) use the one rule.
// (2) The round picture shows at once in both views: no loader, no `data-wait`, nothing that reads where the figure's scope has got to.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { SCOPE_MIN } from '../src/ui/tests/pane-need.ts';

const read = (p: string) => readFileSync(new URL(`../${p}`, import.meta.url), 'utf8');
const css = read('src/ui/tests/endo/endo.css');

test('the Tests pane\'s disc is as big as its room: no cap but the floor', () => {
  const rule = css.match(/\.endo-screen > \.endo-disc \{ --endo-d: ([^;]+);/);
  assert.ok(rule, 'the disc has one size rule');
  assert.equal(rule![1].replace(/\s+/g, ' '), `max(${SCOPE_MIN}px, min(100cqw - 2 * var(--sp-3), 100cqh - var(--endo-chrome)))`, 'the width and the height left, at least the floor');
  assert.ok(!/--endo-disc-max/.test(css), 'no largest size is set anywhere in the sheet');
});

test('the round picture never waits for the figure\'s scope, in either view', () => {
  assert.ok(!existsSync(new URL('../src/ui/tests/endo/EndoWait.tsx', import.meta.url)), 'the loader is gone');
  for (const f of ['EndoPane.tsx', 'GastricView.tsx']) {
    const s = read(`src/ui/tests/endo/${f}`);
    assert.ok(!/useScopeWait|EndoWait|data-wait/.test(s), `${f}: nothing hides the picture`);
  }
  assert.ok(!/endo-wait|data-wait/.test(css), 'no loader rule, and the picture is never faded under one');
  assert.ok(!/\bplaced\b/.test(read('src/ui/tests/endo/scope-state.ts')), 'the card keeps no record of where the figure\'s scope stands');
});
