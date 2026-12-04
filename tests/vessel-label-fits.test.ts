// The Doppler's vessel button names the vessel whole (Mohammad, 4 Dec, iPhone, Tests > Doppler showed "Common h..."): "When there is no space for the name of the vessel in the drop down
// selector it should use abbreviated name CHA RHA RPV RHV etc". The full name when it fits, else the vessel's one abbreviation (the probe table's `short`, which the Doppler's strip and foot
// also read), never an ellipsis and never cut. Node only: the rule from vessel-groups.ts across every vessel and every room, the stylesheet, and the component.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { PROBES } from '../src/ui/tests/doppler/copied/doppler-tables.copied.js';
import { VESSEL_GROUPS, vesselLabel, vesselName, vesselShort } from '../src/ui/tests/doppler/vessel-groups.ts';
import { measure } from '../src/ui/charts/measure.ts';

const ROOT = new URL('../src/', import.meta.url).pathname;
const IDS = (PROBES as { id: string }[]).map((p) => p.id);
const SIZE = 16, WEIGHT = 600;   // (the button's type: doppler-card.css .dop-head > .dop-vessel, --dop-read 16 px at 600)
// The least room the head leaves the vessel's words on the devices we design for (iPhone 18 Pro, 402 pt, upright: the 4 Dec screenshot shows the button from 20 to 133 pt beside the display and the
// two tools, 113 px less the 16 px chevron and its 4 px gap). A phone on its side opens the card at 45% of 874 pt (393 px, tests/place.ts sidewaysWidth), as wide as upright; Pro Max, iPad and Mac are wider.
const LEAST_ROOM = 88;

test('every vessel has an abbreviation, and the ones he named are the standard ones', () => {
  for (const id of IDS) assert.ok(vesselShort(id).length > 0 && !/…|\.\.\.$/.test(vesselShort(id)), id);
  assert.equal(vesselShort('A_HEP'), 'CHA'); assert.equal(vesselShort('A_HR'), 'RHA'); assert.equal(vesselShort('PVH_R'), 'RPV');
  assert.equal(vesselShort('RHV_IVC'), 'RHV'); assert.equal(vesselShort('PV_TRUNK'), 'MPV'); assert.equal(vesselShort('LHV_IVC'), 'LHV');
});

test('the full name when it fits, else the abbreviation, on the row with the controls at every room from the iPhone 18 Pro\'s to a Mac\'s; never an ellipsis', () => {
  for (const id of IDS) for (let room = LEAST_ROOM; room <= 400; room += 1) {
    const l = vesselLabel(id, room, SIZE, WEIGHT), full = measure(vesselName(id), SIZE, WEIGHT);
    assert.doesNotMatch(l.text, /…|\.\.\.$/, `${id} at ${room} px`);
    assert.equal(l.wrap, false, `${id} at ${room} px: the vessel stays on the row with the controls`);
    assert.ok(measure(l.text, SIZE, WEIGHT) <= room + 0.5, `${id} at ${room} px: "${l.text}" is ${measure(l.text, SIZE, WEIGHT).toFixed(1)} px, wider than its room`);
    assert.equal(l.short, full > room + 0.5, `${id} at ${room} px: the full name is shown exactly when it fits`);
  }
  assert.deepEqual(vesselLabel('A_HEP', 92, SIZE, WEIGHT), { text: 'CHA', short: true, wrap: false }, 'the screenshot\'s case: Common hepatic artery on an iPhone 18 Pro reads CHA');
  assert.deepEqual(vesselLabel('A_HEP', 300, SIZE, WEIGHT), { text: 'Common hepatic artery', short: false, wrap: false }, 'with room it is the full name');
});

// The narrowest the card can be: a sideways phone's card dragged to its least, 320 px (tests/place.ts sidewaysWidth), 12 px padding all round (app-06-plate.css, phone-side .dock-pane), so a
// 296 px row. Beside the vessel: the display (its three words at 12 px 600, 4 px padding each side in a narrow card, 2 px gaps, 3 px inset), 4 px, the ⇅ (44), 4 px, the sweep (44), and the row's
// 4 px gap; the vessel's own chevron is 16 px and its gap 4. These are set from the advance widths, which run wider than the phone draws them, so the room here is the least it can be.
const MIN_ROW = 320 - 2 * 12, CHEV = 16 + 4;
const BESIDE = ['Spectrum', 'Color', 'Variance'].reduce((a, w) => a + measure(w, 12, 600) + 8, 0) + 2 * 2 + 2 * 3 + 4 + 44 + 4 + 44 + 4;
test('at every width from the narrowest card to a Mac\'s, every vessel\'s words are set whole on their line; the row wraps only when even the abbreviation has no room beside the controls', () => {
  for (const id of IDS) for (let row = MIN_ROW; row <= 1200; row += 1) {
    const beside = row - BESIDE - CHEV, alone = row - CHEV, l = vesselLabel(id, beside, SIZE, WEIGHT, alone), w = measure(l.text, SIZE, WEIGHT);
    assert.doesNotMatch(l.text, /…|\.\.\.$/, `${id} at a ${row} px row`);
    assert.ok(w <= (l.wrap ? alone : beside) + 0.5, `${id} at a ${row} px row: "${l.text}" (${w.toFixed(1)} px) is wider than its line (${(l.wrap ? alone : beside).toFixed(1)} px)`);
    assert.equal(l.wrap, measure(vesselShort(id), SIZE, WEIGHT) > beside + 0.5, `${id} at a ${row} px row: it wraps exactly when the abbreviation has no room beside the controls`);
  }
  const css = readFileSync(`${ROOT}ui/tests/doppler/doppler-card.css`, 'utf8');
  assert.match(css, /\.dop \.dop-head \{ display: flex; flex-wrap: wrap;/, 'the row may wrap, so a vessel with no room beside the controls takes its own line');
  assert.match(css, /\.dop-head > \.dop-btns \{[^}]*margin-left: auto;/, 'the controls keep the right edge when they wrap');
  assert.match(css, /\.dop-vessel > span \{ flex: none; white-space: nowrap; \}/, 'the words are set whole: the button never squeezes them');
});

test('the button reads the rule, the open list keeps the full names, and no rule cuts or ellipses the words', () => {
  const menu = readFileSync(`${ROOT}ui/tests/doppler/VesselMenu.tsx`, 'utf8');
  assert.match(menu, /const label = vesselLabel\(value, room\.beside, type\.size, type\.weight, room\.alone\)/);
  assert.match(menu, /<span data-short=\{label\.short \|\| undefined\}>\{label\.text\}<\/span>/);
  assert.doesNotMatch(menu, /<span>\{vesselName\(value\)\}<\/span>/);
  for (const g of VESSEL_GROUPS) for (const v of g.vessels) assert.equal(v.name, vesselName(v.id), 'the list names each vessel in full');
  const css = readFileSync(`${ROOT}ui/tests/doppler/doppler-card.css`, 'utf8');
  const rules = css.split('}').filter((r) => /\.dop-v(essel|btn|i|menu)\b/.test(r.split('{')[0] ?? ''));
  for (const r of rules) assert.doesNotMatch(r, /text-overflow:\s*ellipsis|text-overflow:\s*clip/, `no ellipsis: ${r.trim().slice(0, 80)}`);
  for (const r of rules.filter((r) => /\.dop-vessel > span|\.dop-vi\b/.test(r.split('{')[0] ?? ''))) assert.doesNotMatch(r, /overflow:\s*hidden/, `no cut: ${r.trim().slice(0, 80)}`);
});
