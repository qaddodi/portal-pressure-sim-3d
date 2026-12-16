// A lens's name in a slide's words ("colored by origin", "flow", "velocity") wears the lens's key colour mixed toward the text by the look's share (--lens-k, css3d-over-2d.css),
// so every lens reads 4.5:1 on the card, the raised fills and the page in all five looks (16 Dec review COL-04: it was a fixed 72 %, 2.38 to 4.34). The same walk for the level name's
// ink (--site-k) is scripts/contrast-pairs.mjs (the `site-ink` ink); this one walks the lenses, whose colour is written per word at run time (ui/text/lens-tone.ts).
import test from 'node:test';
import assert from 'node:assert/strict';
import { resolve, ratio, GROUNDS, NEED } from '../scripts/contrast-pairs.mjs';
import '../src/looks/looks.ts';
import { LOOK_IDS, tokensOfLook } from '../src/ui/charts/looks2d/theme-tokens.js';
import { lensTone } from '../src/ui/text/lens-tone.ts';
import { LENS_IDS } from '../src/scene/lenses/model.ts';

test('every lens name in a slide reads 4.5:1 on every ground in every look', () => {
  const bad: string[] = [];
  let n = 0;
  for (const look of LOOK_IDS as string[]) {
    const vars = Object.fromEntries(Object.entries(tokensOfLook(look)).filter(([, v]) => v != null)) as Record<string, string>;
    const k = vars['lens-k'];
    assert.match(k ?? '', /^\d+%$/, `${look} has a lens share`);
    for (const lens of LENS_IDS) {
      const tone = lensTone(lens, look as never);
      if (!tone) continue;
      const fg = resolve(`color-mix(in srgb, ${tone} ${k}, var(--text))`, vars);
      assert.ok(fg, `${look} ${lens} resolves`);
      for (const g of GROUNDS) {
        n++;
        const r = ratio(fg!, resolve(`var(--${g})`, vars)!);
        if (r < NEED) bad.push(`${look} ${lens} on ${g}: ${r}`);
      }
    }
  }
  assert.ok(n > 150, `${n} pairs judged`);
  assert.deepEqual(bad, [], 'a lens colour under 4.5:1 as a word: raise lens-k\'s step toward the text for that look in theme-tokens.js');
});
