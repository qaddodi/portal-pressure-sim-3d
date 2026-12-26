// The data card's tiles. tests/fixtures/tiles-baseline.json (the retired generator, --from a checkout) holds what the tile modules (table-marks.js, card-tiles.js,
// num.js, vital-read.js) give for every slide of the decks H to P that has tiles or an instrument with readings in its header, on the engine's state of that slide: which tiles, and per tile its
// name, number, unit, rating class and word, scale bar and "from" line. The 3D tiles (src/ui/cards/tile-model.ts, which TilesCard draws) must equal it, on the recorded engine's numbers and, for
// the HVPG talk, on the numbers of this app's own engine replaying the talk. No browser.
import { shownBy } from '../src/ui/deck/kit/card-tiles.js';
import { PSG } from '../src/engine/hv-flag.ts';
import { loadSource } from '../src/decks/source.ts';
import { test } from 'node:test';
import { OWN_3D_SLIDES } from './own-slides.ts';
import { goneEarlier, MOVED_SLIDES } from './retired-talks.ts';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createCore } from '../src/engine/hales/host/worker-core.js';
import { HP_IDS, loadHpDeck } from '../src/decks/hp/index.ts';
import { chainOf, sequencer, changes, type Fp } from '../src/decks/hp/numbers.ts';
import { tilesAt, tileView, tileVal, ratedShown } from '../src/ui/cards/tile-model.ts';
import type { CopiedDeck } from '../src/decks/hp/types.ts';
import { hpNumbers, inPlayDecks } from './engine-departures.ts';
import { HP_LOADERS } from '../src/decks/hp/raw.ts';
import { showsLadder } from '../src/decks/overlay/ladder.ts';
import { INSTRUMENT_CARDS } from '../src/decks/overlay/instruments.ts';

interface Row { id: string; phone: boolean; tips: boolean; toolOnly: boolean; keys: string[]; head: string[]; tiles: Record<string, unknown>[] }
const tilesBaseline = JSON.parse(readFileSync(new URL('./fixtures/tiles-baseline.json', import.meta.url), 'utf8')) as { decks: Record<string, Row[]> };
// (the numbers are in the slide order; a talk a review moved a slide of is joined to them by slide id, scripts/play-order.mjs)
const nums = JSON.parse(readFileSync(new URL('./fixtures/decks-hp-numbers.json', import.meta.url), 'utf8')) as { decks: Record<string, { id: string; fp: Fp }[]> };
nums.decks = inPlayDecks(nums.decks as never) as never;

/** The tiles whose rating is not the recorded table's (src/ui/cards/ratings.ts). */
/** Tiles the owner asked for beyond the slide's (W14, 27 Nov 2026): deck/slide -> tile keys. */
const ADDED_TILES: Record<string, string[]> = {
  // (8 Dec 2026: the schistosomiasis wedge slide shows the WHVP beside the sinusoids, as the HVPG talk's does)
  'lobule/wedge-sinusoid': ['whvp'],
  'outflow/web': ['ivc'],
  // (1 Dec 2026, the freeze lifted: every number a slide's words cite is a tile on every talk; tests/numbers-shown.test.ts)
  'prehepatic/anticoag': ['pvVel'],
  'prehepatic/pvt-anticoag': ['pvVel'],
  'prehepatic/relation': ['ppg', 'hvpg'],
  'ncph/path-psvdscope': ['ssm'],
  'ncph/path-psvdscore': ['ssm'],
  'ncph/relation': ['ppg', 'spleen', 'lsm'],
  'outflow/relation': ['lsm', 'hvpg'],
  'hyperdynamic/rest': ['co', 'bv'],
  'hyperdynamic/relation': ['hvpg', 'co', 'map'],
  'meso-rex/flows': ['shunt'],
  'meso-rex/alternative': ['shunt'],
  'kidney/tense': ['iap'],
  'kidney/tap': ['iap'],
  'landmark-trials/predesci': ['hvpg'],
  'landmark-trials/who-tips': ['hvpg'],
};
// (slides whose tiles or key the owner's 3 Dec rulings changed, so they are no longer the recorded card: his Q9 built the kidney talk on the blood pressure with the APP on one slide,
// and the review's key rule (a key names a number the slide shows) took the spleen stiffness off masld/bmi's key; tests/hp-talk-words.test.ts and tests/instrument-words.test.ts pin them)
// (landmark-trials/earlytips: the card shows the shunted share its line cites, cccb7fdc8, 4 Dec UI review W-07; the recorded card showed liver flow)
const OWN_TILES: ReadonlySet<string> = new Set(['masld/bmi', 'kidney/tense', 'kidney/tap', 'kidney/terli', 'kidney/staging', 'landmark-trials/earlytips']);
// (ppg: his Q11 A, 3 Dec: 12 is the post-TIPS target only, so before a stent the PPG's bar has no 12 band, where the recorded card drew one; this file's last tests pin both bars)
// (pvVel: his 4 Dec pick, TIPS Doppler 8: Stasis is near-zero flow only, under 5 cm/s (engine FLOW_CUTS.stasis), so its bar's first band is 5 wide where the recorded card drew 15, 76c401c7e)
const OWN_RATING: ReadonlySet<string> = new Set(['pv', 'whvp', 'sin', 'plt', 'pvFlow', 'fhvp', 'ra', 'ivc', 'hvpgFall', 'hvpg', 'eus', 'ppg', 'pvVel']);

