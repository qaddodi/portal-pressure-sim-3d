// The printed Doppler strips (owner, 14 Dec 2026, his tap "Fix all three" on the card "Fix the three Doppler figure problems?"; review lanes lane-5-25, lane-5-26, lane-5-29 and outflow N11).
//   1. One velocity axis. Each printed strip fitted its own scale, so a slow portal vein (14 cm/s) filled its strip as fully as a normal one (27 cm/s) and the slowing the figure teaches was hidden.
//      Rule, in every talk: every strip that samples one kind of vessel reads on one axis (the same ticks at the same heights), the axis holds every one of those strips, and a paired trace reads on
//      its own vessel's axis. A slide with its own Nyquist scale (an aliasing slide) keeps it.
//   2. A triphasic normal hepatic vein. The model's breath swung the healthy right hepatic vein's forward peak about threefold, so a 3 s strip caught one tall beat and a few small ones. The printed
//      hepatic vein is recorded with the breath held (notes-make.ts BREATH_HELD_KINDS; Scheinfeld 2009, PMID 19926763: a, S, v and D; Altinkaya 2011, PMID 20138450: triphasic in 91% of healthy adults
//      holding the breath after a quiet expiration). Rule: every healthy hepatic vein printed in any talk shows, in every whole beat of its strip, flow turned back toward the liver (the a wave),
//      the four waves named in order, and beats alike.
//   3. Words that state where a curve crosses a cut-off say where the printed curve crosses it. The TIPS key said 40% and 50% beside a curve crossing at about 49% and 58%.
//      Rule, on every curve slide of every talk: "at about N%" next to a threshold is the x at which one of the slide's lines crosses that threshold, to the nearest 5.
// Node only, from the baked recordings and curves (no browser, no render).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { ensureChartsBaked } from './baked-decks.ts';
import { SOURCE_IDS, loadSource } from '../src/decks/source.ts';
import { trustNotes, notesOf, type DopNote } from '../src/ui/charts/baked/notes.ts';
import { trustBaked, bakedCurve } from '../src/ui/charts/baked/store.ts';
import { curveKey } from '../src/ui/charts/curve/data.ts';
import { build, dopplerFlow, talkAxes, BOX_H, type Tool } from '../src/ui/tests/doppler/print-build.ts';
import { sharedAxes, axisHolding, sidesOf, kindOf, pairKindOf, type Strip } from '../src/ui/tests/doppler/print-axis.ts';
import { BREATH_HELD_KINDS, heldBreath } from '../src/ui/charts/baked/notes-make.ts';
import { hvWaves } from '../src/ui/tests/doppler/waves.ts';
import { DopplerModel } from '../src/ui/tests/doppler/model.ts';
import { TILE } from '../src/ui/charts/tiles.generated.ts';
import { SAY } from '../src/decks/say/index.ts';
import { expandFactText } from '../src/clinical/expand.ts';
import type { CopiedDeck } from '../src/decks/hp/types.ts';

type Any = any;
ensureChartsBaked();
const decks: CopiedDeck[] = await Promise.all(SOURCE_IDS.map((id) => loadSource(id)));
const toolOf = (s: unknown): Any => (s as { tool?: Any }).tool ?? {};

