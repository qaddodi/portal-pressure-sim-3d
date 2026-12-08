// The vessel's name never crosses the cross-section's edge (Mohammad, 8 Dec 2026: "Can't have the name bleed outside"; "Common hepatic artery" spilled past the circle on his iPhone).
// (Collaterals and shunts have no cross-section: their long names are not drawn in it.) The one rule (charts/lumen/model.ts nameLayout) holds for every vessel's name, every picture size (100 to 176 px), on one to three lines, above the occluded %, with the clot absent and full.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { EDGES } from '../src/engine/hales/portal/topology.js';
import { LUMEN_NUM_Y, LUMEN_R, CARD_FIG_CAP, CARD_FIG_CAP_PHONE, lumenLabel, lumenNameY, nameLayout, nameWidth, pictureSize, wordSize } from '../src/ui/charts/lumen/model.ts';
import { readFileSync } from 'node:fs';

const names = new Set<string>((EDGES as { id: string; kind?: string }[]).filter((e) => e.kind !== 'collateral' && e.kind !== 'shunt').flatMap((e) => [lumenLabel(e.id), lumenLabel(e.id, null, 'proximal')]));
for (const n of ['Common hepatic artery', 'Left gastric (coronary) vein', 'Inferior mesenteric vein', 'Right inferior phrenic vein']) names.add(n);

test('every name sits inside the circle at every picture size, from the centre to under a full clot', () => {
  assert.ok(names.size > 30);
  for (const cap of [CARD_FIG_CAP, CARD_FIG_CAP_PHONE]) for (const w of [226, 250, 330, 424, 500]) for (const label of names) {
    const size = pictureSize(w, cap), u = size / 100, px = wordSize(u) * u;
    const nm = nameLayout(label, u, px, LUMEN_NUM_Y - 3);
    assert.equal(nm.lines.join('').replace(/\s/g, ''), label.replace(/\s/g, ''), 'every word is kept');
    assert.ok(nm.lines.length <= 4);
    for (const occ of [0, 0.03, 0.06, 1]) {
      const c = lumenNameY(occ, nm.rest);
      nm.lines.forEach((t, i) => {
        const y = c + nm.dy[i]!, off = Math.abs(y - 50) + (0.5 * nm.px) / u, half = Math.sqrt(Math.max(0, LUMEN_R * LUMEN_R - off * off));
        assert.ok(nameWidth(t, nm.px) / 2 / u <= half, `${label} (${size}px, occ ${occ}): "${t}" is wider than the circle there`);
      });
    }
    // (above the occluded %, where it rests)
    assert.ok(nm.rest + (nm.lines.length * nm.px * 1.15) / u / 2 <= LUMEN_NUM_Y - 2, `${label}: over the %`);
    assert.ok(nm.px >= 9);
  }
});

test('a long name wraps rather than spilling: Common hepatic artery on a phone card', () => {
  const size = pictureSize(350, CARD_FIG_CAP_PHONE), u = size / 100, nm = nameLayout('Common hepatic artery', u, wordSize(u) * u, LUMEN_NUM_Y - 3);
  assert.ok(nm.lines.length >= 2, nm.lines.join('|'));
});

test('the card hides the name through the one shared drawing; a phone card is 140 px at most, the others 176', () => {
  assert.equal(pictureSize(1000, CARD_FIG_CAP_PHONE), 140);
  assert.equal(pictureSize(1000, CARD_FIG_CAP), 176);
  assert.equal(pictureSize(1000), 176, 'the slide instrument is as it was');
  const css = readFileSync(new URL('../src/ui/action/action.css', import.meta.url), 'utf8');
  assert.match(css, /\.ac-fig\[data-phone\] \.ac-fig-in \{ height: clamp\(100px, 62cqw, 140px\)/);
  assert.match(readFileSync(new URL('../src/ui/action/LumenFigure.tsx', import.meta.url), 'utf8'), /noName/);
});
