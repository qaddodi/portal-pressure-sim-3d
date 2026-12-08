// The lymph weeping as cartoon dew (Mohammad 8 Dec 2026, mock v5: "I like v5", then "build it on the real thing and make it integrate well"; docs/approved/lymph-dew.md).
// Pins: only the Ascites talk's overrun and fill slides ask for it; the slide's ask reaches the scene through the one reconciler; the amount follows the liver's own lymph overflow;
// the lobule's beads sit on its lymphatics as the mock laid them, none touching, none on a tract's other vessels; the liver's sit inside its own lower edge (the mesh's outline, the
// mock's traced edge to within 3%), off the cava and portal crossing, with five runners; the glow is the mock's 12 px line blurred 6 px at 0.32, faded upward; the colours are the
// tokens', the mock's own; the draw orders hold; Pause and Reduce Motion hold the cycle.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { type BufferGeometry, Matrix4 } from 'three';
import { ORGAN_MESHES, setOrganData } from '../src/scene/organs/meshes.ts';
import { AG_IDS, loadAgDeck } from '../src/decks/ag/index.ts';
import { HP_IDS, loadHpDeck } from '../src/decks/hp/index.ts';
import type { CopiedDeck, CopiedSlide } from '../src/decks/hp/types.ts';
import { figurePlan } from '../src/ui/deck/figure-plan.ts';
import { figureCalls } from '../src/ui/deck/figure-calls.ts';
import { EMPTY_INTENT } from '../src/scene/intent.ts';
import { reconcile, type ReconcileTarget } from '../src/scene/reconcile.ts';
import { ORDER, ORGAN_ORDER, GUT_RENDER, organOrder } from '../src/scene/compositor.ts';
import { DEW_K, DEW_PEAK, WEEP_FULL, dewColours, dewLife, dewMotion, liverOverflow, weepAmount } from '../src/scene/disease/dew.ts';
import { LOBULE_DEW_PX, lobuleDew } from '../src/scene/lobule/dew.ts';
import { buildLobule } from '../src/scene/lobule/geometry.ts';
import { DISC_R } from '../src/scene/lobule/widths.ts';
import { CROSSING, CROSSING_HALF_PX, GLOW, LIVER_DEW_PX, LiverWeep, RUNNERS, glowAt, liverDew, meshOutline, weepingEdge } from '../src/scene/disease/weep.ts';
import { lookColours } from '../src/scene/lobule/lz-colours.ts';
import { D_SMALL } from '../src/ui/motion.ts';

const decks: CopiedDeck[] = [];
for (const id of AG_IDS) decks.push((await loadAgDeck(id)) as CopiedDeck);
for (const id of HP_IDS) decks.push(await loadHpDeck(id));

test('only the Ascites talk\'s overrun (the lobule) and fill (the whole figure) slides weep, and the ask reaches the plan and the figure\'s calls', () => {
  const weeping: string[] = [];
  for (const d of decks) for (const s of d.slides) {
    const p = figurePlan(s as CopiedSlide);
    if (p.weep) { weeping.push(`${d.id}/${s.id}`); assert.equal(figureCalls(p, {}).weep, true, `${d.id}/${s.id}: the calls carry it`); }
  }
  assert.deepEqual(weeping.sort(), ['ascites/fill', 'ascites/overrun']);
});

test('the reconciler turns the slide\'s weep on and off, and makes no call while it stays', () => {
  const got: boolean[] = [];
  const to = { setNamedVessels() {}, pinOrgans() {}, setSinceRef() {}, markVessels() {}, pick() {}, setResistors() {}, setCaudatePin() {}, setSlideFocus() {}, pointVessels() {}, setWeep(on: boolean) { got.push(on); } } as ReconcileTarget;
  const a = reconcile(EMPTY_INTENT, { ...EMPTY_INTENT, weep: true }, to);
  const b = reconcile(a, { ...a, named: ['x'] }, to);
  reconcile(b, { ...EMPTY_INTENT }, to);
  assert.deepEqual(got, [true, false]);
});