test('the shared axis holds every strip of its kind and its pair, on the scanner\'s own steps; a fixed-scale slide keeps its own', () => {
  for (const [pos, neg] of [[30, 0], [0, 80], [45, 12], [8, 8], [200, 3]] as const) {
    const a = axisHolding(pos, neg), s = sidesOf(a);
    assert.ok(pos <= 0.85 * s.up + 1e-9 && neg <= 0.85 * s.down + 1e-9, `${pos}/${neg}: holds both sides (${JSON.stringify(a)})`);
  }
  const w = (pos: number, neg: number, pairPos = 0, pairNeg = 0) => ({ pos, neg, pairPos, pairNeg, h: 154 });
  const strips: Strip[] = [
    { key: 'slow', probe: 'PV_TRUNK', pair: false, fixed: false, want: w(12, 0) },
    { key: 'normal', probe: 'PV_TRUNK', pair: true, fixed: false, want: w(40, 0, 5, 45) },
    { key: 'branch', probe: 'PVH_L', pair: false, fixed: false, want: w(9, 0) },
    { key: 'hv', probe: 'RHV_IVC', pair: false, fixed: false, want: w(6, 50) },
    { key: 'alias', probe: 'TIPS', pair: false, fixed: true, want: w(180, 0) },
    { key: 'jet', probe: 'TIPS', pair: false, fixed: false, want: w(150, 0) },
  ];
  const ax = sharedAxes(strips);
  assert.deepEqual({ ...ax.get('slow'), pair: null }, { ...ax.get('normal'), pair: null }, 'two portal strips: one axis');
  assert.ok(ax.get('slow')!.tick > 0, 'with one labelled step');
  assert.deepEqual(ax.get('slow'), ax.get('branch'), 'a portal branch is a portal vein');
  assert.deepEqual(ax.get('normal')!.pair, { scale: ax.get('hv')!.scale, base: ax.get('hv')!.base }, 'the paired hepatic vein reads on the hepatic veins\' axis');
  assert.equal(ax.get('alias'), null, 'an aliasing slide keeps its Nyquist scale');
  assert.ok(ax.get('jet')!.scale >= 150 / 0.85, 'a stent is its own kind, and the fixed slide does not set it');
  assert.ok(ax.get('slow')!.scale < 100, 'like with like: no stent jet flattens a portal vein');
});

/** Every printed strip of every talk, drawn as the notes draw it: its axis and the ticks it prints. */
interface Drawn { deck: string; slide: string; kind: string; tool: Any; note: DopNote; ticks: string; want: Any; axis: Any }
const drawn: Drawn[] = [];
for (const d of decks) {
  if (!trustNotes(d)) continue;
  const notes = notesOf(d.id)!, axes = talkAxes(notes, d.slides);
  for (const s of d.slides as Any[]) {
    const tool = toolOf(s), note = notes.doppler[s.id];
    if (tool.kind !== 'doppler' || !note || dopplerFlow(note) !== 'flow') continue;
    const axis = axes.get(s.id) ?? null, { m, frame } = build(note, tool as Tool, 420, null, false, axis);
    const ticks = (frame.shapes as Any[]).filter((x) => x.k === 'text' && /^tick-?\d+$/.test(x.key ?? '')).map((x) => x.s).join(' ');
    drawn.push({ deck: d.id, slide: s.id, kind: kindOf(note.probe), tool, note, ticks, want: { ...m.want }, axis });
  }
}