/** Equal, but for the positions on a bar (percent of its width): the fixture keeps the numbers to six digits, so a position may differ in the fourth decimal. */
function same(a: unknown, b: unknown, at: string): void {
  if (typeof a === 'number' && typeof b === 'number') { assert.ok(Math.abs(a - b) < 0.01, `${at}: ${a} is not ${b}`); return; }
  if (a && b && typeof a === 'object' && typeof b === 'object') {
    assert.deepEqual(Object.keys(a), Object.keys(b), `${at}: fields`);
    for (const k of Object.keys(a)) same((a as Record<string, unknown>)[k], (b as Record<string, unknown>)[k], `${at}.${k}`);
    return;
  }
  // (the one departure from the record: the post-TIPS PPG word is "Below 12 mmHg", not "… reference", so it stays on one row of a narrow tile)
  // (and the reviewer's, 24 Nov 2026: the stiffness tile says what it measures, a stiffness of 15 to 25 kPa reads "Likely cACLD" (Baveno VIII 1.3), and the ascites tile says the size of the volume, never a clinical grade)
  // (and the owner's, 4 Dec 2026, "Say blood, keep numbers": the shunted share counts arterial blood too, so its tile is "Blood shunted", docs/approved/flows-bar.md)
  // (and the owner's C5, 3 Dec 2026: tile names spelled out, PV pressure, Esophageal varix, LSM, Cardiac output, Shunted flow)
  const SAY: Record<string, string> = { Stiffness: 'LSM', Portal: 'PV pressure', 'Esoph. varix': 'Esophageal varix', Output: 'Cardiac output', Shunted: 'Shunted flow', 'Portal blood shunted': 'Blood shunted', Borderline: 'Likely cACLD', 'HE risk index': 'HE risk (model)', 'Encephalopathy risk': 'HE risk (model)', 'Grade 1': 'Small', 'Grade 2': 'Moderate', 'Grade 3': 'Large', '/1': '' };   // ('/1': the HE risk tile prints no unit, 30 Nov review, 1489d92a)
  // (and the owner's, 2 Dec 2026, F-17: a patient with a stent in reads the PPG as the PSG, the gradient across the stent; the HVPG tile is hidden, below)
  if ((b === 'PPG' || b === null) && (a === PSG.name || a === PSG.short)) return;
  // (and the owner's, 3 Dec 2026, capture 9a029117: the liver-flow reading in a header says "% of healthy", so it is never read as a share of the portal blood the bar beside it shows)
  if (at.endsWith('liver.head.unit') && a === '% of healthy' && b === '%') return;
  assert.deepEqual(a, typeof b === 'string' ? (SAY[b] ?? b.replace(/( 12 mmHg) reference$/, '$1')) : b, at);
}

// A slide whose numbers this app's engine has moved on from the recorded (tests/engine-departures.ts, npm run gen:departures) keeps the recorded shape (which tiles, which readings
// in the header, instrument card or not, each tile's name and unit), and its values are the tile code's own on the recorded numbers of that slide. Every other slide is the recorded tile to the digit.
const departed = (id: string, sid: string): Record<string, number> | null => {   // (joined by slide id: a talk can hold slides the deck had elsewhere, tests/retired-talks.ts)
  const rec = hpNumbers()[id]?.find((r) => r.id === sid)?.fp, two = nums.decks[id]?.find((r) => r.id === sid)?.fp;
  return rec && two && Object.entries(two).some(([k, v]) => Math.abs((rec[k] ?? NaN) - (v as number)) > 1e-9 + 2e-5 * Math.abs(v as number)) ? rec : null;
};

