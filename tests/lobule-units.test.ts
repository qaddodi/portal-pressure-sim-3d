// The ways the lobule is drawn (Mohammad, 8 Dec 2026, the lobule-definitions mocks, "i like ... do it"; docs/approved/lobule-units.md): Classic, Portal, Acinus.
// Pure numbers, no browser: each unit's outline is built on the lattice's own veins and tracts, the camera that centres it holds it whole with air on every screen, the names say
// the unit and its own vein and tract, the ink crosses from one unit to the next (never a snap), and the slide, its buttons and the Show row all read the one table.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { FOV } from '../src/scene/camera/shots.ts';
import { effectiveDistance } from '../src/scene/camera/room.ts';
import { LOBULE_SCALE, lobuleWorld } from '../src/scene/lobule/frames.ts';
import { LOBULE_R, LOBULE_CAMS, lobuleShot, unitCam, UNIT_AIR } from '../src/scene/lobule/shots.ts';
import { UNIT_IDS, UNIT_WORDS, hexAbout, inside, latticeAt, unitShape, acinusDepth, type UnitId } from '../src/scene/lobule/geometry.ts';
import { buildLobuleCaptions } from '../src/scene/lobule/captions.ts';
import { buildLobule } from '../src/scene/lobule/geometry.ts';
import { UnitInk, UNIT_FS, UNIT_VS } from '../src/scene/lobule/mark.ts';
import { layersWant, unitOf, SLIDE_OWNED_LAYERS } from '../src/ui/deck/procs-plan.ts';
import { controlsOf } from '../src/decks/controls.ts';
import { lobuleRoom } from '../src/ui/shell/room.ts';
import { VIEW_ROWS, ROW_LABEL } from '../src/ui/shell/show-rows.ts';
import { UNIT_ID } from '../src/ui/shell/show-rows.ts';
import { UI } from '../src/ui/strings.generated.ts';
import { FIGURE_DEFAULTS } from '../src/ui/shell/store.ts';
import { DECK as lobule } from '../src/decks/hp/data/lobule.ts';
import type { CopiedSlide } from '../src/decks/hp/types.ts';

const S3 = Math.sqrt(3);
const near = (a: readonly number[], b: readonly number[], eps = 1e-9) => a.every((v, i) => Math.abs(v - b[i]!) < eps);
const roomOf = (W: number, H: number) => lobuleRoom({ w: W, h: H, safe: { top: 47, right: 0, bottom: 34, left: 0 } }, { topSafe: 47 + 44, cmpH: 0, pzT: 0, pzB: 0, pzL: 0, pzR: 0, botOcc: 34 + 150, presenting: false });
const SCREENS = [[1440, 900], [1024, 768], [1180, 820], [402, 874], [440, 956]] as const;
/** The plate on a screen for a lobule shot: the room's middle is the shot's aim, pxR pixels to a lobule radius (the triad-frame test's own arithmetic, with the aim's y too). */
function projOf(cam: Parameters<typeof lobuleShot>[0], W: number, H: number) {
  const room = roomOf(W, H), shot = lobuleShot(cam), D = effectiveDistance(shot, room, H, W);
  const pxR = (H / (2 * Math.tan((FOV * Math.PI) / 360)) / D) * LOBULE_SCALE * LOBULE_R;
  const o = lobuleWorld([0, 0, 0]), ax = (shot.target[0] - o[0]) / (LOBULE_SCALE * LOBULE_R), ay = -(shot.target[1] - o[1]) / (LOBULE_SCALE * LOBULE_R);
  const proj = (x: number, y: number): [number, number] => [room.x + room.w / 2 + (x - ax) * pxR, room.y + room.h / 2 + (y - ay) * pxR];
  return { room, pxR, proj };
}

