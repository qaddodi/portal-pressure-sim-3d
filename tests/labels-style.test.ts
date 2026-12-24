// A figure label is drawn in the app's own label style (owner, 19 Nov: "the labeling system font outline etc should also reflect the 2D app"):
// no backing, a small name, a large bold reading, a halo in the look's own colour, a thin leader to a small ring, uppercase spaced organ names.
// The numbers are copied from the source by the retired copy script; these tests hold
// the 3D side to the copied numbers: sizes, line, gaps, halo, ring, per-look ink, and a stylesheet that carries no figure of its own.
import { loadDecks, slideFigure } from './helpers-slide-labels.ts';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { Vector3 } from 'three';
import { LABEL_NAMES } from '../src/scene/labels/names.ts';
import { LS, fontPx, fluid, roleOf, lineSize, boxSize, stationRuns, organRun, baselineAt, haloPx, typeVars, lookVars, inkTwin, roomK, gapPx } from '../src/scene/labels/type.ts';
import { keepReadings, type PlainHold } from '../src/scene/labels/room-size.ts';
import { LabelController, NO_STATE, type LabelDeps } from '../src/scene/labels/controller.ts';
import { STATIONS } from '../src/scene/labels/stations.ts';
import { LOOKS, LOOK_IDS } from '../src/looks/looks.ts';

const NO_SAFE = { top: 0, right: 0, bottom: 0, left: 0 };
const PHONE = { w: 390, h: 844, safe: NO_SAFE }, LAPTOP = { w: 1440, h: 900, safe: NO_SAFE };
const measure = (t: string, size: number, _w: number, track = 0) => t.length * size * 0.5 + track * t.length;

test('type sizes are the label roles: names 12 to 14 px, readings 16 to 22, units and organ captions 12, by the screen\'s short side', () => {
  assert.equal(roleOf(LS.NAME.size), 'lab'); assert.equal(roleOf(LS.VALUE.size), 'val'); assert.equal(roleOf(LS.UNIT.size), 'cap');
  assert.equal(roleOf(LS.ORGAN.size), 'cap'); assert.equal(roleOf(LS.REVERSED.size), 'lab');
  assert.equal(fluid(PHONE), 0); assert.equal(fluid(LAPTOP), 1);
  assert.equal(fontPx(LS.NAME.size, PHONE), 12); assert.equal(fontPx(LS.NAME.size, LAPTOP), 14);
  assert.equal(fontPx(LS.VALUE.size, PHONE), 16); assert.equal(fontPx(LS.VALUE.size, LAPTOP), 22);
  assert.equal(fontPx(LS.ORGAN.size, PHONE), 12); assert.equal(fontPx(LS.ORGAN.size, LAPTOP), 12);
  const mid = fontPx(LS.VALUE.size, { w: 600, h: 900 });
  assert.ok(mid > 16 && mid < 22, 'between a phone and a laptop it grows with the short side');
});

test('on a lecture-room screen every figure word grows by one factor from 900 points tall; a phone, a tablet held upright and a laptop keep theirs (Mohammad, 23 Dec)', () => {
  const at = (w: number, h: number) => ({ w, h, safe: NO_SAFE }), HALL = at(1920, 1080);
  for (const vp of [PHONE, at(440, 956), at(956, 440), at(834, 1194), at(1032, 1376), at(1194, 834), LAPTOP]) assert.equal(roomK(vp), 1, `${vp.w}x${vp.h}`);
  assert.equal(roomK(HALL), LS.ROOM.k);
  assert.ok(Math.abs(fontPx(LS.NAME.size, HALL) - 20.3) < 1e-9 && fontPx(LS.UNIT.size, HALL) > 17, 'names 20 px, units 17 on a 1080 projector');
  let was = 1;
  for (let h = 900; h <= 1440; h += 20) { const k = roomK(at(2560, h)); assert.ok(k >= was && k - was < 0.06, `it grows without a step at ${h}`); was = k; }
  assert.equal(roomK({ ...HALL, plain: true }), 1);
  const line = stationRuns('Portal vein', true, false), a = lineSize(line, LAPTOP, measure), b = lineSize(line, HALL, measure);
  assert.ok(Math.abs(b.w / a.w - LS.ROOM.k) < 1e-9 && Math.abs(b.h / a.h - LS.ROOM.k) < 1e-9, 'the box grows as the words do, gaps too');
  assert.equal(typeVars(HALL)['--lb-g-val'], `${Math.round(gapPx(LS.NAME_TO_VALUE, HALL) * 100) / 100}px`);
  assert.ok(parseFloat(typeVars(HALL)['--lb-halo-w']!) > haloPx());
});

