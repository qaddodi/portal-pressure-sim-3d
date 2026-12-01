// Review rec 71 (1 Dec 2026): Baveno VIII's stiffness rules are for compensated advanced chronic liver disease. A congested liver (FHVP >= 8 mmHg) or a vascular one (little scar with portal
// hypertension) is outside them. The FibroScan card and the slide's stiffness bar said so; the plane, the zones, the first-visit path, the carvedilol path and the gallery's bars ruled CSPH in or out
// from the same number. Now one source (charts/stiff/context.ts) feeds all of them. This runs every preset the engine has (every patient type) through each card, on the engine host in node.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { csphFingerprint } from '../scripts/gen-engine-fixture.mjs';
import { PRESETS } from '../src/engine/hales/portal/scenario.js';
import { lsmContext } from '../src/engine/hales/portal/lsm-cuts.js';
import { ctxLine, ctxOf, ctxOfFp, ctxShort } from '../src/ui/charts/stiff/context.ts';
import { stiffWords, VERDICT } from '../src/ui/charts/stiff/model.ts';
import { planeFrame } from '../src/ui/charts/plane/frame.ts';
import { PLANES, planeCtx, planeReading, planeWords } from '../src/ui/charts/plane/model.ts';
import { ZONES, zonesFrame } from '../src/ui/charts/criteria/zones.ts';
import { patientOf, pathWords, litOf, outcomeOf, readingFor } from '../src/ui/charts/path/model.ts';
import { measure } from '../src/ui/charts/measure.ts';
import type { Fingerprint } from '../src/ui/charts/fmt.ts';
import type { TextShape } from '../src/ui/charts/scene.ts';
import { ctxOf as chartCtx } from './charts-helpers.ts';

const ids: string[] = (PRESETS as { id: string }[]).map((p) => p.id);
const fps = new Map<string, Fingerprint>();
const fpOf = async (id: string) => { if (!fps.has(id)) fps.set(id, (await csphFingerprint(id)) as Fingerprint); return fps.get(id)!; };
const trueCtx = (f: Fingerprint) => lsmContext({ fhvp: f.fhvp, scar: f.scar, ppg: f.ppg, lsm: f.lsm }) as 'congested' | 'vascular' | null;

test('one source: the context every card reads is the engine\'s own, from the fingerprint, for every preset', async () => {
  const seen = { congested: 0, vascular: 0, none: 0 };
  for (const id of ids) {
    const f = await fpOf(id), want = trueCtx(f);
    assert.equal(ctxOfFp(f), want, id);
    assert.equal(ctxOf(f as never, null), want, id);
    seen[want ?? 'none']++;
  }
  // the test is only worth running if the engine has patients of each kind
  assert.ok(seen.congested > 0 && seen.vascular > 0 && seen.none > 0, JSON.stringify(seen));
});

test('the stiffness and platelets plane: a congested or vascular patient keeps the dimmed point and the reading says the rules do not apply, with the card the same height', async () => {
  const pl = PLANES.csph!;
  for (const id of ids) {
    const f = await fpOf(id), ctx = trueCtx(f);
    assert.equal(planeCtx(pl, f), ctx, id);
    for (const w of [330, 440]) {
      const c = chartCtx('light', w);
      const a = planeFrame({ plane: pl, ring: f, ctx, walk: { walk: [], armed: false } }, c).frame;
      if (!ctx) { assert.doesNotMatch(planeReading(pl, f, ctx), /rules do not apply/, id); continue; }
      // (a card never grows with its patient: the reading with the rules off is no taller than the tallest reading an ordinary patient already has, "Indeterminate" on the widest numbers)
      const tallest = planeFrame({ plane: pl, ring: { ...f, lsm: 20, plt: 250 }, ctx: null, walk: { walk: [], armed: false } }, c).frame;
      assert.ok(a.h <= tallest.h, `${id} at ${w}: the card is ${a.h} px, the tallest ordinary card ${tallest.h}`);
      assert.match(planeReading(pl, f, ctx), new RegExp(`${ctxShort(ctx)}$`), id);
      assert.doesNotMatch(planeReading(pl, f, ctx), /No CSPH|Indeterminate|\bCSPH$/, `${id}: the zone must not be named`);
      assert.match(planeWords(pl, [], f, ctx), /rules do not apply/, id);
    }
  }
});

test('the first-visit zones: the dot stays, one line says the rules do not apply, nothing overlaps it, the figure keeps its size', async () => {
  const fig = ZONES['first-visit']!;
  for (const id of ids) {
    const f = await fpOf(id), ctx = trueCtx(f), patient = { lsm: f.lsm, plt: f.plt };
    for (const w of [300, 340, 440, 520]) {
      const c = chartCtx('light', w);
      const a = zonesFrame(fig, c, 'x', patient, ctx), plain = zonesFrame(fig, c, 'x', patient, null);
      assert.equal(a.h, plain.h, `${id} at ${w}`);
      const words = a.shapes.filter((s): s is TextShape => s.k === 'text');
      const line = words.find((t) => t.s === ctxLine(ctx));
      assert.equal(!!line, !!ctx, `${id} at ${w}`);
      if (!line) continue;
      const box = (t: TextShape) => { const tw = measure(t.s, t.size, t.weight), x0 = t.anchor === 'middle' ? t.x - tw / 2 : t.anchor === 'end' ? t.x - tw : t.x; return [x0, t.y - t.size * 0.8, x0 + tw, t.y + t.size * 0.2]; };
      const [a0, a1, a2, a3] = box(line);
      for (const o of words) {
        if (o === line) continue;
        const [b0, b1, b2, b3] = box(o);
        assert.ok(a2 <= b0 || b2 <= a0 || a3 <= b1 || b3 <= a1, `${id} at ${w}: "${line.s}" overlaps "${o.s}"`);
      }
      assert.ok(a0 >= 0 && a2 <= w, `${id} at ${w}: the line runs outside the plot`);
    }
  }
});