// (owner, 25 Dec 2026, docs/decisions.md: the encephalopathy index reads Low under 0.35, so the recorded bar's 0.2 edge is 0.35)
function lowUnder35<T extends object>(t: T): T {
  const tile = t as { k?: unknown; bar?: unknown };
  if (tile.k !== 'he' || !tile.bar) return t;
  const bar = tile.bar as { zones: Record<string, unknown>[]; labels: Record<string, unknown>[] };
  const [low, mid, high] = bar.zones, [, top] = bar.labels;
  const zones = [{ ...low, width: 35 }, { ...mid, left: 35, width: 10 }, high];
  return { ...t, bar: { ...bar, zones, ticks: [35, 45], labels: [{ left: 35, text: '0.35' }, top] } };
}

/** A recorded slide this talk no longer has: taken out, or moved to another talk (tests/retired-talks.ts). */
const gone = (deck: string, id: string): boolean => [id, id.replace(/-\d+$/, '')].some((x) => goneEarlier(`${deck}/${x}`) || `${deck}/${x}` in MOVED_SLIDES);

async function check(d: CopiedDeck, results: { fp: Fp }[], where: string, live = false) {
  // (a slide whose tiles the pressure ladder or a reused instrument took over, decks/overlay/ladder.ts and instruments.ts, is no longer the recorded tile card:
  // tests/ladder-for-tiles.test.ts and tests/instrument-cards.test.ts pin what it is now)
  const raw = ((await HP_LOADERS[d.id]?.()) as CopiedDeck | undefined)?.slides ?? [];
  for (const row0 of tilesBaseline.decks[d.id] ?? []) {
    if (gone(d.id, row0.id)) continue;
    const row = row0;
    const i = d.slides.findIndex((s) => s.id === row.id);
    assert.ok(i >= 0, `${where}/${row.id}: not a slide of the copied deck`);
    if (raw.some((s) => s.id === row.id && showsLadder(s)) || INSTRUMENT_CARDS[`${d.id}/${row.id}`] || OWN_TILES.has(`${d.id}/${row.id.replace(/-\d+$/, '')}`)) continue;
    // (a reading the slide's instrument prints as a number of its own is not also in the card's header or tiles: 3 Dec 2026, tests/data-card-no-repeats.test.ts; every other is the recorded one)
    const shown = shownBy(d.slides[i]) as string[];
    const exp = { ...row, keys: row.keys.filter((k: string) => !shown.includes(k)), head: row.head.filter((k: string) => !shown.includes(k)), tiles: row.tiles.filter((t) => !shown.includes(t.k as string)) };
    const got0 = tilesAt(d.slides, results as never, i, row.phone)!;
    // (a tile the owner added on a slide, 27 Nov 2026 ruling W14, stands beside the recorded tiles; tests/numbers-shown.test.ts pins that the number a slide's words cite is shown)
    // (one the slide's picture prints, a criteria row with its gauge, is shown there and not again in the header: bug hunt W1, 4 Dec 2026)
    const added = (ADDED_TILES[`${d.id}/${row.id}`] ?? []).filter((k: string) => !shown.includes(k));
    for (const k of added) assert.ok(got0.keys.includes(k), `${where}/${row.id}: the added tile ${k} is on the slide`);
    const got = added.length ? { ...got0, keys: got0.keys.filter((k: string) => !added.includes(k)), head: got0.head.filter((k: string) => !added.includes(k)), tiles: got0.tiles.filter((t: { k: string }) => !added.includes(t.k)) } : got0;
    const at = `${where}/${row.id}${row.phone ? ' (phone)' : ''}`;
    assert.deepEqual(got.keys, exp.keys, `${at}: which tiles`);
    assert.deepEqual(got.head, exp.head, `${at}: which readings stand in the header`);
    assert.equal(got.toolOnly, row.toolOnly, `${at}: instrument card`);
    assert.equal(got.tiles.length, exp.tiles.length, `${at}: tiles`);
    // (only the engine's own replay can differ from the record: the recorded-numbers run above feeds the tile code the numbers themselves)
    const rec = live ? departed(d.id, row.id) : null;
    const want = rec ? tilesAt(d.slides, [...results.slice(0, i), { fp: rec, params: (results[i] as { params?: unknown }).params }] as never, i, row.phone)! : null;
    if (want) assert.deepEqual(got.tiles.map((t) => [t.k, t.name, t.unit]), exp.tiles.map((t) => [t.k, t.name, t.unit]), `${at}: which tiles, named as recorded`);
    got.tiles.forEach((t, n) => {
      // (F-17: beside a stent no HVPG is shown; tests/hvpg-beside-tips.test.ts pins what the tile says instead)
      if (t.k === 'hvpg' && t.word === PSG.instead) return;
      const ref = lowUnder35(want ? want.tiles[n]! : exp.tiles[n]!);
      const label = want ? `${at}: tile ${t.k} (engine departure)` : `${at}: tile ${t.k}`;
      // (the ratings the owner took off or changed, 27 Nov 2026 rulings C1 and C2, are not the recorded table's: tests/tile-ratings.test.ts pins those tiles; every other field is the recorded tile's)
      if (!OWN_RATING.has(t.k)) return same(t, ref, label);
      const { rate: _r, word: _w, bar: _b, ...rest } = t as unknown as Record<string, unknown>;
      const { rate: _r2, word: _w2, bar: _b2, ...rest2 } = ref as unknown as Record<string, unknown>;
      same(rest, rest2, `${label} (its rating aside)`);
    });
  }
}

