// Rec 83 (1 Dec 2026, his "all yes", option 1): the live Pressure card keeps the patient as they stood before your last change as its faint dotted earlier line, easing in, holding a few
// seconds and fading to nothing, or fading when you make the next change. Compare's pinned moment wins. Gallery and pinned cards only: a slide's card shows that slide's values.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { LAST_BURST_MS, LAST_FADE_MS, LAST_HOLD_MS, NO_CHANGE, alphaOf, nextAt, noteChange, settle, shownAt, type LastChange } from '../src/ui/widgets/last-change.ts';

const A = { v: 'before first' }, B = { v: 'before second' };
const at = (s: LastChange<typeof A>, t: number) => { const k = shownAt(s, t); return k ? { fp: k.fp, a: +alphaOf(k, t).toFixed(3) } : null; };

test('a change keeps the patient before it: eased in, held a few seconds, then faded to nothing, never popping', () => {
  let s: LastChange<typeof A> = NO_CHANGE;
  s = noteChange(s, 1000, A);
  assert.deepEqual(at(s, 1000), { fp: A, a: 0 }, 'it eases in from nothing');
  assert.deepEqual(at(s, 1000 + LAST_FADE_MS), { fp: A, a: 1 });
  assert.equal(at(s, 1000 + LAST_FADE_MS + LAST_HOLD_MS - 1)!.a, 1, 'held a few seconds');
  const end = 1000 + 2 * LAST_FADE_MS + LAST_HOLD_MS;
  assert.equal(at(s, end - 1)!.a < 0.01, true, 'faded to nothing (opacity to zero)');
  assert.equal(at(s, end), null);
  assert.equal(settle(s, end).cur, null);
  // every step of the way is small: nothing pops
  let prev = 0;
  for (let t = 1000; t < end; t += 16) { const a = at(s, t)?.a ?? 0; assert.ok(Math.abs(a - prev) < 0.1, `a step at ${t}: ${prev} -> ${a}`); prev = a; }
});

test('a slider dragged is one change: the line keeps the state before the drag began and stays its few seconds from the last touch', () => {
  let s: LastChange<typeof A> = NO_CHANGE;
  s = noteChange(s, 0, A);
  for (let t = 100; t <= 2000; t += 100) s = noteChange(s, t, { v: `mid ${t}` });
  assert.equal(at(s, 2000)!.fp, A);
  assert.equal(at(s, 2000 + LAST_HOLD_MS - 1)!.a, 1);
});

test('the next change: the line shown fades out from where it stands, then the new one eases in; never two lines at once', () => {
  let s: LastChange<typeof A> = NO_CHANGE;
  s = noteChange(s, 0, A);
  const t1 = LAST_FADE_MS / 2 + LAST_BURST_MS + 500;   // fully in, after the burst
  s = noteChange(s, t1, B);
  assert.deepEqual(at(s, t1), { fp: A, a: 1 }, 'the old line starts its fade from where it was');
  assert.ok(at(s, t1 + LAST_FADE_MS / 2)!.a < 1 && at(s, t1 + LAST_FADE_MS / 2)!.fp === A);
  assert.equal(at(s, t1 + LAST_FADE_MS)!.fp, B, 'then the new one');
  assert.equal(at(s, t1 + LAST_FADE_MS)!.a, 0, 'which eases in from nothing');
  assert.equal(at(s, t1 + 2 * LAST_FADE_MS)!.a, 1);
  let prev = 1;
  for (let t = t1; t < t1 + 2 * LAST_FADE_MS; t += 16) { const a = at(s, t)!.a; assert.ok(Math.abs(a - prev) < 0.1, `${t}: ${prev} -> ${a}`); prev = a; }
  // let go mid-fade-in: the old line fades from its own opacity, not from full
  let m: LastChange<typeof A> = noteChange(NO_CHANGE, 0, A);
  m = noteChange(m, LAST_BURST_MS + 1, B);   // (A is fully in by then: LAST_FADE_MS < LAST_BURST_MS)
  assert.ok(LAST_FADE_MS < LAST_BURST_MS);
  assert.equal(nextAt(m, LAST_BURST_MS + 1), LAST_BURST_MS + 1 + LAST_FADE_MS, 'the card is told at the hand-over');
});

