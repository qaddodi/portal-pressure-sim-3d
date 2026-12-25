// The scope lens's caption is set as a figure name (Mohammad, 4 Dec 2026: "the labels on the small scope should look better somehow; fix and more look like the labels we use"):
// one stylesheet rule for both (labels.css `.lb .lb-name, .lb-word`), the same custom properties from the one source (type.ts typeVars, lookVars), sentence case, no tracking,
// the letter halo and not a soft shadow. docs/approved/scope-lens.md.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { captionOf } from '../src/ui/scope/scope-caption.ts';

const read = (p: string) => readFileSync(p, 'utf8');

test('the lens caption is a figure name: the names\' own rule and type', () => {
  const lens = read('src/ui/scope/ScopeLens.tsx');
  assert.match(lens, /className="pz-lens-cap lb-word"[^>]*style=\{\{ \.\.\.capType,/, 'the caption carries the names\' class and their custom properties');
  assert.match(lens, /typeVars\(vp\), \.\.\.lookVars\(lookId, vp\)/, 'the sizes and ink come from type.ts, as the label layer\'s do');
  const labels = read('src/scene/labels/labels.css');
  assert.match(labels, /\.lb \.lb-name, \.lb-word \{[^}]*font-size: var\(--lb-f-name\); font-weight: var\(--lb-w-name\); color: var\(--lb-name\)/, 'one rule sets a figure name and the caption');
  assert.match(labels, /\.lb > span, \.lb-word \{[^}]*-webkit-text-stroke: var\(--lb-halo-w\) var\(--lb-halo\)/, 'one rule draws their halo');
  // (the caption's own rules position it and nothing else: no type of their own to drift from the names')
  for (const f of ['src/ui/styles/app-11-deck-visuals.css', 'src/ui/base-overrides.css']) {
    for (const m of read(f).matchAll(/\.pz-lens-cap[^{]*\{([^}]*)\}/g)) {
      assert.doesNotMatch(m[1]!, /font-size|font-weight|letter-spacing|text-transform|color:|text-shadow|-webkit-text-stroke/, `${f} sets the caption's type itself`);
    }
  }
});

test('its words are in sentence case, as the figure\'s names are', () => {
  for (const c of [captionOf(null), captionOf({ metrics: { varix: { present: true, grade: { label: 'Small' } } }, bands: 2 }),
    captionOf({ metrics: { varix: { present: true, grade: { label: 'Large' } } }, bleed: { active: true, site: 'VAR' } })]) {
    assert.match(c, /^[A-Z][a-z]/); assert.equal(c.slice(1), c.slice(1).toLowerCase(), c);
  }
});

// (capture review 94f3447, item 6: "Large varices · bleeding" wrapped to three lines with a dangling "·" across the picture, Variceal bleed 15 and 16, iPhone)
import { placeCaption, CAP_EDGE, CAP_LINE, CAP_HIGHEST } from '../src/ui/scope/scope-caption.ts';
import { interWidth } from '../src/scene/labels/inter-width.ts';
import { LS, fontPx, haloPx } from '../src/scene/labels/type.ts';

const CAPS = ['No varices', ...['None', 'Small', 'Large'].flatMap((g) => [`${g} varices`, `${g} varices · bleeding`, `${g} varices · banded`])];
// (the screens the lens is drawn on, and its radius there: ScopeLens.tsx place(), the size it asks for, and placeLens's squeeze to 60% where the figure is crowded)
const SCREENS = [[402, 874], [440, 956], [874, 402], [956, 440], [820, 1180], [1024, 1366], [1180, 820], [1280, 800], [1440, 900], [1728, 1117]] as const;
const wanted = (w: number, h: number) => Math.round(Math.min(150, Math.max(70, Math.min(w, h) * 0.18)));

test('the lens caption is never broken by the browser, never leaves a dot dangling, and stays inside the disc, on every screen and lens size', () => {
  let n = 0;
  for (const [w, h] of SCREENS) {
    const px = fontPx(LS.NAME.size, { w, h }), halo = haloPx(), R0 = wanted(w, h);
    for (const r of [R0, Math.round(R0 * 0.8), Math.round(R0 * 0.6)]) for (const cap of CAPS) {
      const p = placeCaption(cap, r, px, halo), at = `${cap} r ${r} at ${w}x${h}`;
      assert.ok(p.lines.length <= 2, at);
      for (const l of p.lines) assert.doesNotMatch(l, /^\s*·|·\s*$/, `${at}: a dangling dot`);
      assert.equal(p.lines.join(' · '), cap, `${at}: the words are the caption's`);
      if (!p.inside) { assert.equal(p.lines.length, 1, at); continue; }
      // (every line's box, halo and all, inside the disc with its edge air)
      p.lines.forEach((l, i) => {
        const half = interWidth(l, px, 600) / 2 + halo / 2, top = p.top + i * px * CAP_LINE, bot = top + px * CAP_LINE;
        for (const y of [top, bot]) assert.ok(Math.hypot(half, y) <= r - CAP_EDGE + 1e-6, `${at}: "${l}" runs past the disc`);
      });
      // (at the size the lens asks for, the words keep to its foot and leave the middle to the picture)
      if (r === R0) assert.ok(p.top >= CAP_HIGHEST * r - 1e-6, `${at}: climbs into the picture's middle`);
      n++;
    }
  }
  assert.ok(n > 200);
});

test('the caption\'s lines are laid in code, never by the browser', () => {
  const css = read('src/ui/base-overrides.css') + read('src/ui/styles/app-11-deck-visuals.css');
  for (const m of css.matchAll(/\.pz-lens-cap[^{]*\{([^}]*)\}/g)) assert.doesNotMatch(m[1]!, /white-space: normal|max-width/);
  assert.doesNotMatch(read('src/ui/scope/ScopeLens.tsx'), /maxWidth: Math\.round\(placed\.r/);
});
