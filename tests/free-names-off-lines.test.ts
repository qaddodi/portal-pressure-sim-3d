// Root-cause audit (5 Dec 2026): one rule for every name in free play, as on a slide. A name the reader did not ask for (not the picked vessel's) never stands on a vessel line:
// it takes a clear spot or gives way (his pick 5 Dec, "Organ names give way"; solver `offVessels`). The hepatic artery was exempt by its id, a rule copied in with the figure
// (239bff791, 20 Nov), and on a Mac at the Key level with the collaterals drawn its name sat on a line. No station is exempt by name now: this walks free play on a phone,
// a deck phone and a Mac, at the Key and All levels, zoomed out and in, with the base vessels and with every collateral and shunt drawn, and judges every station's name.
import { test } from 'node:test';
import assert from 'node:assert/strict';
const { SHOTS } = await import('../src/scene/camera/shots.ts');
const { CameraRig } = await import('../src/scene/camera/rig.ts');
const { planLayout, talkTop } = await import('../src/ui/layout/plan.ts');
const { LabelController, NO_STATE } = await import('../src/scene/labels/controller.ts');
const { rectToBox } = await import('../src/scene/labels/geometry.ts');
const { vesselLines } = await import('../src/scene/labels/vessel-lines.ts');
const { onLine } = await import('../src/scene/labels/solver.ts');
type LabelDeps = import('../src/scene/labels/controller.ts').LabelDeps;
type NetVessel = import('../src/scene/vessels/network.ts').NetVessel;
type Level = ReturnType<NonNullable<LabelDeps['level']>>;

const SCREENS = {
  phone: { w: 393, h: 852, safe: { top: 59, right: 0, bottom: 34, left: 0 } }, deckPhone: { w: 440, h: 736, safe: { top: 0, right: 0, bottom: 0, left: 0 } },
  mac: { w: 1280, h: 800, safe: { top: 0, right: 0, bottom: 0, left: 0 } },
} as const;
const measure: LabelDeps['measure'] = (t, size, _w, track = 0) => [...t].reduce((w, c) => w + size * (c === '.' || c === '1' ? 0.3 : c === ' ' ? 0.25 : 0.56), 0) + track * t.length;
const BASE = (v: NetVessel) => v.kind !== 'collateral' && v.kind !== 'shunt';
const ALL = () => true;

function freePlay(screen: keyof typeof SCREENS, level: Level, zoom: number, drawn: (v: NetVessel) => boolean, chips = true, organNames = false) {
  const vp = SCREENS[screen], plan = planLayout(vp, [], 'words');
  const rig = new CameraRig(SHOTS.free, plan.free); rig.resize(vp.w, vp.h); rig.update(0);
  let t = 1000;
  const deps: LabelDeps = {
    now: () => t, project: (p, o) => rig.project(p, o), cameraMoving: () => rig.isMoving,
    free: () => rectToBox(plan.free), view: () => ({ x0: vp.safe.left, y0: talkTop(vp), x1: vp.w - vp.safe.right, y1: vp.h - vp.safe.bottom }),
    vp: () => vp, reversed: () => false, words: () => null, blockers: () => [], measure,
    pressure: () => 5, reading: () => null, cathere: () => 0, drawn: (v) => drawn(v as NetVessel), level: () => level, zoom: () => zoom, chips: () => chips,
  };
  const ctl = new LabelController(deps);
  ctl.setState({ ...NO_STATE, organNames });
  for (let i = 0; i < 400; i++) { t += 16.67; rig.update(t); ctl.tick(); }
  return { ctl, lines: vesselLines((p, o) => rig.project(p, o), (v) => drawn(v as NetVessel)) };
}

test('free play: no station name stands on a vessel line, at every screen, level and zoom, with or without the collaterals (no station exempt by its id)', () => {
  const on: string[] = []; let judged = 0;
  for (const screen of Object.keys(SCREENS) as (keyof typeof SCREENS)[]) for (const level of ['key', 'all'] as Level[]) for (const zoom of [1, 2.5]) for (const [what, drawn] of [['base', BASE], ['every collateral', ALL]] as const) {
    const { ctl, lines } = freePlay(screen, level, zoom, drawn);
    for (const d of ctl.out) {
      if (d.ghost || d.kind !== 'station' || d.alpha <= 0.5 || d.id.startsWith('organ:')) continue;
      judged++;
      const b = { x0: d.x, y0: d.y, x1: d.x + d.w, y1: d.y + d.h };
      if (lines.some((l) => onLine(l, b, 0))) on.push(`${screen} ${level} x${zoom} ${what}: ${d.id}`);
    }
  }
  assert.ok(judged > 200, `${judged} names judged`);
  assert.deepEqual(on, []);
});

test('a label is marked bare (its name alone, the lead, in the full ink) exactly when it has no reading: organs and the hepatic artery always, every name with the numbers off', () => {
  const { ctl } = freePlay('mac', 'all', 1, BASE, true, true);
  const st = ctl.out.filter((d) => d.kind === 'station' && !d.ghost);
  assert.ok(st.some((d) => d.id === 'HA' && d.bare), 'the hepatic artery is its name alone');
  assert.ok(st.some((d) => d.id.startsWith('organ:') && d.bare), 'an organ is its name alone');
  const numbered = st.filter((d) => !d.id.startsWith('organ:') && d.id !== 'HA' && !d.geo);
  assert.ok(numbered.length > 5 && numbered.every((d) => !d.bare && d.value !== ''), 'a station with a reading is not bare');
  const off = freePlay('mac', 'all', 1, BASE, false).ctl.out.filter((d) => d.kind === 'station' && !d.ghost);
  assert.ok(off.length > 5 && off.every((d) => d.bare), 'with the numbers off every name is bare');
});
