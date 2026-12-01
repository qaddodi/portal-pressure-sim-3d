// The three gallery cards of the owner's Fable recs 32, 33 and 35 (1 Dec 2026): Then and now (Course), SAAG and ascitic protein (Look inside), Pressure and flow plane (Pressure).
// Registered once in the one registry; each reads the slide card's own chart; none changes height as the patient or the pinned moment changes; the numbers have one source.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { REGISTRY, cardsOf, SLIDE_KIND } from '../src/ui/widgets/catalogue-list.ts';
import { thenNow, COLS, LEGEND, NOT_PINNED } from '../src/ui/charts/thennow/model.ts';
import { saagFrame } from '../src/ui/charts/saag/frame.ts';
import { pointsOf } from '../src/ui/charts/saag/model.ts';
import { planeFrame } from '../src/ui/charts/plane/frame.ts';
import { PLANES } from '../src/ui/charts/plane/model.ts';
import { tapNumbers, tapOf, abView } from '../src/ui/tests/abdomen/model.ts';
import { ctxOf, judge } from './charts-helpers.ts';

const read = (p: string) => readFileSync(new URL(`../${p}`, import.meta.url), 'utf8');
type Fp = Record<string, number | null | undefined>;
const base: Fp = { hvpg: 18, ppg: 14, pvFlow: 1.2, shunt: 0.1, map: 80, sbp: 110, dbp: 65, hr: 70, saag: 1.8, tp: 1.1, asc: 3000 };

test('registered: three cards, each in its group, with the slide card\'s kind', () => {
  assert.ok(cardsOf('Pressure').includes('flowplane' as never) && cardsOf('Look inside').includes('saag' as never) && cardsOf('Course').includes('thennow' as never));
  assert.equal(SLIDE_KIND['flowplane' as never], 'plane');
  assert.equal(SLIDE_KIND['saag' as never], 'saag');
  assert.equal(REGISTRY.filter((r) => ['flowplane', 'saag', 'thennow'].includes(r.id)).every((r) => r.pane === null), true, 'no Tests pane touched');
  const src = read('src/ui/widgets/catalogue.tsx');
  assert.match(src, /case 'flowplane': return <PlanePicture/);
  assert.match(src, /case 'saag': return <SaagPicture fp=\{f\} \/>/);
  assert.match(src, /case 'thennow': return <ThenNowPicture/);
});

test('Then and now: Then prints, Now is arrows only, under 10% reads unchanged in every column, green better and red worse', () => {
  const now: Fp = { ...base, hvpg: 12, ppg: 13.5, pvFlow: 1.25, shunt: 0.3, map: 70, hr: 74 };
  const t = thenNow(base, now, 'Then', 'Now'), [r0, r1] = t.model.rows;
  assert.deepEqual(COLS.map((c) => c.k), r0!.cells.map((c) => c.k));
  assert.ok(r0!.cells.every((c) => c.kind === 'ref'), 'the reference row prints');
  assert.equal(r0!.cells[4]!.text, '80', 'MAP is the mean, by itself');
  const by = Object.fromEntries(r1!.cells.map((c) => [c.k, c]));
  assert.equal(by.hvpg!.arrow, -1); assert.equal(by.hvpg!.eff, 'good', 'a lower HVPG is better');
  assert.equal(by.ppg!.arrow, 0, '14 to 13.5 is under 10%');
  assert.equal(by.pvFlow!.arrow, 0, '1.2 to 1.25 is under 10%');
  assert.ok(by.shunt!.arrow > 0 && by.shunt!.eff === 'bad', 'a bigger shunted share is worse');
  assert.equal(by.map!.arrow, -1); assert.equal(by.map!.eff, 'bad', 'a lower MAP is worse');
  assert.equal(by.hr!.arrow, 0, '70 to 74 is under 10%');
  for (const c of r1!.cells) assert.ok(c.kind === 'dir', 'Now compares');
});