for (const id of HP_IDS) {
  test(`${id}: every tile of every slide is the recorded one (name, number, unit, rating word and colour, scale bar, "from" line), on the recorded engine's numbers`, async () => {
    // (the deck's own slides: the numbers fixture is the recorded one, slide for slide; a slide cut into several, decks/overlay.ts, reads the same numbers on each part)
    const d0 = await loadSource(id, false) as Awaited<ReturnType<typeof loadHpDeck>>;
    // (the slides a review of the owner's added have no recorded numbers: own-slides.ts)
    const d = { ...d0, slides: d0.slides.filter((s) => !OWN_3D_SLIDES.includes(`${id}/${s.id}`)) };
    const g = nums.decks[id]!;
    assert.equal(g.length, d.slides.length);
    // (the recorded engine's parameters are not in the numbers fixture: a slide on a TIPS reads its PPG against the 12 mmHg line, which the fixture rows say)
    let last = 0;
    const stateOf = d.slides.map((s, j) => (j === 0 || changes(s) ? (last = j) : last));
    const results = g.map((x) => ({ fp: x.fp, params: undefined as unknown }));
    for (const r of tilesBaseline.decks[id] ?? []) if (r.tips && !gone(id, r.id)) results[stateOf[d.slides.findIndex((s) => s.id === r.id)]!]!.params = { tips: { on: true } };
    await check(d, results, id);
  });
}

// The HVPG talk end to end: this app's engine replays its slides (the same 'sequence' the presenter runs) and the tiles come out as recorded.
test('hvpg: the tiles on the numbers of this app\'s own engine replaying the talk equal the recorded ones', async () => {
  const d = await loadHpDeck('hvpg');
  const seq = sequencer(1);
  const core = createCore((m: never) => seq.message(m));
  core.handle({ type: 'run', running: false });
  await core.handle({ type: 'sequence', steps: chainOf(d.slides), reqId: 1 });
  core.dispose();
  const results = d.slides.map((_, i) => ({ fp: seq.results[i + 1]!.fp, params: seq.results[i + 1]!.params }));
  await check(d, results, 'hvpg (engine)', true);
});

test('the HVPG slides: the recorded tiles by name (HVPG slides 4 and 12), so a change to the model or a tile table shows here by slide', async () => {
  const d = await loadHpDeck('hvpg');
  // (the numbers joined by slide id; a slide the deck had elsewhere, the gradients talk's two, reads the one before it)
  let prev: Fp = {} as Fp;
  const g = d.slides.map((s) => ({ fp: (prev = nums.decks.hvpg!.find((x) => x.id === s.id)?.fp ?? prev) }));
  const slide = (id: string) => tilesAt(d.slides, g as never, d.slides.findIndex((s) => s.id === id), false)!;
  const sinus = slide('wedge-sinusoid');
  assert.deepEqual(sinus.tiles.map((t) => [t.name, t.text, t.unit, t.rate, t.word, t.key]), [['WHVP', '16.3', 'mmHg', 'hi', 'Very high', true], ['Sinusoidal pressure', '16.7', 'mmHg', 'hi', 'Very high', false]]);
  const eus = slide('eus');
  assert.equal(eus.toolOnly, true, 'the EUS slide is an instrument card: its readings are its header\'s');
  assert.deepEqual(eus.tiles.map((t) => [t.head.name, t.head.text, t.head.unit, t.rate]), [['HVPG', '3.4', 'mmHg', 'ok'], ['EUS-PPG', '14.9', 'mmHg', 'plain']]);
  for (const id of ['route', 'free', 'wedge', 'hvpg', 'presin', 'eus-ladder', 'plane', 'summary']) assert.equal(slide(id).tiles.length, 0, `${id} has no tiles in the record`);
});