test('each unit is built on the lattice: the portal lobule is the three central veins round one tract, the acinus the two tracts and two veins of one shared edge', () => {
  const lattice = (p: readonly number[]) => { for (let q = -3; q <= 3; q++) for (let r = -3; r <= 3; r++) if (near(p, latticeAt(q, r))) return true; return false; };
  const corners = hexAbout([0, 0]);
  const portal = unitShape('portal'), acinus = unitShape('acinus'), classic = unitShape('classic');
  assert.equal(portal.poly.length, 3);
  for (const v of portal.poly) assert.ok(lattice(v), `a portal lobule corner is a central vein: ${v}`);
  assert.ok(near(portal.centre, [0.5, S3 / 2]) && corners.some((c) => near(c, portal.centre)), 'the tract is the portal lobule\'s middle');
  assert.equal(acinus.poly.length, 4);
  assert.deepEqual(acinus.veins.map((v) => lattice(v)), [true, true]);
  assert.ok(acinus.tracts.every((t) => corners.some((c) => near(c, t))), 'the acinus\'s tracts are two corners of the lobule');
  assert.ok(near(classic.centre, [0, 0]) && classic.poly.length === 6);
  // the acinus's zones: 1 along the tracts' axis, 3 at the veins
  const z = acinus.zones!;
  assert.ok(acinusDepth(z, acinus.centre) < 0.01 && acinusDepth(z, acinus.veins[0]!) > 0.99 && acinusDepth(z, acinus.veins[1]!) > 0.99);
  assert.ok(inside(acinus.poly, acinus.centre) && !inside(acinus.poly, [0.6, 0]));
});

test('the camera centres each unit and holds it whole, with air round it, on a Mac, an iPad and both iPhones', () => {
  for (const u of ['portal', 'acinus'] as UnitId[]) {
    assert.ok((LOBULE_CAMS as readonly string[]).includes(unitCam(u)));
    for (const [W, H] of SCREENS) {
      const { room, proj, pxR } = projOf(unitCam(u), W, H), air = UNIT_AIR * pxR * 0.9;
      const pts = unitShape(u).poly.map(([x, y]) => proj(x, y));
      for (const [x, y] of pts) assert.ok(x - air >= room.x - 0.5 && x + air <= room.x + room.w + 0.5 && y - air >= room.y - 0.5 && y + air <= room.y + room.h + 0.5,
        `${u} ${W}x${H}: corner ${x.toFixed(0)},${y.toFixed(0)} inside the room ${JSON.stringify(room)} with ${air.toFixed(0)} px of air`);
      const [cx, cy] = proj(...unitShape(u).centre);
      if (u === 'acinus') assert.ok(Math.abs(cx - (room.x + room.w / 2)) < 1 && Math.abs(cy - (room.y + room.h / 2)) < 1, `${u} ${W}x${H}: centred`);
      // a unit is never smaller on the screen than the whole lobule's own fit
      assert.ok(pxR >= projOf('lobule:fit', W, H).pxR * 0.55, `${u} ${W}x${H}: ${pxR.toFixed(0)} px a lobule radius`);
    }
  }
  assert.deepEqual(lobuleShot(unitCam('classic')), lobuleShot('lobule:fit'), 'the Classic button keeps the whole-lobule frame');
});

test('a drawn unit names itself, who drew it, and its own central vein and portal tract; the stations give way', () => {
  const net = buildLobule();
  for (const u of ['classic', 'portal', 'acinus'] as UnitId[]) {
    const { proj } = projOf(unitCam(u), 1440, 900);
    const measure = (t: string, px: number) => t.length * px * 0.55;
    const built = buildLobuleCaptions({ proj, vp: { w: 1440, h: 900 } as never, measure: measure as never, net, layers: { zones: false, lymph: true }, lobuleUnit: unitShape(u) });
    const ids = built.items.map((i) => i.id).sort();
    assert.deepEqual(ids, ['u:cv', 'u:name', 'u:pt'], u);
    const name = built.meta.get('u:name')!;
    assert.equal(name.forms[0]!.name, `${UNIT_WORDS[u].name} (${UNIT_WORDS[u].who})`);
    assert.equal(built.meta.get('u:cv')!.ring, false, 'the unit\'s ink rings its veins, the names add no second ring');
  }
  // with no unit drawn the stations stand as before
  const { proj } = projOf('lobule:fit', 1440, 900);
  const plain = buildLobuleCaptions({ proj, vp: { w: 1440, h: 900 } as never, measure: ((t: string, px: number) => t.length * px * 0.55) as never, net, layers: { zones: false, lymph: true } });
  assert.ok(plain.items.some((i) => i.id === 'cv') && !plain.items.some((i) => i.id.startsWith('u:')));
});