test('every printed Doppler strip of one kind of vessel in a talk reads on one velocity axis that holds it', () => {
  assert.ok(drawn.length >= 15, `the walk finds the printed strips (${drawn.length}): the notes are baked`);
  const byGroup = new Map<string, Drawn[]>();
  for (const x of drawn) if (!(Number(x.tool.scale) > 0)) byGroup.set(`${x.deck} ${x.kind}`, [...(byGroup.get(`${x.deck} ${x.kind}`) ?? []), x]);
  let shared = 0;
  for (const [g, xs] of byGroup) {
    // (one axis: the same scale and baseline, so the same numbers on the scale; a figure with a paired trace under it draws the same axis over a shorter trace, the card's own split)
    assert.equal(new Set(xs.map((x) => JSON.stringify({ scale: x.axis.scale, base: x.axis.base }))).size, 1, `${g}: ${xs.map((x) => `${x.slide} ${JSON.stringify(x.axis)}`).join('; ')}`);
    assert.equal(new Set(xs.map((x) => x.ticks)).size, 1, `${g}: ${xs.map((x) => `${x.slide} [${x.ticks}]`).join('; ')}`);
    for (const x of xs) {
      const s = sidesOf(x.axis);
      assert.ok(x.want.pos <= s.up + 1e-6 && x.want.neg <= s.down + 1e-6, `${x.deck}/${x.slide}: its trace (${x.want.pos.toFixed(1)} / ${x.want.neg.toFixed(1)} cm/s) fits the shared axis ${JSON.stringify(x.axis)}`);
      if (x.tool.pair) {
        const p = x.axis.pair, pk = pairKindOf(x.note.probe), own = drawn.find((y) => y.deck === x.deck && y.kind === pk && !(Number(y.tool.scale) > 0));
        assert.ok(p, `${x.deck}/${x.slide}: its paired trace has an axis`);
        if (own) assert.deepEqual(p, { scale: own.axis.scale, base: own.axis.base }, `${x.deck}/${x.slide}: the paired ${pk} reads on the talk's ${pk} axis`);
      }
    }
    if (xs.length > 1) shared++;
  }
  assert.ok(shared >= 3, `talks with two or more strips of a kind sharing an axis: ${shared}`);
  // (the slow portal vein of the Doppler talk prints lower than the normal one: what the shared axis is for)
  const dop = (id: string) => drawn.find((x) => x.deck === 'doppler' && x.slide === id);
  if (dop('slow') && dop('normal')) assert.ok(dop('slow')!.want.pos < 0.6 * dop('normal')!.want.pos, 'slow flow reads slower than normal flow on the same axis');
});

test('a hepatic vein prints recorded with the breath held, and every healthy one is triphasic in every beat', () => {
  assert.ok(BREATH_HELD_KINDS.has('hepatic') && !BREATH_HELD_KINDS.has('portal'), 'hepatic veins held; the portal vein keeps its respiratory phasicity');
  assert.equal((heldBreath({ params: { respiration: true, cirrhosis: 0.5 } }) as Any).params.respiration, false);
  assert.equal((heldBreath({ params: { respiration: true, cirrhosis: 0.5 } }) as Any).params.cirrhosis, 0.5, 'nothing else about the patient changes');
  const healthy = (p: Any) => p && !p.cirrhosis && !p.tr && !p.pericardial && (p.contractility ?? 1) === 1 && !Object.keys(p.thrombus ?? {}).length && !Object.keys(p.stenosis ?? {}).length;
  const hv = drawn.filter((x) => x.kind === 'hepatic' && healthy(x.note.params));
  assert.ok(hv.length >= 2, `the walk finds the healthy hepatic veins printed (${hv.length}: Doppler, Outflow)`);
  for (const x of hv) {
    const { m } = build(x.note, x.tool as Tool, 420, null, false, x.axis);
    const buf = (m.buf as number[][]), t1 = buf[buf.length - 1]![0]!, t0 = t1 - m.sweep;
    const ph = x.note.rec.ch.ph!, vel = x.note.rec.ch.vel!, dt = x.note.rec.dt, n = vel.length, from = n - Math.round(m.sweep / dt);
    // (the whole beats inside the printed window, cut where the cardiac phase wraps)
    const beats: number[][] = [];
    let cur: number[] = [];
    for (let i = from; i < n; i++) { if (i > from && ph[i]! < ph[i - 1]!) { if (beats.length || cur.length) beats.push(cur); cur = []; } cur.push(vel[i]!); }
    const whole = beats.slice(1);
    assert.ok(whole.length >= 2, `${x.deck}/${x.slide}: ${whole.length} whole beats in the strip`);
    const peaks = whole.map((b) => Math.max(...b));
    for (const [i, b] of whole.entries()) assert.ok(Math.min(...b) < -1, `${x.deck}/${x.slide} beat ${i}: flow turns back toward the liver (the a wave), lowest ${Math.min(...b).toFixed(1)} cm/s`);
    assert.ok(Math.max(...peaks) / Math.min(...peaks) < 1.15, `${x.deck}/${x.slide}: the beats are alike (forward peaks ${peaks.map((p) => p.toFixed(1)).join(', ')})`);
    const w = hvWaves(buf, t0, t1, m.rd.pol() as number);
    assert.ok(w, `${x.deck}/${x.slide}: the a, S, v and D waves are named in the printed strip`);
    assert.deepEqual(w!.map((q) => q[2]), ['a', 'S', 'v', 'D'], `${x.deck}/${x.slide}: in order`);
  }
  // (the strip's height stays the card's)
  assert.equal(BOX_H, 200);
});