test('a figure whose reading would be lost at the lecture-room size keeps the laptop\'s, whole and for as long as the slide stands', () => {
  const hold: PlainHold = { key: null }, HALL = { w: 1920, h: 1080 }, tries: boolean[] = [];
  const run = (key: string, room: number, plain: number, vp = HALL, walled = false) => {
    const g = keepReadings(vp, key, hold, function* (v) { tries.push(!!(v as { plain?: boolean }).plain); return { readings: (v as { plain?: boolean }).plain ? plain : room, asked: 3, walled }; });
    for (;;) { const r = g.next(); if (r.done) return roomK(r.value.vp); }
  };
  assert.equal(run('a', 3, 3), LS.ROOM.k, 'every reading stands: the larger words');
  assert.equal(run('b', 2, 2), LS.ROOM.k, 'today\'s size would lose it too: the larger words');
  assert.equal(run('w', 2, 2, HALL, true), 1, 'a larger callout holds the room: names and callout go back together');
  assert.equal(run('v', 3, 3, HALL, true), LS.ROOM.k, 'a callout that costs no reading changes nothing');
  assert.equal(run('c', 2, 3), 1, 'a reading saved: today\'s size');
  tries.length = 0; assert.equal(run('c', 3, 3), 1, 'placed again on the same slide it stays'); assert.deepEqual(tries, [true]);
  assert.equal(run('d', 3, 3), LS.ROOM.k); tries.length = 0; assert.equal(run('d', 1, 3, { w: 1440, h: 900 }), 1); assert.equal(tries.length, 1, 'a laptop is placed once');
});

test('on a lecture-room screen no slide loses a name, a number or its change to the larger words: that figure keeps the laptop\'s size, whole', async () => {
  let plain = 0, larger = 0;
  for (const [id, stops] of await loadDecks()) {
    if (!['landmark-trials', 'sites', 'circulation', 'hvpg'].includes(id)) continue;
    for (let i = 0; i < stops.length; i++) {
      const at = (plainOnly: boolean) => { const f = slideFigure(id, stops, i, 'room', { plain: plainOnly, delta: '+11.3 vs healthy' }); if (!f || f.panel || !f.named.size) return null; f.settle(600); return f; };
      const was = at(true), now = at(false);
      if (!was || !now) continue;
      const mine = (f: typeof now) => f.ctl.out.filter((d) => d.kind === 'station' && !d.ghost && f.named.has(d.id));
      const says = (f: typeof now) => mine(f).reduce((n, d) => n + 1 + (d.delta ? 1 : 0), 0);
      assert.ok(says(now) >= says(was), `${id} ${i}: ${says(was)} said on a laptop's size, ${says(now)} on the larger`);
      const sizes = new Set(mine(now).map((d) => !!d.plain));
      assert.ok(sizes.size <= 1, `${id} ${i}: one size a figure`);
      if (sizes.has(true)) plain++; else larger++;
    }
  }
  assert.ok(plain > 0 && larger > 0, `${plain} kept, ${larger} larger`);
});