test('with nothing printed yet nothing is kept; the pinned moment wins on the card; slides are untouched', () => {
  assert.equal(shownAt(noteChange(NO_CHANGE, 0, null), 0), null);
  const cat = readFileSync(new URL('../src/ui/widgets/catalogue.tsx', import.meta.url), 'utf8');
  assert.match(cat, /before = pinned \?\? /, 'Compare\'s pinned moment first');
  assert.match(cat, /beforeFade=\{pinned \? null : /, 'a pinned moment stands at full, never fades');
  // (the slide's card: the talk's ToolCard never reads the last change)
  const tool = readFileSync(new URL('../src/ui/talk/ToolCardBody.tsx', import.meta.url), 'utf8');
  assert.doesNotMatch(tool, /useLastChange|beforeFade/);
});

test('the earlier line and its name are drawn at the fade\'s opacity, and at full with no fade (a slide\'s line, a pinned moment)', async () => {
  const { profileFrame } = await import('../src/ui/charts/profile/frame.ts');
  const { restView } = await import('../src/ui/charts/profile/glide.ts');
  const { planProfile, goalOf, profOf, SPANS } = await import('../src/ui/charts/profile/model.ts');
  // (the profile gallery's specimen numbers, profile/entry.ts)
  const HEALTHY = profOf([12, 8.1, 7.6, 6.9, 5.2, 4.6, 4, 3.5], 2.3, 4.1, 3), CIRRHOSIS = profOf([21, 17.6, 17.3, 16.2, 6.3, 5.1, 4.6, 4], 11.1, 13, 12.2);
  const AFTER_TIPS = profOf([17.5, 14.2, 13.7, 13.9, 5, 4.6, 4.5, 3.9], 9.3, 9.7, 9.4);
  const { ctxOf } = await import('./charts-helpers.ts');
  const c = ctxOf('light', 420, 'desktop');
  const plan = planProfile(420, 0, 13, goalOf(AFTER_TIPS!, HEALTHY!, CIRRHOSIS!), HEALTHY!, CIRRHOSIS!, SPANS, 'Before');
  const draw = (bfA?: number) => profileFrame(plan, restView(plan), c, bfA === undefined ? {} : { bfA });
  const full = draw(), half = draw(0.5), none = draw(0);
  const name = (f: ReturnType<typeof draw>) => f.shapes.find((s) => s.k === 'text' && s.s === 'Before') as { alpha?: number } | undefined;
  assert.ok(name(full), 'the line is named');
  assert.equal(name(full)!.alpha ?? 1, 1);
  assert.equal(name(half)!.alpha, 0.5);
  assert.equal(name(none)!.alpha, 0);
  assert.equal(full.shapes.length, half.shapes.length, 'the same pieces: only their opacity moves');
  const pens = (f: ReturnType<typeof draw>) => f.shapes.filter((s) => s.k === 'path' && (s as { pen?: { dash?: unknown } }).pen?.dash).map((s) => (s as unknown as { pen: { color: number[] } }).pen.color[3]!);
  const a = pens(full), b = pens(half);
  assert.equal(a.length, b.length);
  assert.ok(a.some((x, i) => Math.abs(b[i]! - x * 0.5) < 1e-6 && x > 0), 'the earlier line\'s dashes at half');
});

test('every gallery chart that draws Compare\'s Then takes the last change the same way: the Pressure card\'s dotted line and the Pressure and flow plane\'s stop, the pin first', () => {
  const pic = readFileSync(new URL('../src/ui/widgets/pictures.tsx', import.meta.url), 'utf8');
  assert.match(pic, /const stops = pinned \? \[\{ f: pinned as Fp, name: pinnedName \}\] : last \? \[\{ f: last\.fp, name: LAST_NAME \}\] : \[\];/);
  // (the charts that draw a pinned moment: each reads the last change too, so none is left out)
  const cat = readFileSync(new URL('../src/ui/widgets/catalogue.tsx', import.meta.url), 'utf8');
  const drawsPin = [...cat.matchAll(/case '([\w-]+)': return <(\w+)[^\n]*pinned=\{pinned\}/g)].map((m) => m[2]!);
  const reads = (c: string) => (c === 'ProfileLive' ? cat : pic).includes('useLastChange()');
  for (const c of drawsPin.filter((x) => x !== 'ThenNowPicture')) assert.ok(reads(c), `${c} keeps the last change`);
  assert.ok(drawsPin.includes('ProfileLive') && drawsPin.includes('PlanePicture'), drawsPin.join());
});

test('one fade for both: the plane\'s Before stop and trail are drawn at the same opacity the Pressure card\'s Before line reads, from the same source', async () => {
  const { planeFrame } = await import('../src/ui/charts/plane/frame.ts');
  const { PLANES } = await import('../src/ui/charts/plane/model.ts');
  const { ctxOf } = await import('./charts-helpers.ts');
  const pic = readFileSync(new URL('../src/ui/widgets/pictures.tsx', import.meta.url), 'utf8'), cat = readFileSync(new URL('../src/ui/widgets/catalogue.tsx', import.meta.url), 'utf8');
  assert.match(pic, /stopsFade=\{pinned \? null : last\?\.fade \?\? null\}/);
  assert.match(cat, /beforeFade=\{pinned \? null : last\?\.fade \?\? null\}/);
  for (const f of ['src/ui/charts/plane/PlaneCard.tsx', 'src/ui/charts/profile/ProfileCard.tsx']) assert.match(readFileSync(new URL(`../${f}`, import.meta.url), 'utf8'), /useBeforeFade\(/, `${f} asks for frames through before-fade.ts`);
  const base = { pvFlow: 1.2, ppg: 14, hvpg: 14 } as Record<string, number>;
  const c = ctxOf('light', 420, 'desktop'), pl = PLANES['flow-ppg']!;
  const draw = (trailA?: number) => planeFrame({ plane: pl, ring: base, card: true, stops: [{ f: { ...base, pvFlow: 1.9, ppg: 6 }, name: 'Before' }], walk: { walk: [], armed: false }, ...(trailA === undefined ? {} : { trailA }) }, c).frame;
  const full = draw(), half = draw(0.5);
  const name = (f: ReturnType<typeof draw>) => f.shapes.find((s) => s.k === 'text' && s.s === 'Before') as { alpha?: number } | undefined;
  assert.ok(name(full)); assert.equal(name(full)!.alpha ?? 1, 1); assert.equal(name(half)!.alpha, 0.5);
  assert.equal(full.shapes.length, half.shapes.length);
  assert.equal(full.h, half.h);
});
