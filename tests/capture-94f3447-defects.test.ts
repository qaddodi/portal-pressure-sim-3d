// Capture review 94f3447, the clear defects, each pinned as the general rule it broke (Node only):
//   S10  the hepatic artery's resistive index is ONE number, read from the reading's own beat, never from the strip's visible sweep (0.66 on a Mac's 6 s, 0.67 on an iPhone's 3 s)
//   S11  a unit joins its number in one place: "64%", never "64 %" (the header wrote the space, the words did not)
//   S15  a table's key explains the marks its cells print, and a varix under the none cut-off is the word "None" in every row
//   S16  a criteria card that is a plain list holds no lens key (Encephalopathy 4 and 5 wore "Raw · Clear · HA · Sys")
//   Ascites 7  the albumin in a card's header says "serum" where an ascitic albumin stands beside it
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { arteryRI, resistive } from '../src/ui/tests/doppler/copied/doppler-tables.copied.js';
import { tightUnit, unitAfter, withUnit } from '../src/ui/charts/fmt.ts';
import { tableModel } from '../src/ui/talk/table-model.ts';
import type { ResolvedRow } from '../src/ui/talk/table-model.ts';
import { cardHoldsKey, cardKeyAt, copiedSlideOf, keyCardStands, labelsAt } from '../src/scene/labels/deck-link.ts';
import { UI } from '../src/ui/strings.generated.ts';
import { loadBuiltin } from '../src/decks/registry.ts';
import { stopsOf } from '../src/ui/deck/presenter-machine.ts';
import { dataKeys } from '../src/ui/cards/keep.ts';
import { tileOf } from '../src/ui/deck/from2d/table-marks.js';

const read = (p: string) => readFileSync(new URL(`../${p}`, import.meta.url), 'utf8');
const walk = (d: string): string[] => readdirSync(d).flatMap((n) => { const p = join(d, n); return statSync(p).isDirectory() ? walk(p) : /\.(ts|tsx|js)$/.test(n) ? [p] : []; });

test('S10: the artery\'s index is the reading\'s own beat when it has one, and the window\'s extremes only before the first whole beat', () => {
  assert.equal(resistive(80, 30), 0.625);
  assert.equal(resistive(80, -5), 1, 'a reversed diastole counts as zero flow');
  assert.equal(resistive(0.2, 0), 0, 'no flow: none');
  const beat = { beatPi: 0.5, beatHi: 80, beatLo: 30, vmax: 100, vmin: 10 };
  assert.equal(arteryRI(beat), 0.625, 'the beat, not the 3 s window (0.9)');
  assert.equal(arteryRI({ ...beat, beatPi: -1 }), 0.9, 'no whole beat yet: the window');
  // the three places that print it read that one function, and the calipers stand on the beat (not the sweep's window) on an artery as on a portal vein
  const model = read('src/ui/tests/doppler/model.ts'), reading = read('src/ui/tests/doppler/copied/doppler-reading.copied.js');
  assert.match(model, /const ri = arteryRI\(r\)/, 'the tile');
  assert.match(reading, /const ri = arteryRI\(r\);/, 'the pattern line');
  assert.match(model, /\(kind === 'portal' \|\| kind === 'artery'\) && r && r\.beatPi >= 0/, 'the calipers\' working');
  assert.doesNotMatch(model, /Math\.max\(0, cal\.pi\)/, 'the working no longer takes the index from the sweep window\'s pulsatility');
});