test('the ink crosses from one unit to the next and eases in and out, never a snap', () => {
  const ink = new UnitInk(LOBULE_R, { value: 1 }, { value: 2 });
  assert.equal(ink.state().visible, false);
  ink.show(unitShape('portal'));
  ink.step(16);
  const first = ink.state();
  assert.ok(first.inK > 0 && first.inK < 0.25 && first.visible, `a first frame shows a little of it (${first.inK})`);
  for (let i = 0; i < 80; i++) ink.step(16);
  assert.equal(ink.state().inK, 1);
  ink.show(unitShape('acinus'));
  ink.step(16);
  const x = ink.state();
  assert.equal(x.in, 'acinus'); assert.equal(x.out, 'portal');
  assert.ok(x.inK > 0 && x.inK < 0.25 && x.outK > 0.75 && x.outK < 1, `a crossover, ${x.inK} in, ${x.outK} out`);
  for (let i = 0; i < 80; i++) ink.step(16);
  assert.deepEqual([ink.state().inK, ink.state().out], [1, null]);
  ink.show(null);
  ink.step(16);
  assert.ok(ink.state().visible && ink.state().outK < 1);
  for (let i = 0; i < 80; i++) ink.step(16);
  assert.equal(ink.state().visible, false);
  // every uniform the shader reads is one the material passes
  for (const m of UNIT_FS.matchAll(/uniform\s+\w+\s+(\w+)/g)) assert.ok(m[1]! in ink.mat.uniforms, `${m[1]} is passed`);
  for (const m of UNIT_VS.matchAll(/uniform\s+\w+\s+(\w+)/g)) assert.ok(m[1]! in ink.mat.uniforms, `${m[1]} is passed`);
  ink.dispose();
});

test('Inside the lobule, the "drawn three ways" slide: Classic, Portal and Acinus buttons; the slide owns the outline and its unit', () => {
  const s = lobule.slides.find((x) => x.id === 'units') as CopiedSlide;
  const ids = lobule.slides.map((x) => x.id);
  assert.equal(ids.indexOf('units'), ids.indexOf('lobule') + 1, 'right after the lobule itself (his 21 talks, 23 Dec)');
  const c = controlsOf(s)!.compare!;
  assert.deepEqual(c.opts.map((o) => [o.label, o.unit, o.how]), [['Classic', 'classic', 'unit'], ['Portal', 'portal', 'unit'], ['Acinus', 'acinus', 'unit']]);
  assert.ok(c.opts[0]!.own);
  assert.equal(unitOf(s), 'classic');
  assert.equal(unitOf({}), 'classic');
  assert.ok(SLIDE_OWNED_LAYERS.includes('units'));
  const viewer = { lymph: true, zones: false, bile: true, trichrome: false, reticulin: false, hne: false };
  assert.equal(layersWant(viewer, s).units, true);
  assert.equal(layersWant(viewer, {}).units, false, 'every other slide draws no outline');
  for (const o of lobule.slides) if (o.id !== 'units' && o.id !== 'voronoi') assert.equal(unitOf(o as CopiedSlide), 'classic', `${o.id} draws the Classic lobule`);
});

test('Inside the lobule, the optional Voronoi slide: Textbook and Voronoi buttons, the Voronoi lobule its own, and the study\'s four rows', () => {
  const s = lobule.slides.find((x) => x.id === 'voronoi') as CopiedSlide;
  const ids = lobule.slides.map((x) => x.id);
  assert.equal(ids.indexOf('voronoi'), ids.indexOf('units') + 1, 'after the three ways');
  const c = controlsOf(s)!.compare!;
  assert.deepEqual(c.opts.map((o) => [o.label, o.unit, o.how]), [['Textbook', 'classic', 'unit'], ['Voronoi', 'voronoi', 'unit']]);
  assert.ok(c.opts[1]!.own);
  assert.equal(unitOf(s), 'voronoi');
  assert.equal(s.cam, 'lobule:unit-voronoi');
  const rows = ((s.tool as { kind: 'criteria'; rows: { text: string }[] }).rows).map((r) => r.text);
  assert.deepEqual(rows, ['Heptagons', 'Hexagons', 'Mean lobule area', 'Landmarks in the right zone']);
});

test('Show > Lobule drawn as: one pick in the Lobule\'s rows, its words one table with the figure\'s', () => {
  assert.deepEqual(VIEW_ROWS.lobule.slice(-2), ['unit', 'stain'], 'after the switches, before the stain');
  assert.equal(ROW_LABEL.unit, 'Lobule drawn as');
  assert.deepEqual(UI.menus.unit.map((r) => UNIT_ID[r.label]), ['classic', 'portal', 'acinus', 'voronoi']);
  for (const r of UI.menus.unit) assert.equal(r.section, ROW_LABEL.unit);
  assert.equal(FIGURE_DEFAULTS.unit, 'classic', 'free play opens on today\'s picture');
  assert.ok(UNIT_IDS.every((u) => UNIT_WORDS[u].name && UNIT_WORDS[u].who));
});