test('the amount follows the liver\'s own overflow: none without it, all of it at the overrun\'s end, eased between', () => {
  assert.equal(weepAmount(liverOverflow({ lymphOver: 0, hepLymph: 0.91, splLymph: 0 })), 0, 'a healthy liver (healthy preset metrics) does not weep');
  assert.equal(weepAmount(liverOverflow(undefined)), 0);
  // (the engine's overrun end, day 60 of the slide's ramp: 0.764 mL/min over capacity, the liver making 3.67 of the 7.35 mL/min of lymph)
  const end = liverOverflow({ lymphOver: 0.764, hepLymph: 3.67, splLymph: 3.68 });
  assert.ok(Math.abs(end - 0.3815) < 0.001, `the liver's share ${end}`);
  assert.equal(weepAmount(end), 1, 'full dew at the end');
  assert.ok(end >= WEEP_FULL);
  let last = 0;
  for (let o = 0; o <= WEEP_FULL; o += WEEP_FULL / 50) { const a = weepAmount(o); assert.ok(a >= last - 1e-12, 'rises'); last = a; }
});

test('a bead nucleates small, grows, holds whole most of its turn, fades to nothing and is gone a little while', () => {
  assert.deepEqual(dewLife(0), [0, 0]);
  assert.ok(Math.abs(dewLife(0.04)[0] - 0.3) < 1e-9, 'nucleates at 0.3 of its size (the mock\'s scale(.3))');
  let whole = 0, gone = 0;
  for (let u = 0; u < 1; u += 0.001) { const [s, a] = dewLife(u); if (s === 1 && a === 1) whole++; if (a === 0) gone++; assert.ok(s >= 0 && s <= 1 && a >= 0 && a <= 1); }
  assert.ok(whole > 550 && whole < 650, `whole ${whole / 10}% of the turn`);
  assert.ok(gone > 40 && gone < 100, `gone ${gone / 10}% of the turn`);
});

test('the lobule\'s dew: a crown round each tract\'s lymphatic and beads along each edge lymphatic, at the mock\'s sizes, none touching, none on the tract\'s other vessels', () => {
  const net = buildLobule(), d = lobuleDew(net), px = LOBULE_DEW_PX;
  const tract = d.filter((b) => b.at === 'tract'), edge = d.filter((b) => b.at === 'edge');
  assert.ok(tract.length >= 18 && tract.length <= 36, `crown beads ${tract.length}`);
  assert.ok(edge.length >= 30 && edge.length <= 48, `edge beads ${edge.length}`);
  for (const t of net.triads) {
    const own = tract.filter((b) => Math.hypot(b.x - t.lv[0], b.y - t.lv[1]) < 17 * px);
    assert.ok(own.length >= 2 && own.length <= 6, `tract ${t.i}: ${own.length} beads in its crown`);
    for (const b of own) {
      const r = Math.hypot(b.x - t.lv[0], b.y - t.lv[1]) / px;
      assert.ok(r >= 7.5 - 1e-6 && r <= 15.5 + 1e-6, `tract ${t.i}: a bead ${r.toFixed(1)} px from its lymphatic`);
    }
    for (const b of d) {
      assert.ok(Math.hypot(b.x - t.x, b.y - t.y) > DISC_R.pv + b.r, `tract ${t.i}: a bead on the venule`);
      assert.ok(Math.hypot(b.x - t.ha[0], b.y - t.ha[1]) > DISC_R.ha * 1.6 + b.r, `tract ${t.i}: a bead on the arteriole`);
      assert.ok(Math.hypot(b.x - t.bd[0], b.y - t.bd[1]) > DISC_R.bd * 1.6 + b.r, `tract ${t.i}: a bead on the ductule`);
    }
  }
  // (every edge bead within 6 px of an edge lymphatic's line)
  const lts = net.courses.filter((c) => c.kind === 'lt').flatMap((c) => c.pts);
  for (const b of edge) assert.ok(Math.min(...lts.map((p) => Math.hypot(p[0] - b.x, p[1] - b.y))) < 6.5 * px, 'an edge bead off its lymphatic');
  for (let i = 0; i < d.length; i++) {
    assert.ok(d[i]!.r >= 1.2 * DEW_K * px - 1e-9 && d[i]!.r <= 4.4 * DEW_K * px + 1e-9, 'the mock\'s sizes at 0.8');
    for (let j = i + 1; j < d.length; j++) assert.ok(Math.hypot(d[i]!.x - d[j]!.x, d[i]!.y - d[j]!.y) > d[i]!.r + d[j]!.r, 'two beads touch');
  }
  assert.deepEqual(lobuleDew(buildLobule()), d, 'the same net lays the same dew');
});

