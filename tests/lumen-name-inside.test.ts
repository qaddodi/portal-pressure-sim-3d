// The vessel's name never crosses the cross-section's edge (Mohammad, 8 Dec 2026: "Can't have the name bleed outside"; "Common hepatic artery" spilled past the circle on his iPhone).
// (Collaterals and shunts have no cross-section: their long names are not drawn in it.) The one rule (charts/lumen/model.ts nameLayout) holds for every vessel's name, every picture size (100 to 176 px), on one to three lines, above the occluded %, with the clot absent and full.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { EDGES } from '../src/engine/hales/portal/topology.js';
import { LUMEN_NUM_Y, LUMEN_R, CARD_FIG_CAP, CARD_FIG_CAP_PHONE, lumenLabel, lumenName, lumenShort, lumenNameY, nameLayout, nameWidth, pictureSize, wordSize } from '../src/ui/charts/lumen/model.ts';
import { asName, inSentence } from '../src/shared/vessel-name.ts';
import { TITLE } from '../src/ui/talk/tool-titles.generated.js';
import { cardFor } from '../src/ui/action/cards.ts';

const names = new Set<string>((EDGES as { id: string; kind?: string }[]).filter((e) => e.kind !== 'collateral' && e.kind !== 'shunt').flatMap((e) => [lumenLabel(e.id), lumenLabel(e.id, null, 'proximal')]));
for (const n of ['Common Hepatic Artery', 'Left Gastric (Coronary) Vein', 'Inferior Mesenteric Vein', 'Right Inferior Phrenic Vein']) names.add(n);

test('every name sits inside the circle at every picture size, from the centre to under a full clot', () => {
  assert.ok(names.size > 30);
  for (const cap of [CARD_FIG_CAP, CARD_FIG_CAP_PHONE]) for (const w of [226, 250, 330, 424, 500]) for (const label of names) {
    const size = pictureSize(w, cap), u = size / 100, px = wordSize(u) * u;
    const nm = nameLayout(label, lumenShort('', label), u, px, LUMEN_NUM_Y - 3);
    assert.ok(nm.short ? nm.lines[0] === lumenShort('', label) : nm.lines.join('').replace(/\s/g, '') === label.replace(/\s/g, ''), 'the full name, or its short one');
    assert.equal(nm.px, px, `${label}: short rather than smaller`);
    assert.ok(nm.lines.length <= 2);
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

test('a long name wraps on two lines or gives its short name rather than spilling: Common hepatic artery on a phone card', () => {
  const size = pictureSize(350, CARD_FIG_CAP_PHONE), u = size / 100, nm = nameLayout('Common hepatic artery', 'CHA', u, wordSize(u) * u, LUMEN_NUM_Y - 3);
  assert.ok(nm.short || nm.lines.length === 2, nm.lines.join('|'));
  assert.equal(lumenShort('', 'Common hepatic artery'), 'CHA');
  assert.equal(lumenShort('LGV_CONF'), 'LGV');
  assert.equal(lumenShort('PV_TRUNK'), 'PV');
});

test('a phone card is 140 px at most, the others 176', () => {
  assert.equal(pictureSize(1000, CARD_FIG_CAP_PHONE), 140);
  assert.equal(pictureSize(1000, CARD_FIG_CAP), 176);
  assert.equal(pictureSize(1000), 176, 'the slide instrument is as it was');
});

test('no vessel name loses a capital: abbreviations and proper names stand in the drawing, the titles and the card (21 Dec: "Ivc", "Portal vein")', () => {
  for (const e of EDGES as { id: string; label?: string }[]) {
    if (!e.label) continue;
    const kept = e.label.match(/\b[A-Z]{2,}\b|Retzius|Rex/g) ?? [];
    for (const said of [lumenLabel(e.id), lumenName(e.id), inSentence(e.label), asName(e.label), TITLE.doppler({ vessel: e.id })]) assert.doesNotMatch(said, /\b(Ivc|ivc|rhv|mhv|lhv|dsrs|rex|retzius)\b/, `${e.id}: ${said}`);
    for (const a of kept) for (const said of [asName(e.label), inSentence(e.label)]) assert.ok(said.includes(a), `${e.id}: ${a} in ${said}`);
  }
  assert.equal(lumenLabel('PV_TRUNK'), 'Portal Vein');
  assert.equal(lumenLabel('IVC_IS'), 'IVC');
  assert.equal(lumenName('REX'), 'meso-Rex bypass');
  assert.equal(lumenLabel('S_DSR'), 'Distal Splenorenal Shunt (DSRS)');
  assert.equal(cardFor({ type: 'edge', id: 'SMV_CONF' })!.title, 'Superior Mesenteric Vein');
});