test('a station line: name small, reading large, a gap that scales with the label size, height 1.24 of its tallest run, then the padding', () => {
  const runs = stationRuns('Portal vein', true, false);
  assert.deepEqual(runs.map((r) => r.kind), ['name', 'val']);
  assert.equal(runs[1].text, '00.0', 'laid out at its widest, so a ticking value keeps its box');
  const { w, h } = lineSize(runs, LAPTOP, measure);
  const nameW = measure('Portal vein', 14, 0), valW = measure('00.0', 22, 0);
  assert.ok(Math.abs(w - (nameW + valW + LS.NAME_TO_VALUE * LS.LABEL_K)) < 1e-9);
  assert.ok(Math.abs(h - 22 * LS.LINE_H) < 1e-9, 'as tall as its tallest run (the reading)');
  const b = boxSize(runs, LAPTOP, measure);
  assert.equal(b.w, w + 2 * LS.PAD.x); assert.equal(b.h, h + 2 * LS.PAD.y);
  assert.ok(Math.abs(baselineAt(b.h, b.padY) - (LS.PAD.y + LS.BASELINE * h)) < 1e-9);
  const rev = lineSize(stationRuns('Portal vein', true, true), LAPTOP, measure).w;
  assert.ok(Math.abs(rev - (w + measure('⟲', 14, 0) + LS.REVERSED.gap * LS.LABEL_K)) < 1e-9, 'the reversal mark follows the reading');
});

test('an organ name is uppercase, small, spaced, and centred on its organ with its own padding', () => {
  const r = organRun('Stomach');
  assert.equal(r.text, 'STOMACH'); assert.equal(r.track, LS.ORGAN.track); assert.equal(r.weight, LS.ORGAN.weight);
  const b = boxSize([r], LAPTOP, measure, true);
  assert.equal(b.padX, LS.ORGAN.padX); assert.equal(b.padY, LS.ORGAN.padY);
  assert.ok(Math.abs(b.w - (measure('STOMACH', 12, 0, LS.ORGAN.track * 12) + 2 * LS.ORGAN.padX)) < 1e-9);
});

test('the layer carries the sizes, weights, gaps, halo, ring and leader as properties, and the halo grows with the label size', () => {
  const v = typeVars(LAPTOP);
  assert.equal(v['--lb-f-name'], '14px'); assert.equal(v['--lb-f-val'], '22px'); assert.equal(v['--lb-f-organ'], '12px');
  assert.equal(v['--lb-w-name'], '600'); assert.equal(v['--lb-w-val'], '600'); assert.ok(Object.entries(v).filter(([k]) => k.startsWith('--lb-w-')).every(([, w]) => ['400', '500', '600'].includes(w)), 'every label weight is on the ladder (type.md: 400, 500, 600; 4 Dec T-02)');
  assert.equal(haloPx(), Math.max(2, 3 * LS.LABEL_K)); assert.equal(v['--lb-halo-w'], '4.5px');
  assert.equal(v['--lb-ring'], `${Math.round((LS.RING.r * 2 + LS.RING.stroke) * 100) / 100}px`);
  assert.equal(v['--lb-lead-w'], '1px'); assert.equal(v['--lb-g-val'], '6px');
  assert.equal(typeVars(PHONE)['--lb-f-val'], '16px');
});

