// One readiness table for every deck (decks/hp/hooks.ts). A slide needs features (a tool, a procedure, a lens, a view, a card); each feature has one owner and says whether it has landed; a slide is
// wired when every one has. These tests hold the general rules over all 42 decks, so no deck, copy or way of writing a slide can have a need nobody owns or a field nobody classified.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { loadSource, SOURCE_IDS } from '../src/decks/source.ts';
import { FEATURES, featureOf, readiness, needsOf } from '../src/decks/hp/hooks.ts';
import { unclassified } from '../src/decks/hp/fields.ts';
import { PROCEDURE_PLAYS } from '../src/scene/procedures/plays.ts';
import { LENS_IDS } from '../src/scene/lenses/model.ts';
import { CHARTS } from '../src/ui/charts/registry.ts';
import type { CopiedSlide } from '../src/decks/hp/types.ts';
import { isNwDeck } from '../src/decks/nw/raw.ts';

const BATCHES = new Set(['S1', 'S2', 'S3', 'B3', 'B5', 'B6', 'B7', 'B8', 'B10', 'B11', 'B12', 'B13b']);
const decks = new Map<string, Awaited<ReturnType<typeof loadSource>>>();
for (const id of SOURCE_IDS) decks.set(id, await loadSource(id));

test('every slide of every deck needs only features somebody owns, and each one has landed', () => {
  let n = 0;
  for (const [id, d] of decks) for (const s of d.slides) {
    if (!isNwDeck(id)) n++;   // (the count below is the copied talks'; a talk written in 3D, src/decks/nw/, pins its own slides in its own test)
    const r = readiness(s);
    assert.deepEqual(r.unowned, [], `${id}/${s.id} needs a feature nobody owns`);
    assert.deepEqual(r.open.map((f) => f.id), [], `${id}/${s.id} waits on a feature`);
    assert.equal(r.wired, true, `${id}/${s.id}`);
  }
  // lint-ok long-line: as it stood, one word changed
  assert.equal(n, 516 + 32 + 5 + 2 - 32 + 1 - 1 - 6 + 1 + 1 + 6 + 7 + 2 + 4 - 5 - 2 - 2 - 1 + 1 + 2 + 3 + 3 - 1 - 1 - 7 + 1 + 2 + 1 + 1 + 3 - 10 + 5 + 4 + 1);   // (+1: ncph psvd-sinusoid, 19 Dec; +4: ncph venule, nodules, nodules on trichrome, NRH without portal hypertension, 18 Dec; +5: ncph's five re-wedge slides, 18 Dec; 11 Dec: five talks merged and cut, -10: Recompensation -2, Tipping -3, Budd-Chiari -1, PVT -3 with the duration card's two pages, Stiffness -1.) (11 Dec, deck review rebuilds: Kidney added its two-kidney slide and the dog and TIPS-occlusion papers, +3; TIPS complete cut its 7 candidacy slides and added the covered-stent paper, TIPS candidacy added late TIPS and the two-trial slide, Endoscopy went from 7 slides to 9.) (11 Dec: Ten years gained a liver-function card slide at years 0, 6 and 8, +3; Carvedilol's two first-visit slides became one, -1; Next bleed's fundal detour moved out to the Gastric varices talk, -1.) (11 Dec: Variceal bleed's late-TIPS slide and Villanueva paper slide, and Next bleed's Feu paper slide, +3.) (11 Dec: Albumin gained two paper slides, Gines 1988 and Sort 1999, +2; the HVPG talk's paper slide, Garcia-Tsao 1985, +1; Ascites' two day-60 lymph slides, overrun and balance, became one, -1; Gastric varices' PARTO, CARTO and BATO became one slide, -2; Treatment's five one-drug replays of the plane were folded into the plane slide, -5; Albumin's three trial slides became one, -2.) (8 Dec: the ascites talk's four "Where the pressure is" slides; the 2 are the lobule talk's two slides of 8 Dec, which landed without the count) (7 Dec: the treatments deck's ladders, ranked and five step slides after its flow-and-resistance slide) (5 Dec: five summary tables cut in two after the Mac walk, Gastric varices' in four, each part with the rows it reads against) (4 Dec, capture 94f3447: the Landmark trials summary table cut in two, its foot was clipped on a Mac) (3 Dec, TIPS candidacy heart cut in two for the phone room, framing rule S6) (3 Dec, C6: Kidney 9 folded back into slide 8; and six lone last parts folded back) (2 Dec, his merges 9, 10, 14, 15: 12 gradients and 14 shunts slides retired, 3 kidney and 3 TIPS slides out, two gradients slides moved into HVPG; 516 slides in the first decks, 32 more since 28 Nov: the slides cut into several, decks/overlay.ts; 5 trichrome slides, 30 Nov; 2 more, PARTO and CARTO, 2 Dec)
});

test('every field of every slide is one the app has a home for', () => {
  for (const [id, d] of decks) for (const s of d.slides) assert.deepEqual(unclassified(s), [], `${id}/${s.id}`);
});

test('a feature has a batch that builds it, words for what it is, and a file that holds it once landed', () => {
  const seen = new Set<string>();
  for (const [, d] of decks) for (const s of d.slides) for (const id of needsOf(s)) seen.add(id);
  for (const id of seen) {
    const f = featureOf(id)!;
    assert.ok(f, id);
    assert.ok(BATCHES.has(f.batch), `${id}: owner ${f.batch} is no batch`);
    assert.ok(f.what.length > 10, id);
    if (f.landed) assert.ok(f.evidence && existsSync(new URL(`../${f.evidence}`, import.meta.url)), `${id}: ${f.evidence} is not there`);
  }
  assert.ok(seen.size >= 20 && seen.size <= 80, `${seen.size} different features`);
  for (const f of FEATURES.values()) assert.equal(f.id, [...FEATURES.entries()].find(([, g]) => g === f)![0]);
});

test('what exists today is read from the registries, so a feature that lands there lands here with no line to add', () => {
  for (const l of LENS_IDS) assert.equal(featureOf('lens')!.landed, true, l);
  for (const c of CHARTS) assert.equal(featureOf(`tool:${c.kind}`)!.landed, c.status === 'done', c.kind);
  for (const k of PROCEDURE_PLAYS) assert.equal(featureOf(`procedure:${k}`)!.landed, true, k);
  assert.equal(featureOf('procedure:not-a-procedure')!.landed, false);
  for (const c of ['route', 'free', 'wedge', 'result', 'blocked']) assert.equal(featureOf(`cath:${c}`)!.landed, true, c);
  assert.equal(featureOf('view:circuit')!.landed, true);
  assert.equal(featureOf('lobule-camera')!.landed, true);
});

test('a need nobody owns, a feature that has not landed, or a field nobody classified shows up instead of reading as wired', () => {
  const base = { id: 'x', kicker: '', title: '', line: '', notes: '', ask: ['', ''] };
  const hologram = readiness({ ...base, tool: { kind: 'hologram' } } as unknown as CopiedSlide);
  assert.deepEqual([hologram.wired, hologram.unowned, hologram.open.map((f) => f.id)], [false, [], ['tool:hologram']], 'a tool kind is owned and has not landed');
  const nowhere = readiness({ ...base, cath: 'nowhere' } as unknown as CopiedSlide);
  assert.deepEqual([nowhere.wired, nowhere.unowned], [false, ['cath:nowhere']], 'a catheter state nobody owns');
  assert.deepEqual(unclassified({ ...base, brandNewField: 1 }), ['brandNewField']);
  assert.equal(featureOf('nothing-like-this'), null);
});
