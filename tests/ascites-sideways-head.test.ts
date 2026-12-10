// Ascites on a phone held sideways (Mohammad's pick 3A, 10 Dec 2026, re-audit B3f; mocks /mnt/project-files/look-fixes-reaudit-10dec/3-ascites-sideways.png):
// (1) the head stands across both columns: its Seg takes its words' width (about 212 px at the phone's 14 px) and the left column is 177 px on an iPhone 18 Pro, so in that column it ran past
//     it, over the right column's first row; (2) the right column, now under the head, stays no taller than the left, so the pane keeps its height (the Abdomen view gains nothing);
// (3) the Fluid balance view's screen is the card's own height there (no cap, nothing scrolls inside it) while it is on, and held to the pane again only after its fade, so the pane scrolls once.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import postcss from 'postcss';
import { NEEDS, fitPlace, sideCol } from '../src/ui/tests/pane-need.ts';

// (the sheet's rules, parsed: each selector's declarations)
const decls = new Map<string, Map<string, string>>();
postcss.parse(readFileSync(new URL('../src/ui/tests/abdomen/abdomen.css', import.meta.url), 'utf8')).walkRules((r) => {
  const m = decls.get(r.selector) ?? new Map<string, string>(); r.walkDecls((d) => { m.set(d.prop, d.value); }); decls.set(r.selector, m);
});
const rule = (sel: string): Map<string, string> => { const m = decls.get(sel); assert.ok(m, `the rule ${sel}`); return m; };
const parts = (v: string | undefined): string[] => (v ?? '').split(/,\s*(?![^()]*\))/).map((x) => x.trim());
const PHONES = [{ name: 'iPhone 18 Pro', w: 874, h: 402 }, { name: 'iPhone 18 Pro Max', w: 956, h: 440 }].map((p) => ({ ...p, vp: { w: p.w, h: p.h, safe: { top: 0, right: 62, bottom: 21, left: 62 } } }));

test('sideways, the head stands across both columns and the rows start under it', () => {
  assert.equal(rule('.ab[data-side] > .ab-head').get('grid-area'), '1 / 1 / 2 / 3');
  assert.equal(rule('.ab[data-side] > .ab-sets').get('grid-area'), '2 / 2 / 5 / 3');
  // (the Seg's words at the phone's 14 px, 600, each with 12 px a side, two parts, a 2 px gap, 3 px of track a side: wider than one column on both phones, which is why it spans)
  for (const p of PHONES) {
    const f = fitPlace(p.vp as never, 'phone-landscape', {}, 'abdomen', 'liver');
    assert.ok(f.side, `${p.name}: two columns`);
    assert.ok(sideCol(f.place.rect.w) < 205, `${p.name}: one column (${sideCol(f.place.rect.w)}) is narrower than the head's Seg`);
  }
});

test('sideways, the right column under the head is no taller than the left: the pane keeps its height', () => {
  const side = NEEDS.abdomen.kind === 'fixed' ? NEEDS.abdomen.side! : null;
  assert.ok(side);
  for (const p of PHONES) {
    const f = fitPlace(p.vp as never, 'phone-landscape', {}, 'abdomen', 'liver');
    const i = { w: Math.round(f.place.rect.w), h: p.h, organ: 'liver' as const, note: false, tight: true };
    // the left column at the belly's floor: head 50, 8, the screen 96 + 16, 8, the figures 72, 8, Drain 44
    assert.equal(side(i, f.place.rect.w), 50 + 8 + 96 + 16 + 8 + 72 + 8 + 44, `${p.name}: the pane is the left column's height, as before`);
  }
});

test('sideways, the Fluid balance screen is the card\'s own height while it is on, and the pane\'s again only once its fade is done', () => {
  const on = rule('.ab[data-side] > .ab-fv[data-on]'), off = rule('.ab[data-side] > .ab-fv');
  assert.equal(on.get('max-height'), 'none'); assert.equal(on.get('overflow'), 'visible');
  assert.equal(off.get('max-height'), 'calc(100% - var(--ab-hd) - var(--ab-gap))');
  assert.ok(parts(off.get('transition')).includes('max-height 0s linear var(--d-small)'), 'held to the pane after the fade, never while the card is still showing');
  assert.ok(parts(off.get('transition')).includes('opacity var(--d-small) var(--ease)'), 'the crossfade is kept');
  assert.ok(parts(on.get('transition')).includes('max-height 0s'), 'free at once when it comes in');
});
