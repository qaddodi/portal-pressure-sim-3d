// The figure key stands beside the slide pill, joined to it as one island, on every screen (Mohammad, 2 Dec 2026, option B of the lens key study; it replaced the
// docking ladder of 19 Nov). Its sizes are still the pill's (LABEL_STYLE.KEY). Judged on each screen and for keys of every size.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { isSideways } from '../src/ui/layout/card-rules.ts';
import { placeKey, keyTransform, dockKey, keyFontPx, keyVars, keyRoom, pillBox, pillReach } from '../src/scene/labels/key-dock.ts';
import { hits } from '../src/scene/labels/geometry.ts';
import { LS } from '../src/scene/labels/type.ts';
import { keyModel, KEY_LENSES } from '../src/scene/labels/key.ts';

const S = (top = 0, right = 0, bottom = 0, left = 0) => ({ top, right, bottom, left });
const SCREENS = {
  mac: { w: 1440, h: 900, safe: S() }, 'mac-small': { w: 1280, h: 720, safe: S() },
  'ipad-landscape': { w: 1180, h: 820, safe: S(24, 0, 20, 0) }, 'ipad-portrait': { w: 820, h: 1180, safe: S(24, 0, 20, 0) },
  'iphone-portrait': { w: 393, h: 852, safe: S(59, 0, 34, 0) }, 'iphone-landscape': { w: 852, h: 393, safe: S(0, 59, 21, 59) },
} as const;

for (const [name, vp] of Object.entries(SCREENS)) {
  test(`${name}: the key stands joined to the slide pill, on the screen, never over it, whatever its size (one rule, no ladder)`, () => {
    const pill = pillBox(vp), side = isSideways(vp.w, vp.h);
    const ats = new Set<string>();
    // (a key is never wider than its room where the pill stands in the card: its rows wrap, key-dock.ts keyRoom)
    const room = keyRoom(vp) ?? Infinity;
    for (const want of [{ w: 120, h: 40 }, { w: 230, h: 44 }, { w: 330, h: 28 }, { w: 180, h: 60 }]) {
      const size = { w: Math.min(want.w, room), h: want.h }, d = dockKey({ vp, size }), b = d.box;
      ats.add(d.at);
      assert.ok(b.x0 >= -0.5 && b.y0 >= -0.5 && b.x1 <= vp.w + 0.5 && b.y1 <= vp.h + 0.5, `${name} ${size.w}: inside the screen (${JSON.stringify(b)})`);
      assert.ok(!hits(b, pill) || b.x1 <= pill.x0 + 0.5 || b.y1 <= pill.y0 + 0.5, `${name} ${size.w}: never over the pill`);
      if (side) { assert.equal(d.at, 'on-pill'); assert.equal(b.y1, pill.y0); assert.equal(b.x1, pill.x1); }
      else { assert.equal(d.at, 'beside-pill'); assert.equal(b.x1, pill.x0); assert.equal(b.y1, pill.y1); assert.ok(b.y1 - b.y0 >= pill.y1 - pill.y0 - 0.5, 'at least the pill\'s height'); }
    }
    assert.equal(ats.size, 1, `${name}: one place for every key (${[...ats].join(', ')})`);
  });
}

test('a recording\'s Stop widens the pill to the left: the key moves with it and stays joined', () => {
  const vp = SCREENS.mac, a = dockKey({ vp, size: { w: 200, h: 40 } }), b = dockKey({ vp, size: { w: 200, h: 40 }, more: 44 });
  assert.equal(a.box.x0 - b.box.x0, 44); assert.equal(b.box.x1, pillBox(vp, 44).x0);
});

test('the key speaks at the slide pill\'s own type size on one line (clamp 14 to 17 px, 1.6 pzh), the same for a scale and for swatches; 12 px in the two-line form', () => {
  assert.equal(keyFontPx(SCREENS['iphone-portrait'], false), 12);
  assert.equal(keyFontPx(SCREENS['iphone-landscape'], true), 12);
  assert.equal(keyFontPx(SCREENS['ipad-portrait'], true), 12);
  const mac = keyFontPx(SCREENS.mac, false);
  assert.equal(keyFontPx(SCREENS.mac, true), mac, 'a scale and swatches at one size (the scale was 12 px against the count\'s 14.4, 2 Dec)');
  assert.ok(Math.abs(mac - Math.min(17, Math.max(14, 1.6 * 9))) < 1e-9, 'a 900 px screen: 1.6 of 9 px, the count\'s own');
  assert.equal(keyFontPx(SCREENS['mac-small'], true), 14, 'never under the pill\'s 14 px');
  const v = keyVars(SCREENS.mac, true);
  assert.equal(v['--lb-key-bar-w'], `${LS.KEY.GRAD.barW}em`); assert.equal(keyVars(SCREENS.mac, false)['--lb-key-bar-w'], `${LS.KEY.BAR.w}em`);
  assert.equal(v['--lb-key-pad'], '0em 14px 0em 14px', 'the pill\'s end rhythm on its left, 14 px to the hairline on its right (option B)');
});