test('each look\'s label ink, halo, leader and ring are the look\'s, and the 3D look\'s own text inks are the same colours', () => {
  const fold = (c: string) => c.toLowerCase().replace(/\s+/g, '');
  for (const id of LOOK_IDS) {
    const t = (LS.LOOKS as Record<string, Record<string, string>>)[id], v = lookVars(id, LAPTOP), look = LOOKS[id];
    assert.equal(v['--lb-halo'], t['label-halo']); assert.equal(v['--lb-leader'], t['leader']);
    // (the reversed mark and an alert are words: the look table's ink twins, never the raw stroke colour; 16 Dec review COL-01)
    assert.equal(v['--lb-rev'], inkTwin(id, 'flow-reversed-ink', t)); assert.equal(v['--lb-alert'], inkTwin(id, 'danger-ink', t));
    if (id === 'light' || id === 'soft') assert.notEqual(v['--lb-rev'], t['flow-reversed'], `${id}: on paper the reversed mark is not the raw orange (the dark looks' orange is 5.6:1 already)`);
    assert.equal(v['--lb-name'], t['text-2']); assert.equal(v['--lb-val'], t['text']);
    assert.equal(fold(look.text), fold(t['text']), `${id}: the 3D look\'s text is the look\'s`);
    assert.equal(fold(look.text2), fold(t['text-2']), `${id}: text 2`);
    assert.equal(fold(look.text3), fold(t['text-3']), `${id}: text 3`);
    assert.match(t['label-halo'], /^rgba\(/, `${id}: the halo is translucent`);
  }
  // Organ names wear the look's text-3 on every screen. The phone used to mix it 68% into the stage (looks review L8); that wash measured 2.49 to 3.91 against the halo, under AA, and was dropped
  // with the WCAG picks of 16 Dec (review card 2A, "phone --lb-organ"; type.ts lookVars). The test records that rule, so a wash that comes back on a phone fails here.
  for (const id of LOOK_IDS) for (const vp of [PHONE, LAPTOP]) {
    assert.equal(lookVars(id, vp)['--lb-organ'], (LS.LOOKS as Record<string, Record<string, string>>)[id]['text-3'], `${id}: organ names are text-3 at ${vp.w} px wide, no wash`);
  }
  assert.throws(() => lookVars('nonsense', LAPTOP), /no label ink/);
});

test('the stylesheet draws a station without a backing and holds no size, weight, opacity or colour of its own for it', () => {
  const css = readFileSync('src/scene/labels/labels.css', 'utf8');
  const a = css.indexOf("/* ── a station's label"), b = css.indexOf('/* ── a reading on the figure');
  const sec = css.slice(a, b);
  assert.ok(a > 0 && b > a);
  assert.ok(!/background:\s*var\(--(glass|surface)/.test(sec.replace(/\.lb-anchor[^}]*\}/, '')), 'no pill backing on a station');
  assert.ok(!/\bborder(-radius)?:/.test(sec.replace(/\.lb-anchor[^}]*\}/, '')), 'no pill border');
  assert.ok(!/(font-size|font-weight):\s*\d/.test(sec), 'sizes and weights come from the values the layer writes');
  assert.ok(!/opacity:\s*0?\.\d/.test(sec), 'no opacity of its own (the dim value is alpha.ts\'s)');
  assert.match(sec, /-webkit-text-stroke: var\(--lb-halo-w\) var\(--lb-halo\); paint-order: stroke fill/, 'every letter has the look\'s halo, drawn under the fill');
  assert.match(sec, /\.lb\[data-region\] \.lb-name \{[^}]*letter-spacing: var\(--lb-track-organ\)/);
  const src = readFileSync('src/scene/labels/LabelLayer.tsx', 'utf8');
  assert.ok(!/lb-dot/.test(src + css), 'the coloured dot of the old pill is gone');
});

// ── on the figure: a ring on every station's vessel, a leader only when the words stand away ──
function controller(over: Partial<LabelDeps> = {}) {
  const deps: LabelDeps = {
    now: () => 0, project: () => ({ x: 0, y: 0 }), cameraMoving: () => false, free: () => ({ x0: 0, y0: 0, x1: 1, y1: 1 }), view: () => ({ x0: 0, y0: 0, x1: 1, y1: 1 }),
    blockers: () => [], measure, vp: () => LAPTOP, words: () => null, reversed: () => false, pressure: () => 10, reading: () => null, cathere: (_t: Vector3, _a: Vector3) => 0, ...over,
  };
  return new LabelController(deps);
}

test('a station\'s forms are its line and padding, widest first: name and reading, short name and reading; never the reading alone', () => {
  const ctl = controller();
  const pv = STATIONS.find((s) => s.id === 'CONF')!;
  const forms = ctl.stationForms(pv);
  assert.ok(forms.length >= 2 && forms[0].w > forms[forms.length - 1].w);
  const full = boxSize(stationRuns(pv.name, true, false), LAPTOP, measure);
  assert.ok(Math.abs(forms[0].w - Math.ceil(full.w * 100) / 100) < 1e-9 && Math.abs(forms[0].h - Math.ceil(full.h * 100) / 100) < 1e-9);
  const alone = forms[forms.length - 1];
  assert.ok(alone.text !== '', 'no form is a bare number: a reading with no name says nothing (play-test, 20 Nov)');
  assert.ok(alone.w < forms[0].w);
  assert.ok(ctl.stationForms(pv, true)[0].w > forms[0].w, 'a reversed station has room for its mark');
  const organ = STATIONS.find((s) => s.kind === 'organ')!;
  assert.equal(ctl.stationForms(organ)[0].text, organ.name.toUpperCase());
  ctl.invalidateForms();
  const phone = controller({ vp: () => PHONE });
  assert.ok(phone.stationForms(pv)[0].h < forms[0].h, 'forms follow the screen: the reading is smaller on a phone');
});