test('the first-visit path and the carvedilol path: where the rules do not apply they say so and light no CSPH verdict', async () => {
  for (const id of ids) {
    const f = await fpOf(id), ctx = trueCtx(f);
    const first = patientOf('first-visit', { lsm: f.lsm, plt: f.plt, bmi: false, ant: false }, f);
    const stop = patientOf('stopcarv', { model: true, carv: true }, f);
    for (const [of, p] of [['first-visit', first], ['stopcarv', stop]] as const) {
      const out = outcomeOf(of, litOf(of, p));
      if (!ctx) { assert.notEqual(out, 'ctx', `${id} ${of}`); assert.equal((p as { ctx?: string }).ctx, undefined, `${id} ${of}`); continue; }
      assert.equal(out, 'ctx', `${id} ${of}`);
      const r = readingFor(of, out, p) as { head: string; why: string; next: string };
      assert.equal(r.head, ctxLine(ctx), `${id} ${of}: the head is the bar's own words`);
      assert.doesNotMatch(`${r.why} ${r.next}`, /Rules CSPH|rules CSPH (in|out)|may be stopped|ruled/, `${id} ${of}`);
      assert.match(pathWords(of, p), /rules do not apply/, `${id} ${of}`);
    }
  }
});

test('the stiffness bar says the same for the same patient (the gallery and the slide twins read the one context)', async () => {
  for (const id of ids) {
    const f = await fpOf(id), ctx = trueCtx(f);
    const w = stiffWords(Math.round(f.lsm! * 10) / 10, Math.round(f.plt!), 'liver', ctxOfFp(f));
    if (ctx) assert.ok(w.includes(VERDICT[ctx]![0]), `${id}: ${w}`); else assert.doesNotMatch(w, /rules do not apply/, id);
    if (ctx) assert.doesNotMatch(w, /CSPH ruled (in|out)/, id);
  }
});

test('every card that reads stiffness against the cut-offs takes its context from charts/stiff/context.ts', () => {
  const src = (p: string) => readFileSync(new URL(`../src/ui/${p}`, import.meta.url), 'utf8');
  // (the gallery's stiffness bar and spleen stiffness are FibroScan's foot since rec 80a: its bar takes the context from tests/fibro/ctx.ts, below)
  assert.doesNotMatch(src('widgets/catalogue.tsx'), /<StiffCard/);
  assert.match(src('tests/fibro/FibroPane.tsx'), /<StiffCard [^\n]*ctx=\{r\.ctx\}/);
  assert.match(src('talk/ToolCardBody.tsx'), /case 'stiffness': return <StiffCard[^\n]*ctx=\{stiffCtxOf\(fp, null\)\}/);
  assert.match(src('charts/plane/PlaneCard.tsx'), /planeCtx\(pl, ring\)/);
  assert.match(src('charts/criteria/CriteriaCard.tsx'), /ctxOfFp\(fp\)/);
  assert.match(src('charts/path/model.ts'), /STIFF_PATHS/);
  assert.match(src('tests/fibro/ctx.ts'), /charts\/stiff\/context\.ts/);
});

test('rec 72: the first visit path on a patient who has already decompensated says it is for cACLD and gives no CSPH advice', async () => {
  const { decompensatedOf } = await import('../src/ui/charts/stiff/decompensated.ts');
  let seen = 0;
  for (const pr of PRESETS as { id: string; facts?: { decompensated?: boolean } }[]) {
    const f = await fpOf(pr.id), dec = decompensatedOf(pr.id, 0);
    assert.equal(dec, !!pr.facts?.decompensated, pr.id);
    const p = patientOf('first-visit', { lsm: f.lsm, plt: f.plt, bmi: false, ant: false, decomp: dec }, f);
    const out = outcomeOf('first-visit', litOf('first-visit', p));
    if (!dec) { assert.notEqual(out, 'dec', pr.id); continue; }
    seen++;
    assert.equal(out, 'dec', pr.id);
    const r = readingFor('first-visit', out, p) as { head: string; why: string; next: string };
    assert.equal(r.head, 'Decompensated: this path is for a first visit with cACLD');
    assert.doesNotMatch(`${r.why} ${r.next}`, /Start|carvedilol preferred|Repeat LSM|rules CSPH (in|out)/i, pr.id);
  }
  assert.ok(seen > 0);
  assert.equal(decompensatedOf('healthy', 2), true);
  assert.equal(decompensatedOf('healthy', 1), false);
});