test('a tile prints, rates and sits on its bar', () => {
  const f = { hvpg: 11.1, ppg: 13.1, whvp: 16.3465, plt: 90.1, asc: 4980 };
  assert.equal(tileVal('hvpg', 11.1), '11.1');
  assert.equal(tileVal('plt', 90.1), '90.1'.replace('.1', ''), 'platelets print whole');
  assert.equal(tileVal('hvpg', null), '—');
  assert.deepEqual(ratedShown('hvpg', f), ['hi', 'CSPH']);
  assert.equal(tileView('hvpg', f).bar!.zones.map((z) => z.rate).join(), 'ok,mid,hi', 'the bands follow the cut-offs 5 and 10');
  // (PPG red from 10 on its own number and its line at 5, read as the HVPG's (Mohammad, 4 Dec 2026, engine PPG_CUTS); its 12 stays the post-TIPS target only (ruling Q11 A, 3 Dec 2026), so the PPG's bar carries 5 and 10, never 12 before a stent)
  assert.equal(tileView('ppg', f).bar!.zones.map((z) => z.rate).join(), 'ok,mid,hi', 'PPG: 5 and 10, and no 12 before a stent');
  assert.deepEqual(tileView('ppg', f).bar!.labels.map((l) => l.text), ['5', '10']);
  assert.deepEqual(tileView('hvpg', f).bar!.labels.map((l) => l.text), ['5', '10']);
  assert.equal(ratedShown('ppg', f, true)[1], 'Above 12 mmHg', 'after TIPS the PPG is read against the 12 line, in words short enough for one row of a narrow tile');
  const moved = tileView('hvpg', f, { ref: { hvpg: 7.4 } });
  assert.equal(moved.delta, 'from 7.4');
  assert.equal(tileView('hvpg', f, { ref: { hvpg: 11.12 } }).delta, 'No change');
  assert.equal(tileView('hvpg', f).delta, '', 'a tile with no start says nothing, and keeps its line');
});

test('the tiles card is drawn on the card markup, and its data card wears the card\'s state classes', () => {
  const card = readFileSync(new URL('../src/ui/cards/TilesCard.tsx', import.meta.url), 'utf8');
  for (const c of ['pz-tiles', 'pz-tile', 'pzt-k', 'pzt-vu', 'pzt-v', 'pzt-r', 'pzt-d', 'pzt-bar', 'pzb-track', 'pzb-zs', 'pzb-z', 'pzb-t', 'pzb-l', 'pzb-now', 'pzb-was', 'pzb-link', 'pz-dh', 'pz-hr', 'pz-hi', 'pz-hk']) assert.ok(card.includes(`"${c}`) || card.includes(`'${c}`) || card.includes(`${c}\``) || card.includes(`${c}$`) || card.includes(`${c} `), `TilesCard draws .${c}`);
  const layer = readFileSync(new URL('../src/ui/cards/CardLayer.tsx', import.meta.url), 'utf8');
  assert.match(layer, /'tiles-only'.*'col'.*'has-tool tool-only'/s);
});

test('the HVPG quick check has three questions and pages by whole questions, evenly, on a screen too short for them (never a smaller type)', async () => {
  const { maxPages, pageOf } = await import('../src/ui/cards/pages.ts');
  const d = await loadHpDeck('hvpg');
  assert.equal(d.checks.length, 3);
  assert.equal(maxPages('check', d.checks.length), 3);
  const q = d.checks.map((_, i) => String(i));
  assert.deepEqual([0, 1].map((p) => pageOf(q, 2, p)), [['0', '1'], ['2']], 'two pages');
  assert.deepEqual([0, 1, 2].map((p) => pageOf(q, 3, p)), [['0'], ['1'], ['2']]);
  assert.deepEqual(pageOf(q, 1, 0), q, 'one page when the card fits');
});

test('a header reading of the liver\'s blood flow says what the percent is of: "% of healthy", never a bare "%" beside a bar of portal-blood shares (Gastric varices 3, capture 9a029117)', () => {
  const v = tileView('liver', { liver: 52 } as never);
  assert.equal(v.head.name, 'Liver flow');
  assert.equal(v.head.text, '52');
  assert.equal(v.head.unit, '% of healthy');
  assert.equal(tileView('shunt', { shunt: 0.4 } as never).head.unit, '%', 'every other percent is as it was');
});