test('the label words and type numbers in the copied file are the ones the 3D labels use (no second copy)', () => {
  const src = readFileSync('src/scene/labels/type.ts', 'utf8');
  assert.ok(!/\b(11\.5|650|1\.24|0\.78)\b/.test(src.replace(/\/\/.*$/gm, '').replace(/\/\*[\s\S]*?\*\//g, '')), 'type.ts holds no copied number: all come from LABEL_STYLE');
  assert.equal(LABEL_NAMES.LABEL_STYLE.NAME.size, 11.5);
});

// ── a name that may take two lines (Mohammad, 25 Nov: the right sinusoids' name, "Yes"; empty since 4 Dec, when that name became "Sinusoids", one word) ──
import { TWO_LINES, nameAbove, linesOf } from '../src/scene/labels/type.ts';
import { stationById } from '../src/scene/labels/stations.ts';

test('a two-line name: the sinusoids are one word on one line now; the two-line form keeps its geometry (one name line taller, the baseline the last line\'s) for a name listed later', () => {
  const measure = (t: string, size: number) => t.length * size * 0.56;
  const deps = { now: () => 1000, project: (_p: Vector3, o: { x: number; y: number }) => o, cameraMoving: () => false, free: () => ({ x0: 0, y0: 0, x1: PHONE.w, y1: PHONE.h }), view: () => ({ x0: 0, y0: 0, x1: PHONE.w, y1: PHONE.h }), vp: () => PHONE, reversed: () => false, words: () => null, blockers: () => [], measure, pressure: () => 5, reading: () => null, cathere: () => 0, zoom: () => 1 } as unknown as LabelDeps;
  const ctl = new LabelController(deps);
  const s = stationById('SIN_R')!, forms = ctl.stationForms(s);
  assert.equal(forms[0]!.text, 'Sinusoids');
  assert.deepEqual(Object.keys(TWO_LINES), [], 'no name takes two lines today');
  assert.equal(linesOf('Two\nlines'), 2); assert.equal(linesOf(forms[0]!.text), 1);
  assert.ok(nameAbove(2, PHONE) > 0 && nameAbove(1, PHONE) === 0);
  const pad = LS.PAD.y, h = forms[0]!.h + nameAbove(2, PHONE), above = nameAbove(2, PHONE);
  assert.ok(Math.abs(baselineAt(h, pad, above) - (pad + above + LS.BASELINE * (h - 2 * pad - above))) < 1e-9);
  assert.equal(baselineAt(forms[0]!.h, pad), baselineAt(forms[0]!.h, pad, 0), 'a one-line name: as before');
  for (const st of STATIONS) if (st.kind !== 'organ') assert.ok(!ctl.stationForms(st).some((f) => f.text.includes('\n')), `${st.id} stays on one line`);
  const css = readFileSync(new URL('../src/scene/labels/labels.css', import.meta.url), 'utf8');
  assert.match(css, /\.lb \.lb-name\[data-above\]::before \{ content: attr\(data-above\)/, 'the stylesheet writes the first line over the name');
});

test('a label with no reading wears its name in the full ink, in every look: one rule for every such name (organs, the hepatic artery, a stent\'s own label, the numbers off)', () => {
  // (capture 94f3447 S8 gave the stent's label the full ink alone; the root-cause audit of 5 Dec 2026 made it the rule for every label that is its name alone)
  for (const look of Object.keys(LS.LOOKS)) {
    const v = lookVars(look, LAPTOP);
    assert.notEqual(v['--lb-val'], v['--lb-name'], `${look}: the full ink and the second ink differ, so the rule is seen`);
  }
  const css = readFileSync(new URL('../src/scene/labels/labels.css', import.meta.url), 'utf8');
  const at = css.indexOf('.lb[data-bare] .lb-name'), rule = css.slice(at, css.indexOf('}', at));
  assert.ok(at >= 0 && rule.includes('.lb-gl .lb-g-name') && rule.includes('color: var(--lb-val)'), 'a bare name and the stent label\'s words share the full-ink rule');
});