/** The thresholds a sentence states (a number with the unit of one of the slide's lines), with where each stands in the text. */
function thresholds(text: string, units: readonly string[]): { v: number; u: string; at: number }[] {
  const out: { v: number; u: string; at: number }[] = [];
  for (const m of text.matchAll(/(\d+(?:\.\d+)?)\s*(mmHg|cm\/s)/g)) if (units.includes(m[2]!)) out.push({ v: Number(m[1]), u: m[2]!, at: m.index! });
  return out;
}
/** Where a line crosses a level, its x by straight lines between the curve's points (null: it never does). */
function crossing(xs: readonly number[], ys: readonly number[], level: number): number | null {
  for (let i = 1; i < xs.length; i++) {
    const a = ys[i - 1]! - level, b = ys[i]! - level;
    if (a === 0) return xs[i - 1]!;
    if (a * b < 0) return xs[i - 1]! + ((xs[i]! - xs[i - 1]!) * a) / (a - b);
  }
  return null;
}

test('words that say where a curve crosses a cut-off ("at about N%") say where the printed curve crosses it', () => {
  let checked = 0;
  for (const d of decks) {
    const baked = trustBaked(d);
    for (const s of d.slides as Any[]) {
      const tool = toolOf(s);
      if (tool.kind !== 'curve') continue;
      const words = [s.line, s.notes, SAY[d.id]?.[s.id]].filter((t): t is string => typeof t === 'string').map(expandFactText);
      const says = words.flatMap((t) => [...t.matchAll(/\b(?:at|At) about (\d+)%/g)].map((m) => ({ t, n: Number(m[1]), at: m.index! })));
      if (!says.length) continue;
      assert.ok(baked, `${d.id}/${s.id}: its curve is baked (node scripts/bake-charts.mjs)`);
      const c = bakedCurve(d.id, curveKey(tool, `${d.id}/${s.id}`)) as { s?: { xs: number[]; ys: number[][] } } | null;
      assert.ok(c?.s, `${d.id}/${s.id}: the baked curve is found`);
      const lines = (tool.lines as string[]).map((k, i) => ({ k, u: String((TILE as Any)[k]?.u ?? ''), ys: c!.s!.ys[i]! }));
      for (const q of says) {
        // (the threshold the "at about" belongs to: the nearest one in its own sentence)
        const sentence = q.t.slice(Math.max(0, q.t.lastIndexOf('. ', q.at) + 1), q.t.indexOf('.', q.at + 10) < 0 ? undefined : q.t.indexOf('.', q.at + 10));
        const off = Math.max(0, q.t.lastIndexOf('. ', q.at) + 1);
        const th = thresholds(sentence, lines.map((l) => l.u)).sort((a, b) => Math.abs(a.at + off - q.at) - Math.abs(b.at + off - q.at))[0];
        assert.ok(th, `${d.id}/${s.id}: "${sentence.trim()}" names the threshold it crosses`);
        const xs: number[] = lines.filter((l: { u: string }) => l.u === th!.u).map((l) => crossing(c!.s!.xs as number[], l.ys, th!.v)).filter((x): x is number => x != null);
        assert.ok(xs.some((x) => Math.round(x / 5) * 5 === q.n), `${d.id}/${s.id}: "at about ${q.n}%" for ${th!.v} ${th!.u}, where the curve crosses at ${xs.map((x) => x.toFixed(1)).join(' or ')}%`);
        checked++;
      }
    }
  }
  assert.ok(checked >= 4, `crossings checked: ${checked} (the TIPS key and its say line, two each)`);
});