// The liver's mesh as the organ layer builds it (the placed liver, at rest).
function liverGeometry(): BufferGeometry {
  const b = readFileSync('public/anatomy/organs.bin');
  setOrganData(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength) as ArrayBuffer);
  return ORGAN_MESHES.liver!();
}
const geo = liverGeometry(), P = geo.getAttribute('position').array as Float32Array, I = geo.index!.array;

test('the weeping edge is the liver mesh\'s own outline from the lobe\'s tip round the bottom to 38 px up past its leftmost point, the mock\'s traced edge to within 3%', () => {
  const loop = meshOutline(P, I), edge = weepingEdge(P, loop);
  assert.ok(loop.length > 500, `one outline loop (${loop.length})`);
  const X = (v: number) => P[v * 3]!, Y = (v: number) => P[v * 3 + 1]!;
  const xs = loop.map(X), ys = loop.map(Y);
  assert.equal(X(edge[0]!), Math.max(...xs), 'starts at the rightmost point');
  const lf = edge.findIndex((v) => X(v) === Math.min(...xs)), rise = (Y(edge[edge.length - 1]!) - Y(edge[lf]!)) / LIVER_DEW_PX;
  assert.ok(lf > 0 && rise >= 38 && rise < 40, `on up the left side 38 px past its leftmost point (${rise.toFixed(1)})`);
  assert.ok(edge.some((v) => Y(v) === Math.min(...ys)), 'runs through the lowest point');
  // (the mock's edge, traced from the fill slide's frame: 396 px from its leftmost point to the tip, the tip 225 px over the lowest point, 669 px long)
  const w = (Math.max(...xs) - Math.min(...xs)) / LIVER_DEW_PX, tip = (Y(edge[0]!) - Math.min(...ys)) / LIVER_DEW_PX;
  let arc = 0; for (let i = 1; i < edge.length; i++) arc += Math.hypot(X(edge[i]!) - X(edge[i - 1]!), Y(edge[i]!) - Y(edge[i - 1]!));
  for (const [got, want, what] of [[w, 396, 'width'], [tip, 225, 'tip height'], [arc / LIVER_DEW_PX, 669, 'length']] as const) {
    assert.ok(Math.abs(got / want - 1) < 0.03, `${what}: ${got.toFixed(0)} px against the mock's ${want}`);
  }
});

test('the liver\'s dew lies in the band inside its edge, none touching, none where the cava and portal vessels cross; five runners hang from the edge', () => {
  const edge = weepingEdge(P, meshOutline(P, I)), beads = liverDew(P, edge), weep = new LiverWeep();
  weep.bind(geo);
  const at = weep.anchors(), px = LIVER_DEW_PX;
  const runs = beads.filter((b) => b.run > 0), fine = beads.filter((b) => b.run === 0);
  assert.equal(runs.length, RUNNERS.length);
  assert.ok(fine.length >= 30 && fine.length <= 100, `fine beads ${fine.length}`);
  for (const [i, r] of runs.entries()) {
    assert.ok(Math.abs(r.r / px - 4.4 * DEW_K) < 1e-6, 'the runner\'s size');
    assert.ok(r.run / px >= 40 - 1e-6 && r.run / px <= 64 + 1e-6, `run ${r.run / px} px`);
    assert.equal(r.at, RUNNERS[i]!.at);
  }
  const E = edge.map((v) => [P[v * 3]!, P[v * 3 + 1]!] as const);
  const toEdge = (x: number, y: number) => Math.min(...E.map((e) => Math.hypot(x - e[0], y - e[1])));
  beads.forEach((b, i) => {
    if (b.run > 0) return;
    const [x, y] = at[i]!, d = toEdge(x, y) / px;
    assert.ok(d <= 22 + 4.4 + 0.5, `a bead ${d.toFixed(1)} px from the edge`);
  });
  for (let i = 0; i < fine.length; i++) for (let j = i + 1; j < fine.length; j++) {
    const a = at[beads.indexOf(fine[i]!)]!, b = at[beads.indexOf(fine[j]!)]!;
    assert.ok(Math.hypot(a[0] - b[0], a[1] - b[1]) > fine[i]!.r + fine[j]!.r, 'two beads touch');
  }
  assert.deepEqual([...CROSSING], ['ivc', 'pv', 'ha']);
  assert.equal(CROSSING_HALF_PX, 30);
});