test('every lens\'s key stays one pill: a name and either a scale or swatches', () => {
  for (const lens of KEY_LENSES) { const k = keyModel(lens, 'light')!; assert.ok(k.name && (k.scale || k.swatches)); }
});

test('Mohammad 23 Nov (option 2), kept by option B (2 Dec): the key beside the pill is at least as tall as the pill, the same row, and the two share one glass with square inner corners', async () => {
  const fs = await import('node:fs');
  for (const vp of Object.values(SCREENS)) { const d = dockKey({ vp, size: { w: 100, h: 20 } }); if (d.at === 'beside-pill') assert.equal(d.minH, pillBox(vp).y1 - pillBox(vp).y0); }
  const css = fs.readFileSync('src/scene/labels/labels.css', 'utf8');
  assert.match(css, /\.lb-key \{[^}]*border-radius: var\(--r-card, 16px\);[^}]*min-height: var\(--lb-key-minh, 0\);/);
  const dk = fs.readFileSync('src/ui/deck-ui.css', 'utf8');
  assert.match(dk, /padding-bottom: calc\(var\(--pill-room\) \+ var\(--key-rise, 0px\)\)/, 'the words card keeps room for a tall key, decided before it shows (keyRise)');
});

test('one control (Mohammad, 2 Dec: "the pill should expand to include the lens legend"): the pill\'s glass reaches exactly to the key\'s edges on every screen, and draws back with no key', () => {
  for (const [name, vp] of Object.entries(SCREENS)) {
    const room = keyRoom(vp) ?? Infinity;
    for (const want of [{ w: 120, h: 40 }, { w: 230, h: 44 }, { w: 180, h: 60 }]) {
      const size = { w: Math.min(want.w, room), h: want.h }, d = dockKey({ vp, size }), b = d.box, pill = pillBox(vp), r = pillReach(vp, { w: b.x1 - b.x0, h: b.y1 - b.y0 });
      // (the face: the pill's box grown by the reach, left and up)
      const face = { x0: pill.x0 - r.l, y0: pill.y0 - r.t, x1: pill.x1, y1: pill.y1 };
      assert.ok(face.x0 <= b.x0 + 0.5 && face.y0 <= b.y0 + 0.5 && face.x1 >= b.x1 - 0.5 && face.y1 >= b.y1 - 0.5, `${name} ${want.w}: the key stands inside the glass`);
      assert.ok(Math.abs(face.x0 - Math.min(b.x0, pill.x0)) < 0.5 && Math.abs(face.y0 - Math.min(b.y0, pill.y0)) < 0.5, `${name} ${want.w}: the glass ends at the key's edge`);
    }
    assert.deepEqual(pillReach(vp, null), { l: 0, t: 0 }, `${name}: no key, no reach`);
  }
});

test('a key that leaves (the next slide has none) keeps its corner, height, join and width while it fades: never moved out from under the glass, never rewrapped', async () => {
  const fs = await import('node:fs');
  for (const [name, vp] of Object.entries(SCREENS)) {
    const vars = new Map<string, string>(), attrs = new Map<string, string>(), d = dockKey({ vp, size: { w: 120, h: 40 } });
    const r = { tx: '', root: { style: { transform: '', getPropertyValue: (n: string) => vars.get(n) ?? '', setProperty: (n: string, v: string) => void vars.set(n, v) },
      getAttribute: (n: string) => attrs.get(n) ?? null, setAttribute: (n: string, v: string) => void attrs.set(n, v), removeAttribute: (n: string) => void attrs.delete(n) } };
    const stands = () => [r.root.style.transform, vars.get('--lb-key-minh'), attrs.get('data-at')];
    placeKey(r, d);
    assert.deepEqual(stands(), [keyTransform(d.box), `${d.minH}px`, d.at], name);
    placeKey(r, null);
    assert.deepEqual(stands(), [keyTransform(d.box), `${d.minH}px`, d.at], `${name}: leaving, it stays where it stood`);
  }
  assert.match(fs.readFileSync('src/scene/labels/labels.css', 'utf8'), /\.lb-key-out \{[^}]*width: max-content;/);
});