// 4. The notes draw a spectrum's outline (18 Dec, review item 2: portal Dopplers printed as grain): a thin line along the band's top, in every printed spectrum; the app's card draws none.
const PEN_W = 1.25;
const outlines = (frame: Any): Any[] => (frame.shapes as Any[]).filter((s) => s.k === 'path' && s.pen?.w === PEN_W && Array.isArray(s.pts));
const baselineY = (frame: Any): number => (frame.shapes as Any[]).find((s) => s.k === 'line' && s.pen?.w === 1 && s.y1 === s.y2 && s.x2 - s.x1 > 100)?.y1 ?? NaN;

test('the app\'s own Doppler card draws no outline (only the notes switch it on)', () => {
  assert.equal(new DopplerModel({ probe: 'PV_TRUNK', gate: '', params: {} }).trace, false);
});

test('every printed spectrum of every talk has its outline, inside the trace and on the side of the baseline the flow is on', () => {
  let strips = 0;
  for (const d of decks) {
    if (!trustNotes(d)) continue;
    const notes = notesOf(d.id)!, axes = talkAxes(notes, d.slides);
    for (const s of d.slides as Any[]) {
      const tool = (s.tool ?? {}) as Any, note = notes.doppler[s.id];
      if (tool.kind !== 'doppler' || !note || dopplerFlow(note) !== 'flow') continue;
      const { m, frame } = build(note, tool as Tool, 330, null, true, axes.get(s.id) ?? null);
      if (m.mode === 'variance') continue;
      const paths = outlines(frame), y0 = baselineY(frame);
      strips++;
      assert.ok(paths.length >= 1, `${d.id}/${s.id}: the spectrum has an outline`);
      assert.ok(Number.isFinite(y0), `${d.id}/${s.id}: the baseline is found`);
      for (const p of paths) {
        const pts = p.pts as number[];
        for (let i = 0; i < pts.length; i += 2) assert.ok(pts[i + 1]! >= 0 && pts[i + 1]! <= BOX_H && pts[i]! >= 0 && pts[i]! <= 330, `${d.id}/${s.id}: outline point ${i / 2} is inside the picture`);
      }
      const ys = paths.flatMap((p) => p.pts as number[]).filter((_, i) => i % 2), side = Math.sign(y0 - (ys.reduce((a: number, b: number) => a + b, 0) / ys.length));
      assert.ok(side !== 0, `${d.id}/${s.id}: the outline stands off the baseline`);
    }
  }
  assert.ok(strips >= 15, `the walk finds the printed strips (${strips}): the notes are baked`);
});

test('a slower recording prints a lower outline (the slow portal vein of the Doppler talk, against the normal one, on the same axis)', () => {
  const d = decks.find((x) => x.id === 'doppler');
  if (!d || !trustNotes(d)) return;
  const notes = notesOf('doppler')!, axes = talkAxes(notes, d.slides);
  const top = (id: string): number => {
    const s = (d.slides as Any[]).find((x) => x.id === id), note = notes.doppler[id];
    if (!s || !note || dopplerFlow(note) !== 'flow') return NaN;
    const { frame } = build(note, s.tool as Tool, 330, null, true, axes.get(id) ?? null);
    return Math.min(...outlines(frame).flatMap((p) => (p.pts as number[]).filter((_, i) => i % 2)));
  };
  const slow = top('slow'), normal = top('normal');
  if (Number.isFinite(slow) && Number.isFinite(normal)) assert.ok(slow > normal + 5, `slow ${slow.toFixed(0)} px is lower on the page than normal ${normal.toFixed(0)} px`);
});