test('the glow is the mock\'s: a 12 px line blurred 6 px at 0.32, the same on both sides of the edge, faded upward to nothing 157 px over the lowest point', () => {
  assert.ok(Math.abs(glowAt(0, -30) - 0.32 * 0.6827) < 0.003, `on the edge ${glowAt(0, -30)}`);
  assert.ok(Math.abs(glowAt(6, -30) - 0.32 * 0.4772) < 0.003, 'at the line\'s side');
  assert.ok(glowAt(24, -30) < 0.002, 'nothing 24 px out');
  let last = Infinity;
  for (let h = GLOW.full; h <= GLOW.none + 10; h += 5) { const a = glowAt(0, h); assert.ok(a <= last + 1e-12, 'fades upward'); last = a; }
  assert.equal(glowAt(0, GLOW.none), 0);
  assert.ok(Math.abs(glowAt(0, GLOW.mid) / glowAt(0, GLOW.full) - 0.6) < 1e-9, '0.6 at the mask\'s middle stop');
});

test('the colours are the tokens\', and the tokens are the approved mock\'s', () => {
  const hex = (c: readonly number[]) => '#' + c.map((v) => Math.round(v * 255).toString(16).padStart(2, '0')).join('').toUpperCase();
  for (const look of ['light', 'dark'] as const) {
    const c = dewColours(look);
    assert.deepEqual([hex(c.body), hex(c.lit), hex(c.ink), hex(c.trail), hex(c.glow), hex(c.wash)], ['#A9CC98', '#E6F2DA', '#5C7A54', '#C9DFBC', '#DDEFC8', '#96BA8C'], look);
    assert.deepEqual(c.body, lookColours(look).rgb01('--dew-body'));
  }
  assert.equal(DEW_PEAK, 0.8);
  assert.equal(DEW_K, 0.8);
});

test('the draw orders: the lobule\'s wash over the cells and under the marks, its dew over the unit\'s outline; the liver\'s glow between its fill and its line, its dew after the gut and before the pool', () => {
  assert.ok(ORDER.lobuleWash > ORDER.lobuleCellPlate && ORDER.lobuleWash < ORDER.lobuleMarks);
  assert.ok(ORDER.lobuleDew > ORDER.lobuleUnit && ORDER.lobuleDew < ORDER.lobuleMark);
  const liver = organOrder(ORGAN_ORDER.indexOf('liver'));
  assert.ok(ORDER.liverWeepGlow > liver + 0.5 && ORDER.liverWeepGlow < liver + 1, 'after the fill and the seat, before the line');
  const gut = Math.max(...Object.values(GUT_RENDER).map((r) => r.ink));
  assert.ok(ORDER.liverWeepTrail > gut && ORDER.liverWeep > ORDER.liverWeepTrail && ORDER.liverWeep < ORDER.pool);
});

test('the liver\'s weeping runs with the flow, holds still when paused, eases whole and still under Reduce Motion, and is not drawn without the slide or the overflow', () => {
  const weep = new LiverWeep(), I4 = new Matrix4();
  weep.bind(geo);
  dewMotion.still = false;
  weep.step(0, 1, 1, 1, 1, I4);
  assert.equal(weep.drawn.dew && weep.drawn.glow, true);
  for (let t = 16; t <= 1600; t += 16) weep.step(t, 1, 1, 1, 1, I4);
  const ran = weep.cycle.turn;
  assert.ok(Math.abs(ran - 1.6 / 14) < 0.01, `a turn every 14 s (${ran})`);
  for (let t = 1616; t <= 3200; t += 16) weep.step(t, 1, 1, 1, 0, I4);
  assert.equal(weep.cycle.turn, ran, 'paused: the dew holds');
  dewMotion.still = true;
  let t = 3216;
  weep.step(t, 1, 1, 1, 1, I4);
  assert.ok(weep.cycle.still > 0 && weep.cycle.still < 1, 'eases, never in one frame');
  for (; t < 3216 + D_SMALL + 32; t += 16) weep.step(t, 1, 1, 1, 1, I4);
  assert.equal(weep.cycle.still, 1);
  const held = weep.cycle.turn;
  for (let k = 0; k < 20; k++, t += 16) weep.step(t, 1, 1, 1, 1, I4);
  assert.equal(weep.cycle.turn, held, 'Reduce Motion: still');
  dewMotion.still = false;
  weep.step(t, 1, 0, 1, 1, I4);
  assert.deepEqual(weep.drawn, { dew: false, trail: false, glow: false }, 'off the slide: nothing drawn');
  weep.step(t + 16, 0, 1, 1, 1, I4);
  assert.deepEqual(weep.drawn, { dew: false, trail: false, glow: false }, 'no overflow: nothing drawn');
});
