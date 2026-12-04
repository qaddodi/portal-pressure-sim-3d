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

// (3) Half on a phone grows toward the disc at the sheet's full width, up to Half's cap (the coordinator's word on his ask, 3 Dec 2026): the iPhone 18 Pro's Half disc is about 233 px (130 before), the
//     Pro Max's about 315 (173), with and without a case's bar; the least, and so any scroll, is unchanged; an upright iPad keeps its Half.
test('a phone\'s Half gives the scope its room; nothing scrolls for it and an iPad keeps its Half', async () => {
  const { fitPlace, resolveNeed, scopeWant } = await import('../src/ui/tests/pane-need.ts');
  const { testsPlace, HEAD_H, WANT_CLEAR } = await import('../src/ui/tests/place.ts');
  const { useCase, CASE_OFF } = await import('../src/ui/case/store.ts');
  const { liftedBy } = await import('./sheet-half-rule.ts');
  const PHONES = [{ w: 402, h: 874 }, { w: 440, h: 956 }].map((s) => ({ vp: { ...s, safe: { top: 62, right: 0, bottom: 34, left: 0 } }, d: 'phone-portrait' as const }));
  for (const phase of ['off', 'stop'] as const) {
    useCase.setState({ ...CASE_OFF, phase });
    for (const { vp, d } of PHONES) {
      const base = testsPlace(vp, d, { sheetSize: 0 }), got = fitPlace(vp, d, { sheetSize: 0 }, 'endoscopy', 'liver');
      const [half, full] = got.place.stops!;
      // (the sheet's one Half, the tallest pane's: his pick, 4 Dec 2026, bug hunt S3; it holds the scope's disc at least as large as the scope alone grew it)
      assert.ok(half >= Math.max(base.stops![0], Math.min(full - WANT_CLEAR, HEAD_H + 22 + 62 + 68 + scopeWant(vp.w) + 116)), `${phase} ${vp.w}: Half grows toward the full-width disc, to WANT_CLEAR under Full`);
      assert.ok(half >= base.stops![0], `${phase} ${vp.w}: Half is never under the share it had`);
      // (Mohammad, 4 Dec 2026: "Half stops 100 px under Full": the scope's Half and Full are clearly two stops, or a pane's least lifts the sheet's one Half: his pick, 4 Dec 2026, tests/sheet-half-rule.ts)
      assert.ok(full - half >= WANT_CLEAR || half === base.stops![0] || half === liftedBy(vp.w, vp.h, base.stops![0], base.stops![1]), `${phase} ${vp.w}: Half stands at least ${WANT_CLEAR} px under Full (${half} / ${full})`);
      assert.equal(got.scrollMin, 0, 'nothing scrolls');
      const { leastH } = resolveNeed('endoscopy', { w: vp.w, h: vp.h, organ: 'liver' }, base.stops![0], base.stops![1], HEAD_H);
      assert.equal(leastH, HEAD_H + 22 + 62 + 68 + 100 + 116, 'the least is the disc at its floor');
    }
  }
  useCase.setState({ ...CASE_OFF });
  assert.equal(scopeWant(820), 0, 'an upright iPad keeps its Half');
});