test('Then and now: nothing pinned is the same table (the same rows and columns), so the card never changes size', () => {
  const none = thenNow(null, base, 'Then', 'Now'), pin = thenNow(base, base, 'Then', 'Now');
  assert.equal(none.model.rows.length, pin.model.rows.length);
  assert.equal(none.model.cols.length, pin.model.cols.length);
  assert.ok(none.model.rows[1]!.cells.every((c) => c.kind === 'blank'));
  assert.ok(LEGEND.length > 0 && NOT_PINNED.length > 0);
  const card = read('src/ui/charts/thennow/ThenNowCard.tsx');
  assert.match(card, /pz-tn-foot/);
  assert.match(read('src/ui/charts/charts.css'), /\.pz-tn-foot > span \{ grid-area: 1 \/ 1;/, 'both legend lines stand in one place');
});

test('Then and now: the moment carries the name Compare uses', () => {
  const live = read('src/ui/widgets/live.ts');
  assert.match(live, /snap\?\.names\?\.\[0\] \?\? CMP\.then/);
  assert.match(live, /snap\?\.names\?\.\[1\] \?\? CMP\.now/);
  assert.match(read('src/ui/widgets/pictures.tsx'), /thenName=\{pinnedName\} nowName=\{nowName\}/);
});

test('SAAG: the numbers are the belly card\'s own (one source), and the card stands at one height for every reading and for no fluid', () => {
  const m = { ascites: { volume: 3000, albumin: 0.9, totalProtein: 1.1, ratePerDay: 100, iap: 10, grade: 2 } }, params = { albumin: 2.8 };
  const t = tapNumbers(m as never, params as never)!;
  assert.equal(abView(m as never, params as never, null)!.saag, t.saag.toFixed(1), 'the belly card prints this number');
  assert.equal(abView(m as never, params as never, null)!.protein, t.tp.toFixed(1));
  const g = tapOf(3000, 0.9, 2.8, 1.1);
  assert.deepEqual(g, t, 'the fingerprint\'s own four numbers give the same tap');
  assert.match(read('src/ui/widgets/pictures.tsx'), /tapOf\(fp\.asc, fp\.aalb, fp\.salb, fp\.tp\)/);
  for (const [w, dev] of [[457, 'desktop'], [346, 'phone-portrait']] as const) for (const look of ['light', 'dark'] as const) {
    const c = ctxOf(look, w, dev), hs = new Set<number>();
    const draw = (saag: number, tp: number, say: string | null) => {
      const pts = pointsOf([{ id: 'now', name: 'This patient', f: say ? null : { saag, tp, asc: 3000 } }], [], 'now');
      const o = pts.find((p) => p.own);
      const f = saagFrame(pts, c, { read: say, reserve: true });
      void o; return f;
    };
    for (const [s, p] of [[2, 4], [2, 1], [0.5, 1], [3, 0.1]] as const) { const f = draw(s, p, null); hs.add(f.h); judge(f, look); }
    hs.add(draw(0, 0, 'No ascites to sample').h);
    assert.equal(hs.size, 1, `${look} ${w}: heights ${[...hs]}`);
  }
});

test('Pressure and flow plane: a trail from the pinned moment changes no height', () => {
  const pl = PLANES['flow-ppg']!;
  for (const [w, dev] of [[457, 'desktop'], [346, 'phone-portrait']] as const) for (const look of ['light', 'dark'] as const) {
    const c = ctxOf(look, w, dev);
    const none = planeFrame({ plane: pl, ring: base, stops: [], walk: { walk: [], armed: false } }, c);
    const trail = planeFrame({ plane: pl, ring: base, stops: [{ f: { ...base, pvFlow: 1.9, ppg: 6 }, name: 'Then' }], walk: { walk: [], armed: false } }, c);
    assert.equal(trail.frame.h, none.frame.h, `${look} ${w}: the same height with the trail`);
    judge(trail.frame, look);
  }
  assert.match(read('src/ui/widgets/pictures.tsx'), /plane="flow-ppg" ring=\{fp\} stops=\{pinned \? \[\{ f: pinned as Fp, name: pinnedName \}\] : \[\]\}/);
});