test('S11: one rule for the space between a number and its unit, said once in charts/fmt.ts', () => {
  assert.equal(withUnit('64', '%'), '64%');
  assert.equal(withUnit('64', '% of healthy'), '64% of healthy');
  assert.equal(withUnit('53', 'K'), '53K');
  assert.equal(withUnit('21.3', 'mmHg'), '21.3 mmHg');
  assert.equal(withUnit('3', ''), '3');
  assert.ok(tightUnit('%') && tightUnit('% of healthy') && !tightUnit('mmHg') && !tightUnit(''));
  assert.equal(unitAfter('% fall'), '% fall');
  // no file but fmt.ts re-decides it: each of these once was a private copy of the rule
  const own = /startsWith\('%'\)|\[0\] === '%'|=== '%' \? '%' :|\? '%' : ` \$\{/;
  const hits = walk('src').filter((f) => !f.endsWith('src/ui/charts/fmt.ts') && !f.startsWith('src/engine/') && own.test(readFileSync(f, 'utf8')));
  assert.deepEqual(hits, [], 'a unit is joined to its number by fmt.ts withUnit / unitAfter');
  // the header's unit stands on its number as the tile's does
  assert.match(read('src/ui/cards/TilesCard.tsx'), /tightUnit\(x\.head\.unit\) \? ' pct' : ''/);
  assert.match(read('src/ui/styles/app-11-deck-visuals.css'), /\.pz-hi\.pct \{ column-gap: \.06em; \}/);
});

const healthy = { pv: 6, whvp: 6, fhvp: 3, ivc: 3, ra: 3, hvpg: 3, ppg: 3, asc: 0, saag: 0, tp: 0, varix: 2 };
const bigger = { ...healthy, hvpg: 12, varix: 6 };
const row = (id: string, f: Record<string, number> | null, o: object = {}): ResolvedRow => ({ spec: { id, ...o }, i: 1, f, title: id, kicker: 'Levels' });

test('S15: a key names only the marks the table prints; a varix under the none cut-off is "None" in every row', () => {
  const m = tableModel({ cols: ['hvpg', 'varix'], asc: false, of: ['a', 'b', 'c'] }, [row('a', healthy, { ref: true }), row('b', healthy), row('c', bigger)]);
  const varix = (r: number) => m.rows[r]!.cells[1]!;
  assert.equal(varix(0).kind, 'ref'); assert.equal(varix(0).text, 'None');
  assert.equal(varix(1).kind, 'floor', 'a row with no varix says so as the reference does, not with the level dash'); assert.equal(varix(1).text, 'None');
  assert.equal(varix(2).kind, 'dir'); assert.equal(m.rows[2]!.cells[0]!.arrow, 2);
  assert.match(m.legend, /^↑ above normal; a red ↑ is past the red cut-off; • within normal/, 'single arrows only since d8cbed254, 16 Dec: the key names ↑, what a red one is, and the dot; no double arrow');
  assert.doesNotMatch(m.legend, /↓/, 'no cell is below normal: the key does not explain ↓ or ↓↓');
  // only a row against normal and above it: one arrow, no double arrows, no dash
  const one = tableModel({ cols: ['hvpg'], asc: false, of: ['a', 'b'] }, [row('a', healthy), row('b', { ...healthy, hvpg: 7 })]);
  assert.equal(one.legend, '↑ above normal; • within normal.');
  const two = tableModel({ cols: ['hvpg'], asc: false, of: ['a'] }, [row('a', { ...healthy, hvpg: 3 })]);
  assert.doesNotMatch(two.legend, /↑/, 'a table of one level cell has no arrows to explain');
  // compared with a first row: higher and lower are named only when a cell is
  const rel = tableModel({ vs: 'first', cols: ['hvpg'], of: ['a', 'b'] }, [row('a', bigger, { ref: true }), row('b', { ...bigger, hvpg: 8 })]);
  assert.match(rel.legend, /^↓ lower than /);
  assert.doesNotMatch(rel.legend, /↑ higher|↑↑/);
});

test('S16: the West Haven grades and the precipitants are plain lists: no lens key in the card, the figure\'s key stands on the pill', async () => {
  const d = (await loadBuiltin('encephalopathy'))!, stops = stopsOf(d), data = dataKeys(d, stops);
  for (const id of ['grade', 'trigger']) {
    const i = stops.findIndex((s) => s.kind === 'slide' && s.slide.id === id);
    assert.ok(i >= 0, id);
    assert.equal(data[i]?.kind, 'ladder', `${id}: its list is the data card`);
    assert.equal(keyCardStands(stops, 'encephalopathy', data[i]), false, `${id}: a plain list is no home for a key`);
    assert.equal(cardKeyAt(stops, i, null, keyCardStands(stops, 'encephalopathy', data[i])), null, `${id}: no key row in the card`);
    assert.equal(labelsAt(stops, { stop: i, beat: 0 }, 'encephalopathy', data).key, 'firstpass', `${id}: the figure still wears First pass, and its key stands once, on the pill`);
  }
});

test('S16, everywhere: across every talk a plain criteria list never holds a key, and a card that reads the model still does', async () => {
  let lists = 0, live = 0;
  for (const { id } of UI.decks) {
    const d = (await loadBuiltin(id))!, stops = stopsOf(d), data = dataKeys(d, stops);
    stops.forEach((st, i) => {
      if (st.kind !== 'slide' || !data[i]) return;
      const from = stops[data[i]!.from];
      if (!from || from.kind !== 'slide') return;
      const copied = copiedSlideOf(id, from.slide);
      if (((copied?.tool ?? from.slide.tool) as { kind?: string } | undefined)?.kind !== 'criteria') return;
      const stands = keyCardStands(stops, id, data[i]);
      if (cardHoldsKey(from.slide, copied)) { live++; assert.equal(stands, data[i]!.kind === 'ladder', `${id}/${st.slide.id}: a criteria card with live rows keeps the key row`); }
      else { lists++; assert.equal(stands, false, `${id}/${st.slide.id}: a plain list holds no key`); assert.equal(cardKeyAt(stops, i, null, stands), null, `${id}/${st.slide.id}`); }
    });
  }
  assert.ok(lists >= 2, `${lists} plain criteria lists`);
  assert.ok(live >= 1, `${live} live criteria cards`);
});

test('Ascites 7: the albumin that stands beside an ascitic albumin is called serum albumin in the card\'s header', () => {
  assert.equal(tileOf('salb').n, 'Serum albumin');
  assert.equal(tileOf('aalb').n, 'Ascitic albumin');
});
