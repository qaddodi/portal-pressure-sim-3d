// The lymph weeping as cartoon dew (Mohammad 8 Dec 2026, mock v5: "I like v5", then "build it on the real thing and make it integrate well"; docs/approved/lymph-dew.md).
// Pins: the dew follows the patient alone, wherever the liver's lymph overflows (free play and every slide: his "No dew" on free play, 9 Dec 2026), and nothing asks for it;
// the amount follows the liver's own lymph overflow; the lobule's beads sit on its lymphatics as the mock laid them, none touching, none on a tract's other vessels; the liver's sit
// inside its own lower edge (the organ's rim ring, the mock's traced edge to within 3%), the same on the page's baked organs as on the live ones (his "it's dropping from mid liver not
// edge it should be edge", 9 Dec 2026: on the baked organs a loop by the triangles' facing broke and the dew sat mid liver), off the cava and portal crossing, with five runners; the
// glow is the mock's 12 px line blurred 6 px at 0.32, faded upward; the colours are the tokens', the mock's own; the draw orders hold; Pause and Reduce Motion hold the cycle.
// 9 Dec 2026, his card pick on the mocks (/mnt/project-files/lymph-dew-mocks-9dec/): "Halo off + A on lobule and liver", after "I hate 123 ... 4 is good. Maybe more drops in
// lobule and color variances": the lobule has twice the drops, laid as mock A laid them; every bead of the lobule and the liver wears one of five close greens, mock A's; the
// Ascites fill slide no longer glows the liver white over the dew's green edge glow. Then "can we make the lymph kinda seep outwards from the lymph ductule in lobule view? ...
// Like instead of the droplets disappearing in place": each lobule drop leaves its lymphatic, seeps out through its place and fades as it seeps on. Then, of the runners' wet
// trails: "start faded maybe and finish faded", "even the sides of the line should be faded? or blurred?", "shouldn't be so well demarcated": a soft streak, no hard edge.
// And "i like the radiating drops from the portal triad the big ones to leave trails like in the anatomy view liver drops": the lobule's big tract drops leave the same trail.
// Then "I feel those droplets have to be trnslucent somehow?" and his card pick "2 Medium (body 50%)": the bead's body is half see-through, its lit disc, highlight and ink whole.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { type BufferAttribute, type BufferGeometry, Color, DoubleSide, Matrix4, Mesh, MeshBasicMaterial, PerspectiveCamera, Raycaster, ShaderMaterial, Vector2, Vector3 } from 'three';
import { ORGAN_MESHES, setBakedOrgans, setOrganData } from '../src/scene/organs/meshes.ts';
import { AG_IDS, loadAgDeck } from '../src/decks/ag/index.ts';
import { HP_IDS, loadHpDeck } from '../src/decks/hp/index.ts';
import type { CopiedDeck } from '../src/decks/hp/types.ts';
import { EMPTY_INTENT } from '../src/scene/intent.ts';
import { DiseaseLayer } from '../src/scene/disease/index.ts';
import { LobuleView } from '../src/scene/lobule/view.ts';
import { lobuleModel } from '../src/scene/lobule/model.ts';
import { createShared } from '../src/scene/materials/cel.ts';
import { prepareOrgans } from '../src/scene/organs/prepare.ts';
import { caudateGeometry } from '../src/scene/organs/caudate.ts';
import { decodeOrgans, encodeOrgans } from '../src/scene/organs/baked.ts';
import { presetState } from './b4-presets.ts';
import { ORDER, ORGAN_ORDER, GUT_RENDER, organOrder } from '../src/scene/compositor.ts';
import { DEW_DROP_GLSL, DROP, DROP_BLUR, DROP_BLUR_OUT, DROP_HUE_AT, DROP_QUAD, dropHue, dropQuad, DEW_K, DEW_PEAK,
  DEW_TRAIL_GLSL, TRAIL, dewDrop, WEEP_FULL, dewColours, dripLife, DRIP_R, dewMotion, liverOverflow, seepLife, trailAt, trailOut,
  weepAmount } from '../src/scene/disease/dew.ts';
import { GL_PROGRAMS as LOBULE_PROGRAMS, LOBULE_DEW_PX, LOBULE_DROP_MIN_PT, LOBULE_SEEP_FAN, LOBULE_TRAIL_R0, LobuleDew, lobuleBeadNow, lobuleDew, lobuleDropOnScreen, lobuleTrailNow }
  from '../src/scene/lobule/dew.ts';
import { buildLobule } from '../src/scene/lobule/geometry.ts';
import { DISC_R, inletRadius } from '../src/scene/lobule/widths.ts';
import { lobClipUniforms } from '../src/scene/lobule/plate.ts';
import { block, shaderText } from './shader-text.ts';
import { CROSSING, CROSSING_HALF_PX, GL_PROGRAMS, GLOW, GLOW_REACH_PX, LIVER_DEW_PX, LiverWeep, RUNNERS, beadNow, facing, glowAt, glowFacing, liverDew, meshOutline, trailNow, weepingEdge } from '../src/scene/disease/weep.ts';
import { lookColours } from '../src/scene/lobule/lz-colours.ts';
import { LOOK_IDS } from '../src/looks/looks.ts';
import { D_SMALL } from '../src/ui/motion.ts';
import { LiverShape, ownLiverGeometry } from '../src/scene/organs/liver-shape.ts';
import { computeVertexNormals } from '../src/scene/organs/vertex-normals.ts';
import { planeMap } from '../src/scene/organs/placed-map.ts';

const decks: CopiedDeck[] = [];
for (const id of AG_IDS) decks.push((await loadAgDeck(id)) as CopiedDeck);
for (const id of HP_IDS) decks.push(await loadHpDeck(id));

test('nothing asks for the dew: no slide of any talk, no figure intent and no scene call turns it on or off; the patient\'s overflow alone does', () => {
  for (const d of decks) for (const s of d.slides) assert.ok(!('weep' in s), `${d.id}/${s.id} asks for the dew`);
  assert.ok(!('weep' in EMPTY_INTENT), 'the figure\'s intent has no weep');
  assert.ok(!('setWeep' in DiseaseLayer.prototype) && !('setWeep' in LobuleView.prototype), 'no scene call gates it');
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

// (his "Maybe all droplets on the liver surface edge should seep down even smaller ones then disappear that way", 8 Dec 2026)
test('a fine liver drop nucleates small, grows, holds whole at its place, then seeps down with its trail and fades to nothing as it goes; still under Reduce Motion', () => {
  assert.deepEqual(dripLife(0), [0, 0, 0, 0]);
  assert.ok(Math.abs(dripLife(0.04)[0] - 0.3) < 1e-9, 'nucleates at 0.3 of its size (the mock\'s scale(.3))');
  let whole = 0, gone = 0, lastDown = 0;
  for (let u = 0; u < 1; u += 0.001) {
    const [sx, sy, down, a] = dripLife(u);
    if (sx === 1 && sy === 1 && a === 1 && down === 0) whole++;
    if (a === 0) gone++;
    assert.ok(a >= 0 && a <= 1 && down >= 0 && down <= 1 && sx <= 1 && sy <= 1.12 + 1e-9);
    if (u >= 0.6 && u < 0.93) { assert.ok(down >= lastDown - 1e-12, 'it never seeps back up'); lastDown = down; }
  }
  assert.ok(whole > 330 && whole < 380, `whole and still at its place ${whole / 10}% of the turn`);
  assert.ok(gone > 40 && gone < 100, `gone ${gone / 10}% of the turn`);
  assert.ok(dripLife(0.929)[3] < 0.002 && dripLife(0.929)[2] > 0.95, 'faded to nothing at the end of its seep');
  // every fine drop: straight down from its place, DRIP_R of its radii, its trail from its place to it, fading with it
  const weep = new LiverWeep();
  weep.bind(geo);
  const at = weep.anchors(), sf = weep.surface(), fine = weep.beads.map((b, i) => [b, at[i]!, sf[i]!.d] as const).filter(([b]) => b.run === 0);
  assert.ok(fine.length >= 30, `${fine.length} fine drops`);
  for (const [b, anchor, d] of fine) {
    const mid = beadNow(b, anchor, d, 0.5 - b.phase, 1, 0);
    assert.deepEqual(mid.c, anchor, 'whole at its place mid turn');
    for (let u = 0.6; u < 0.93; u += 0.01) {
      const now = beadNow(b, anchor, d, u - b.phase, 1, 0), t = trailNow(b, u - b.phase, 1, 0), k = dripLife(u);
      const went = [0, 1, 2].map((j) => now.c[j]! - anchor[j]!), along = went[0]! * d[0] + went[1]! * d[1] + went[2]! * d[2];
      assert.ok(Math.abs(along - k[2] * DRIP_R * b.r) < 1e-9 && Math.abs(Math.hypot(...went) - Math.abs(along)) < 1e-9, 'down its way');
      assert.ok(Math.abs(t.len - k[2]) < 1e-12 && Math.abs(t.L - DRIP_R * b.r) < 1e-12, 'its trail runs from its place to it');
      assert.ok(Math.abs(t.a - TRAIL.a * now.a) < 1e-9, 'and fades with it');
    }
    for (const u of [0, 0.3, 0.7, 0.9]) {
      const still = beadNow(b, anchor, d, u, 1, 1);
      assert.deepEqual([still.c, still.a, trailNow(b, u, 1, 1).a], [anchor, 1, 0], 'Reduce Motion: whole and still at its place, no trail');
    }
  }
});

test('the lobule\'s dew leaves mostly from the interportal lymphatics (beside the interportal veins) and a few from each tract, at the mock\'s sizes, none touching, none on the tract\'s other vessels or on an inlet venule', () => {
  const net = buildLobule(), d = lobuleDew(net), px = LOBULE_DEW_PX;
  const tract = d.filter((b) => b.at === 'tract'), edge = d.filter((b) => b.at === 'edge');
  // (before 9 Dec 2026 afternoon: 165 drops, 69 round the tracts, 96 on the edges, beside the lobule's rim; his "make the droplets seep out from the interportal lymphatics rather than the portal triads")
  assert.ok(d.length >= 160 && d.length <= 175, `${d.length} drops, about as many as before`);
  assert.ok(tract.length <= 2 * 2 * 6 && edge.length >= 0.8 * d.length, `${tract.length} round the tracts, ${edge.length} on the interportal lymphatics: mostly the lymphatics`);
  for (const t of net.triads) {
    const own = tract.filter((b) => Math.hypot(b.x - t.lv[0], b.y - t.lv[1]) < 20 * px);
    assert.ok(own.length >= 1 && own.length <= 4, `tract ${t.i}: ${own.length} beads in its crown`);
    for (const b of own) {
      const r = Math.hypot(b.x - t.lv[0], b.y - t.lv[1]) / px;
      assert.ok(r >= 7.5 - 1e-6 && r <= 18.5 + 1e-6, `tract ${t.i}: a bead ${r.toFixed(1)} px from its lymphatic`);
    }
    for (const b of d) {
      assert.ok(Math.hypot(b.x - t.x, b.y - t.y) > DISC_R.pv + b.r, `tract ${t.i}: a bead on the venule`);
      assert.ok(Math.hypot(b.x - t.ha[0], b.y - t.ha[1]) > DISC_R.ha * 1.6 + b.r, `tract ${t.i}: a bead on the arteriole`);
      assert.ok(Math.hypot(b.x - t.bd[0], b.y - t.bd[1]) > DISC_R.bd * 1.6 + b.r, `tract ${t.i}: a bead on the ductule`);
    }
  }
  // (every drop of the lobule, whichever lymphatic it leaves, seeps OUTWARD: his "the droplets are moving INTO the lobule (wrong direction) they have to seep to the OUTSIDE", 9 Dec 2026)
  for (const b of d) {
    const from: [number, number] = [b.x - b.sx, b.y - b.sy], l = Math.hypot(from[0], from[1]), s0 = Math.hypot(b.sx, b.sy);
    assert.ok((b.sx * from[0] + b.sy * from[1]) / (l * s0) >= Math.cos(LOBULE_SEEP_FAN + 0.05), `${b.at} drop at ${b.x.toFixed(2)},${b.y.toFixed(2)} seeps toward the centre`);
    for (let u = 0.04; u < 0.85; u += 0.01) {
      const c = lobuleBeadNow(b, u - b.phase, 1, 0).c;
      assert.ok(Math.hypot(c[0], c[1]) >= l - 1e-9, `${b.at} drop comes back into the lobule`);
    }
  }
  // (every interportal lymphatic puts out its share, spread along it)
  const ltRuns = net.courses.filter((c) => c.kind === 'lt').map((c) => c.pts);
  const segD = (x: number, y: number, a: number[], b: number[]) => {
    const bx = b[0]! - a[0]!, by = b[1]! - a[1]!, t = Math.min(1, Math.max(0, ((x - a[0]!) * bx + (y - a[1]!) * by) / (bx * bx + by * by || 1e-12)));
    return Math.hypot(x - a[0]! - bx * t, y - a[1]! - by * t);
  };
  const edgeOf = (b: { x: number; y: number }) => net.corners.reduce((best, _c, i) => {
    const m = segD(b.x, b.y, net.corners[i]!, net.corners[(i + 1) % 6]!);
    return m < best.m ? { m, i } : best;
  }, { m: Infinity, i: -1 }).i;
  for (let e = 0; e < 6; e++) assert.ok(edge.filter((b) => edgeOf(b) === e).length >= 20, `edge ${e}: ${edge.filter((b) => edgeOf(b) === e).length} drops`);
  // (each stands clear of the inlet venules' walls, 4 to 20 px out from the lymphatic's line, which it leaves)
  const inlets = net.courses.filter((c) => c.kind === 'in');
  for (const b of edge) {
    for (const c of inlets) for (let i = 0; i + 1 < c.pts.length; i++) {
      const w = inletRadius(i, c.pts.length, Math.hypot(c.pts[i]![0] - c.pts[0]![0], c.pts[i]![1] - c.pts[0]![1]));
      assert.ok(segD(b.x, b.y, c.pts[i]!, c.pts[i + 1]!) > w + b.r, 'an interportal drop on an inlet venule');
    }
    const line = Math.min(...ltRuns.flatMap((r) => r.slice(1).map((q, i) => segD(b.x - b.sx, b.y - b.sy, r[i]!, q))));
    assert.ok(line < 1.5 * px, `an interportal drop leaves ${(line / px).toFixed(1)} px from its lymphatic's line`);
    const d0 = Math.hypot(b.sx, b.sy) / px;
    assert.ok(d0 >= 4 && d0 <= 20, `it seeps ${d0.toFixed(1)} px to its place`);
    assert.ok(Math.hypot(b.x, b.y) > Math.hypot(b.x - b.sx, b.y - b.sy), 'it seeps outward');
  }
  for (let i = 0; i < d.length; i++) {
    assert.ok(d[i]!.r >= 1.2 * DEW_K * px - 1e-9 && d[i]!.r <= 4.4 * DEW_K * px + 1e-9, 'the mock\'s sizes at 0.8');
    for (let j = i + 1; j < d.length; j++) assert.ok(Math.hypot(d[i]!.x - d[j]!.x, d[i]!.y - d[j]!.y) > d[i]!.r + d[j]!.r, 'two beads touch');
  }
  assert.deepEqual(lobuleDew(buildLobule()), d, 'the same net lays the same dew');
  // every bead shows by the overrun's full overflow, and the second pass's turns are their own
  for (const b of d) assert.ok(b.th >= 0.05 && b.th <= 0.8, `a bead waits for ${b.th}`);
  assert.ok(new Set(d.map((b) => b.phase)).size === d.length, 'two beads share a turn');
});

// (his "seep outwards from the lymph ductule ... instead of the droplets disappearing in place")
test('the lobule\'s drops seep out of their lymphatic: whole at their place mid turn, faded as they seep on, never over the other vessels, still under Reduce Motion', () => {
  const net = buildLobule(), d = lobuleDew(net), px = LOBULE_DEW_PX;
  const lts = net.courses.filter((c) => c.kind === 'lt').map((c) => c.pts);
  const toLine = (x: number, y: number) => Math.min(...lts.map((pts) => {
    let m = Infinity;
    for (let i = 1; i < pts.length; i++) {
      const a = pts[i - 1]!, b = pts[i]!, ax = b[0] - a[0], ay = b[1] - a[1], t = Math.min(1, Math.max(0, ((x - a[0]) * ax + (y - a[1]) * ay) / (ax * ax + ay * ay || 1e-12)));
      m = Math.min(m, Math.hypot(x - a[0] - ax * t, y - a[1] - ay * t));
    }
    return m;
  }));
  // (where on its turn it passes its place: seepLife's path is halfway at u = 0.04 + 0.81 / 2)
  const mid = 0.04 + 0.81 / 2;
  for (const b of d) {
    const sx = b.x - b.sx, sy = b.y - b.sy;
    if (b.at === 'tract') {
      const t = net.triads.reduce((p, q) => (Math.hypot(q.lv[0] - b.x, q.lv[1] - b.y) < Math.hypot(p.lv[0] - b.x, p.lv[1] - b.y) ? q : p));
      assert.ok(Math.abs(Math.hypot(sx - t.lv[0], sy - t.lv[1]) - DISC_R.lv) < 1e-9, 'a crown drop leaves its lymphatic\'s edge');
    } else assert.ok(toLine(sx, sy) < 3 * px, `an edge drop leaves ${(toLine(sx, sy) / px).toFixed(1)} px from its lymphatic`);
    assert.ok(b.on >= 0 && b.on <= 1);
    const at = lobuleBeadNow(b, mid - b.phase, 1, 0);
    assert.ok(Math.hypot(at.c[0] - b.x, at.c[1] - b.y) < 1e-9 && Math.abs(at.size - 1) < 1e-9 && at.a === 1, 'whole at its place at mid turn');
    // (out all the way: farther from where it left with every step, faded to nothing by the end)
    let last = -1;
    for (let u = 0.04; u < 0.85; u += 0.01) {
      const c = lobuleBeadNow(b, u - b.phase, 1, 0).c, r = Math.hypot(c[0] - sx, c[1] - sy);
      assert.ok(r >= last - 1e-12, 'it never seeps back'); last = r;
      for (const t of net.triads) {
        assert.ok(Math.hypot(c[0] - t.x, c[1] - t.y) > DISC_R.pv + b.r, 'it seeps over a venule');
        assert.ok(Math.hypot(c[0] - t.ha[0], c[1] - t.ha[1]) > DISC_R.ha * 1.6 + b.r, 'it seeps over an arteriole');
        assert.ok(Math.hypot(c[0] - t.bd[0], c[1] - t.bd[1]) > DISC_R.bd * 1.6 + b.r, 'it seeps over a ductule');
      }
    }
    assert.equal(lobuleBeadNow(b, 0.849 - b.phase, 1, 0).a < 0.01, true, 'faded to nothing at the end of its seep');
    for (const u of [0, 0.2, 0.7, 0.9]) {
      const still = lobuleBeadNow(b, u, 1, 1);
      assert.deepEqual([still.c, still.size, still.a], [[b.x, b.y], 1, 1], 'Reduce Motion: whole and still at its place');
    }
  }
  assert.ok(d.filter((b) => b.on === 1).length >= d.length - 8, 'most seep on as far again');
  // the turn: born small at the lymphatic, whole a third of the way, fading from 0.6, gone from 0.85
  assert.deepEqual(seepLife(0), [0, 0, 0]);
  assert.equal(seepLife(0.4)[0], 1); assert.equal(seepLife(0.59)[1], 1);
  assert.ok(seepLife(0.7)[1] > 0 && seepLife(0.7)[1] < 1);
  assert.deepEqual(seepLife(0.9), [0, 0, 1]);
});

test('every drop of the lobule and the liver is the one clear drop with a hint of its look\'s ascites straw (his pick "1 Medium (1.8x, 36% straw)", 8 Dec 2026): no drop has a tone of its own', () => {
  const hex = (c: readonly number[]) => '#' + c.map((v) => Math.round(v * 255).toString(16).padStart(2, '0')).join('').toUpperCase();
  for (const look of LOOK_IDS) {
    const c = dewColours(look), s = lookColours(look).rgb01('--ascites');
    assert.deepEqual(c.straw, s, `${look}: the straw is the look's ascites`);
    for (let k = 0; k < 3; k++) {
      assert.ok(Math.abs(c.gather[k]! - (s[k]! + (1 - s[k]!) * 0.5)) < 1e-12, `${look}: the gathered light half way to white`);
      assert.ok(Math.abs(c.ink[k]! - s[k]! * 0.56) < 1e-12, `${look}: the ink at 0.56 of the straw`);
    }
  }
  assert.equal(hex(dewColours('dark').straw), '#F0C67A', 'the mock\'s straw in his look');
  assert.deepEqual(DROP, { tint: 0.36, shade: 0.32, gather: 0.45, gatherWhite: 0.5, ink: 0.56 }, 'the picked mock\'s numbers');
  // (the programs read one straw for every drop: no tone attribute, no tone uniforms)
  for (const prog of [GL_PROGRAMS.find((p) => p.name === 'liver dew')!, LOBULE_PROGRAMS.find((p) => p.name === 'lobule dew')!]) {
    const vs = shaderText(prog.vs), fs = shaderText(prog.fs);
    assert.ok(!vs.includes('aK') && !vs.includes('uBodies') && !fs.includes('vBody'), `${prog.name}: a tone per drop`);
    assert.ok(fs.includes('dewDrop(vQ, vW, px, uStraw, uGather, uDropInk, vSoft, vHue)'), `${prog.name} draws the one drop`);
  }
});

test('the Ascites fill slide no longer glows the liver: its white halo hid the dew\'s green edge glow (his "4 is good", 9 Dec 2026); its lobule glow stays', () => {
  const asc = decks.find((d) => d.id === 'ascites')!, fill = asc.slides.find((s) => s.id === 'fill')! as unknown as { glow?: string[]; scales?: { lobule?: { glow?: string[] } } };
  assert.ok(!(fill.glow ?? []).includes('liver'), 'the fill slide glows the liver');
  assert.deepEqual(fill.scales?.lobule?.glow, ['lobule:sinusoid']);
});

// The liver as the organ layer draws it: the organs finished by prepare.ts (live), and the same organs through the baked file every page loads (organs/baked.ts: positions on
// the file's grid). The page's is the one the dew is checked on.
const organsBin = readFileSync('public/anatomy/organs.bin');
setOrganData(organsBin.buffer.slice(organsBin.byteOffset, organsBin.byteOffset + organsBin.byteLength) as ArrayBuffer);
const liveOrgans = prepareOrgans({ ...ORGAN_MESHES, caudate: caudateGeometry });
const bakedBytes = encodeOrgans(liveOrgans, 'lymph-dew');
const baked = decodeOrgans(bakedBytes.buffer.slice(bakedBytes.byteOffset, bakedBytes.byteOffset + bakedBytes.byteLength) as ArrayBuffer)!;
const liverOf = (made: readonly (readonly [string, BufferGeometry])[]) => made.find(([id]) => id === 'liver')![1];
const liveGeo = liverOf(liveOrgans), geo = liverOf(baked.organs);
const arrays = (g: BufferGeometry) => [g.getAttribute('position').array as Float32Array, g.index!.array, g.getAttribute('ringD').array] as const;
const [P, I, RD] = arrays(geo);

test('the weeping edge is the liver mesh\'s own outline from the lobe\'s tip round the bottom to 38 px up past its leftmost point, the mock\'s traced edge to within 3%', () => {
  const loop = meshOutline(I, RD), edge = weepingEdge(P, loop);
  assert.equal(loop.length, [...RD].filter((d) => d === 0).length, 'the whole rim ring, one loop');
  const X = (v: number) => P[v * 3]!, Y = (v: number) => P[v * 3 + 1]!;
  const xs = loop.map(X), ys = loop.map(Y);
  assert.equal(X(edge[0]!), Math.max(...xs), 'starts at the rightmost point');
  // (the leftmost point as the edge takes it: the first on the loop at the least x; on the baked grid two can share it)
  const lfV = loop.find((v) => X(v) === Math.min(...xs))!, lf = edge.indexOf(lfV), rise = (Y(edge[edge.length - 1]!) - Y(lfV)) / LIVER_DEW_PX;
  // (to the vertex nearest 38 px: within half the rise of the edge's last step past it)
  const last = Math.abs(Y(edge[edge.length - 1]!) - Y(edge[edge.length - 2]!)) / LIVER_DEW_PX;
  assert.ok(lf > 0 && Math.abs(rise - 38) <= Math.max(1, last / 2 + 1e-6), `on up the left side 38 px past its leftmost point (${rise.toFixed(1)}, a step ${last.toFixed(1)})`);
  assert.ok(edge.some((v) => Y(v) === Math.min(...ys)), 'runs through the lowest point');
  // (the mock's edge, traced from the fill slide's frame: 396 px from its leftmost point to the tip, the tip 225 px over the lowest point, 669 px long)
  const w = (Math.max(...xs) - Math.min(...xs)) / LIVER_DEW_PX, tip = (Y(edge[0]!) - Math.min(...ys)) / LIVER_DEW_PX;
  let arc = 0; for (let i = 1; i < edge.length; i++) arc += Math.hypot(X(edge[i]!) - X(edge[i - 1]!), Y(edge[i]!) - Y(edge[i - 1]!));
  for (const [got, want, what] of [[w, 396, 'width'], [tip, 225, 'tip height'], [arc / LIVER_DEW_PX, 669, 'length']] as const) {
    assert.ok(Math.abs(got / want - 1) < 0.03, `${what}: ${got.toFixed(0)} px against the mock's ${want}`);
  }
});

test('the page\'s organs (the baked file) give the live organs\' edge and dew: the dew sits on the liver\'s lower edge on every device, never mid liver', () => {
  const [lP, lI, lRD] = arrays(liveGeo);
  const live = weepingEdge(lP, meshOutline(lI, lRD)), page = weepingEdge(P, meshOutline(I, RD));
  assert.ok(live.length > 1000 && page.length > 1000, `the edge's length in vertices: live ${live.length}, page ${page.length}`);
  const shared = page.filter((v) => live.includes(v)).length;
  assert.ok(shared / live.length > 0.99, `the same vertices (${shared} of ${live.length})`);
  // every bead the page lays is within the band of the live (exact) edge
  const E = live.map((v) => [lP[v * 3]!, lP[v * 3 + 1]!] as const), px = LIVER_DEW_PX;
  const w = new LiverWeep(); w.bind(geo);
  const at = w.anchors();
  w.beads.forEach((b, i) => {
    const [x, y] = at[i]!, d = Math.min(...E.map((e) => Math.hypot(x - e[0], y - e[1]))) / px;
    assert.ok(d <= 22 + 4.4 + 2.5, `a bead ${d.toFixed(1)} px from the liver's edge`);
  });
  // (what broke, 9 Dec 2026: a loop by the triangles' facing on the baked positions was 727 of the ring's 2016 vertices, and the edge picked from it 122; the beads lay mid liver.
  //  The baked grid moves the edge's length by a pixel, so the draws land a little apart: as many beads, spread the same along the edge)
  const ref = liverDew(lP, live), tenths = (b: readonly { at: number }[]) => [0, 1, 2, 3, 4].map((k) => b.filter((x) => x.at >= k / 5 && x.at < (k + 1) / 5).length);
  assert.ok(Math.abs(w.beads.length - ref.length) <= 4, `as many beads (${w.beads.length} against ${ref.length})`);
  tenths(w.beads).forEach((n, k) => assert.ok(Math.abs(n - tenths(ref)[k]!) <= 4, `as many in each fifth of the edge (${tenths(w.beads)} against ${tenths(ref)})`));
});

test('the liver\'s dew lies in the band inside its edge, none touching, none where the cava and portal vessels cross; five runners hang from the edge', () => {
  const edge = weepingEdge(P, meshOutline(I, RD)), beads = liverDew(P, edge), weep = new LiverWeep();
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

// His words, 10 Dec 2026: "can you make it so the seaping of the drops is on the surface of the liver? i mean right now when i rotate the view they seem inside on a flat
// plane?". They were: every drop at its rim vertex's depth (the liver's middle), its quad flat in the outline's plane, and the glow one flat sheet; face on it looked right.
test('the weeping lies on the liver\'s surface, not on a plane through it: each drop sits on the front surface at its place, seeps down the surface, and only what faces the camera shows, from every side', () => {
  const w = new LiverWeep(); w.bind(geo);
  const at = w.anchors(), sf = w.surface(), mesh = new Mesh(geo, new MeshBasicMaterial({ side: DoubleSide })), rc = new Raycaster();
  assert.equal(w.beads.length, liverDew(P, weepingEdge(P, meshOutline(I, RD))).length, 'every drop the mock laid finds the surface');
  w.beads.forEach((b, i) => {
    const c = at[i]!, { p, n, d } = sf[i]!;
    // (its place is the front of the liver there: nothing of the liver in front of it, along the view the talks use)
    rc.set(new Vector3(p[0], p[1], 10), new Vector3(0, 0, -1));
    const front = rc.intersectObject(mesh)[0]!;
    assert.ok(Math.abs(front.point.z - p[2]) < 1e-4, `drop ${i} sits ${(front.point.z - p[2]).toFixed(4)} behind the front surface`);
    assert.ok(Math.abs(Math.hypot(c[0] - p[0], c[1] - p[1], c[2] - p[2]) - b.r) < 1e-6 && (c[0] - p[0]) * n[0] + (c[1] - p[1]) * n[1] + (c[2] - p[2]) * n[2] > b.r * 0.999, 'on it, one radius out');
    if (b.run > 0) assert.ok(n[1] < -0.2, `runner ${i} hangs where the surface faces down (n.y ${n[1].toFixed(2)})`);
    // (every drop goes straight down: down the surface slid them sideways with the slope round the edge, and their trails fanned off it, 10 Dec)
    assert.deepEqual(d, [0, -1, 0], `drop ${i} goes straight down`);
  });
  // (from the front, turned, from below and from behind: no drop the liver's own body hides is drawn, and every drop facing the eye is)
  for (const [yaw, pitch] of [[0, 0], [40, 0], [-60, 0], [75, 0], [0, -45], [180, 0]] as const) {
    const y = yaw * Math.PI / 180, q = pitch * Math.PI / 180, eye: [number, number, number] = [Math.sin(y) * Math.cos(q), Math.sin(q), Math.cos(y) * Math.cos(q)];
    let shown = 0;
    w.beads.forEach((b, i) => {
      const c = at[i]!, a = facing(sf[i]!.n, eye);
      rc.set(new Vector3(c[0] + eye[0] * 1e-3, c[1] + eye[1] * 1e-3, c[2] + eye[2] * 1e-3), new Vector3(...eye));
      const hidden = rc.intersectObject(mesh).length > 0;
      if (hidden) assert.ok(a < 0.06, `yaw ${yaw} pitch ${pitch}: drop ${i}, behind the liver, drawn at ${a.toFixed(2)}`);
      if (a > 0.5) shown++;
    });
    if (yaw === 0) assert.equal(shown, w.beads.length, `face on (pitch ${pitch}) every drop shows`);
  }
  // (from the front and turned, near and far, every drop's seep and trail run down the screen, not in a fan off the edge: his "radiating lines", 10 Dec)
  geo.computeBoundingBox();
  const mid = geo.boundingBox!.getCenter(new Vector3());
  for (const [yaw, pitch, far] of [[0, 0, 6], [0, 0, 1.1], [30, 0, 6], [-30, 0, 1.1], [0, 15, 6], [0, -15, 1.1], [70, 10, 6]] as const) {
    const cam = new PerspectiveCamera(30, 390 / 844, 0.05, 50), y = yaw * Math.PI / 180, q = pitch * Math.PI / 180;
    cam.position.set(mid.x + far * Math.sin(y) * Math.cos(q), mid.y + far * Math.sin(q), mid.z + far * Math.cos(y) * Math.cos(q)); cam.lookAt(mid); cam.updateMatrixWorld();
    w.beads.forEach((b, i) => {
      const c = at[i]!, d = sf[i]!.d, L = b.run > 0 ? b.run : DRIP_R * b.r;
      const a0 = new Vector3(...c).project(cam), a1 = new Vector3(c[0] + d[0] * L, c[1] + d[1] * L, c[2] + d[2] * L).project(cam);
      const dx = (a1.x - a0.x) * 390, dy = (a1.y - a0.y) * 844;
      assert.ok(dy < 0 && Math.abs(dx) < 0.35 * -dy, `yaw ${yaw} pitch ${pitch}: drop ${i} runs ${dx.toFixed(1)}, ${dy.toFixed(1)} on screen, not down`);
    });
  }
  // (the glow runs along the edge where it is in 3D: the rim's own depths, not one flat sheet)
  const zs = w.glowEdge().pts.map((p) => p[2]);
  assert.ok(Math.max(...zs) - Math.min(...zs) > 10 * LIVER_DEW_PX, 'the glow follows the edge\'s depth');
  const vs = shaderText(GL_PROGRAMS.find((p) => p.name === 'liver dew')!.vs), gvs = shaderText(GL_PROGRAMS.find((p) => p.name === 'liver dew glow')!.vs);
  assert.ok(vs.includes('vec4 mv = modelViewMatrix * vec4(c, 1.0);') && vs.includes('vA *= dewFacing(aN, mv);'), 'the drop is placed in 3D and fades as it turns away');
  assert.ok(!gvs.includes('vec4(position') && gvs.includes('vec3 c = aC + aT * (aE.y * uReach);'), 'the glow is a strip along the edge in 3D, no flat quad');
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

test('every runner\'s wet trail is a soft streak: it fades in where the drop hung, fades out into the drop and fades across its width to nothing, as heavy and as wide as the old line', () => {
  const runs = liverDew(P, weepingEdge(P, meshOutline(I, RD))).filter((b) => b.run > 0), px = LIVER_DEW_PX / 2.3;
  assert.equal(runs.length, RUNNERS.length);
  for (const b of runs) {
    const r = b.r, L = b.run, half = TRAIL.half * r;
    for (const len of [0.15, 0.5, 1]) {
      assert.equal(trailAt(0, 0, len, r, L, px), 0, 'nothing where the drop hung');
      assert.equal(trailAt(len, 0, len, r, L, px), 0, 'nothing at the end it runs into the drop');
      assert.equal(trailAt(len + 1e-6, 0, len, r, L, px), 0, 'nothing past the drawn length');
      let last = 0, peak = 0, fell = false;
      for (let k = 0; k <= 200; k++) {
        const a = trailAt(len * k / 200, 0, len, r, L, px);
        if (a < last - 1e-12) fell = true; else assert.ok(!fell || a <= last + 1e-12, 'rises once, then falls: no step along it');
        last = a; peak = Math.max(peak, a);
      }
      if (len === 1) assert.ok(Math.abs(peak - 1) < 1e-9, 'whole between its faded ends');
    }
    // across its width, at the middle of a whole run
    assert.equal(trailAt(0.5, half, 1, r, L, px), 0, 'nothing at its sides');
    assert.equal(trailAt(0.5, -half * 1.01, 1, r, L, px), 0, 'nothing outside it');
    let w = 0, last = Infinity, at50 = NaN;
    for (let k = 0; k <= 400; k++) {
      const x = half * k / 400, a = trailAt(0.5, x, 1, r, L, px);
      assert.ok(a <= last + 1e-12, 'falls from its middle to its sides');
      if (Number.isNaN(at50) && a <= 0.5) at50 = x;
      last = a; w += a * (half / 400) * (k === 0 || k === 400 ? 1 : 2);
    }
    assert.ok(Math.abs(w / (0.34 * r) - 1) < 0.01, `as heavy as the old 0.34-radius line (${(w / (0.34 * r)).toFixed(3)})`);
    assert.ok(Math.abs(2 * at50 / (0.34 * r) - 1) < 0.02, `as wide as it at half strength (${(2 * at50 / (0.34 * r)).toFixed(3)})`);
    const into = trailOut(r, L) * L / r;
    assert.ok(into >= 2.4 && into <= 2.5 + 1e-9, `fades into the drop over ${into.toFixed(2)} radii`);
  }
  // the liver's and the lobule's programs draw it with the one function (run here as written, against the twin), at the same width and fade
  const fn = block(shaderText(DEW_TRAIL_GLSL), 'float dewTrail');
  const body = fn.slice(fn.indexOf('{') + 1, fn.lastIndexOf('}')).replace(/\bfloat\s+/g, 'let ').replace(/(\d)\.0\b/g, '$1');
  const sm = (e0: number, e1: number, t: number) => { const k = Math.min(1, Math.max(0, (t - e0) / (e1 - e0))); return k * k * (3 - 2 * k); };
  const glsl = new Function('v', 'len', 'x', 'hw', 'px', 'fo', 'smoothstep', 'max', 'abs', body) as (...a: unknown[]) => number;
  for (const [v, len, x] of [[0.1, 1, 0], [0.5, 1, 0.3], [0.9, 0.95, -0.5], [0.97, 1, 0.1], [0.2, 0.3, 0.05], [0.31, 0.3, 0]]) {
    const r = 1, L = 12, px = 0.2;
    assert.ok(Math.abs(glsl(v, len, x * r, TRAIL.half * r, px, trailOut(r, L), sm, Math.max, Math.abs) - trailAt(v!, x! * r, len!, r, L, px)) < 1e-9, 'the program\'s streak is the twin\'s');
  }
  for (const prog of [GL_PROGRAMS.find((p) => p.name === 'liver dew trail')!, LOBULE_PROGRAMS.find((p) => p.name === 'lobule dew trail')!]) {
    assert.ok(shaderText(prog.fs).includes(fn), `${prog.name} carries the shared streak`);
    assert.match(shaderText(prog.fs), /dewTrail\(vV, vLen, vX, vHalf, px, vOut\)/, `${prog.name} draws it`);
    assert.match(shaderText(prog.vs), /vHalf = 0\.3400 \* r;/, `${prog.name}: the half width`);
    assert.match(shaderText(prog.vs), /vOut = min\(2\.5000 \* r \/ L, 0\.3000\);/, `${prog.name}: the fade into the drop`);
  }
});

test('the lobule\'s big drops from each portal triad leave the liver runners\' soft trail from their lymphatic to the drop, fading with it, gone under Reduce Motion', () => {
  const net = buildLobule(), d = lobuleDew(net), px = LOBULE_DEW_PX, big = d.filter((b) => b.trail);
  assert.equal(LOBULE_TRAIL_R0, 2.6, 'the mock\'s middling and large drops');
  for (const b of d) assert.equal(b.trail, b.r / px / DEW_K >= LOBULE_TRAIL_R0 - 1e-9, 'the big drops, from a tract or an interportal lymphatic, and only they');
  assert.ok(big.some((b) => b.at === 'tract') && big.some((b) => b.at === 'edge'), 'both leave trails');
  assert.ok(big.length >= 12 && big.length <= 32, `${big.length} trails`);
  assert.ok(new Set(big.map((b) => net.triads.reduce((p, q) => (Math.hypot(q.lv[0] - b.x, q.lv[1] - b.y) < Math.hypot(p.lv[0] - b.x, p.lv[1] - b.y) ? q : p)).i)).size >= 5, 'round most tracts');
  for (const b of big) {
    const mid = 0.04 + 0.81 / 2 - b.phase;
    for (let u = 0; u < 1; u += 0.01) {
      const t = lobuleTrailNow(b, u, 1, 0), bead = lobuleBeadNow(b, u, 1, 0);
      assert.deepEqual(t.from, [b.x - b.sx, b.y - b.sy], 'it sets off at the lymphatic\'s edge');
      const at: [number, number] = [t.from[0] + (b.sx / Math.hypot(b.sx, b.sy)) * t.len * t.L, t.from[1] + (b.sy / Math.hypot(b.sx, b.sy)) * t.len * t.L];
      if (bead.a > 0.002) assert.ok(Math.hypot(at[0] - bead.c[0], at[1] - bead.c[1]) < 1e-9, 'and runs to its drop');
      assert.ok(Math.abs(t.a - TRAIL.a * bead.a) < 1e-9, 'it fades with its drop');
      assert.equal(lobuleTrailNow(b, u, 1, 1).a, 0, 'Reduce Motion: no trail');
    }
    const whole = lobuleTrailNow(b, mid, 1, 0);
    assert.ok(Math.abs(whole.len - 1 / (1 + b.on)) < 1e-9 && Math.abs(whole.a - TRAIL.a) < 1e-9, 'whole to its place at mid turn');
    assert.equal(trailAt(0, 0, whole.len, b.r, whole.L, px / 2), 0, 'faded where it sets off');
    assert.equal(trailAt(whole.len, 0, whole.len, b.r, whole.L, px / 2), 0, 'and into its drop');
  }
  for (const b of d.filter((q) => !q.trail)) assert.equal(lobuleTrailNow(b, 0.5 - b.phase, 1, 0).a, 0, 'the small drops leave none');
  // the mesh: one strip of eight steps for each, under the drops, coloured as the liver's trail
  const dew = new LobuleDew(net, 1, 0, 0, { value: 1 }, { value: [] }, lobClipUniforms(), { value: new Vector2(1, 1) });
  assert.equal(dew.trails.geometry.getIndex()!.count, big.length * 8 * 6);
  assert.ok(dew.trails.renderOrder < dew.beads.renderOrder && dew.trails.renderOrder > ORDER.lobuleUnit);
  const tm = dew.trails.material, tc = tm instanceof ShaderMaterial ? (tm.uniforms.uTrail!.value as Color).toArray() : [];
  assert.deepEqual(tc.map((v) => +v.toFixed(6)), dewColours('light').trail.map((v) => +v.toFixed(6)));
});

test('the drop is the picked mock\'s, laid over what lies under it: the straw tint, the shade crescent up and left, the gathered light low and right, the highlight, the ink line', () => {
  const c = dewColours('dark'), w = 0.2, px = 0.02, under: [number, number, number] = [0.3, 0.2, 0.15];
  const ss = (a: number, b: number, x: number) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
  const lay = (x: readonly number[], y: readonly number[], k: number) => x.map((v, i) => v + (y[i]! - v) * k);
  // (the mock's own steps, rdrop.py with no bend: what is under, tinted; each layer over that in turn; the whole at its coverage)
  const mock = (x: number, y: number) => {
    const d = Math.hypot(x, y), h = 0.5 * px;
    let col = lay(under, c.straw, DROP.tint);
    col = lay(col, c.ink, ss(0.86 - h, 0.86 + h, Math.hypot(x - 0.16, y + 0.16)) * DROP.shade);
    col = lay(col, c.gather, (1 - ss(1 - 3 * h, 1 + 3 * h, Math.hypot((x - 0.3) / 0.36, (y + 0.38) / 0.26))) * DROP.gather);
    const qx = x + 0.36, qy = y - 0.42, e = Math.hypot((0.7880108 * qx + 0.6156615 * qy) / 0.26, (-0.6156615 * qx + 0.7880108 * qy) / 0.16), hp = 0.5 * px / 0.16;
    col = lay(col, [1, 1, 1], 1 - ss(1 - hp, 1 + hp, e));
    col = lay(col, c.ink, ss(1 - 0.5 * w - h, 1 - 0.5 * w + h, d));
    return lay(under, col, 1 - ss(1 + 0.5 * w - h, 1 + 0.5 * w + h, d));
  };
  for (const [x, y] of [[0, 0], [-0.62, 0.55], [0.3, -0.38], [-0.36, 0.42], [0, -1], [0.7, 0.2], [0, -1.2], [0.5, -0.6], [-0.2, -0.5]] as const) {
    const q = dewDrop([x, y], w, px, c), got = under.map((u, i) => q[i]! + u * (1 - q[3]));
    mock(x, y).forEach((v, i) => assert.ok(Math.abs(got[i]! - v) < 1e-9, `at ${x}, ${y}: ${got[i]} for the mock's ${v}`));
  }
  // (see-through: in its plain middle 0.64 of what lies under it shows; the highlight and the ink line hide it; nothing outside it)
  assert.ok(Math.abs(dewDrop([0, 0], w, px, c)[3] - DROP.tint) < 1e-9);
  assert.equal(dewDrop([-0.36, 0.42], w, px, c)[3], 1); assert.equal(dewDrop([0, -1], w, px, c)[3], 1); assert.equal(dewDrop([0, -1.2], w, px, c)[3], 0);
  // (the program is the twin, line for line: its numbers and its layers in the mock's order)
  const g = shaderText(DEW_DROP_GLSL);
  for (const line of ['float keep = 1.0 - 0.3600 * hue;', 'vec3 c = s * (0.3600 * hue);', 'length(p - vec2(0.16, -0.16))) * 0.3200;', 'vec2(0.36, 0.26)))) * 0.4500;',
    'c = mix(c, ink, sm); keep *= 1.0 - sm;', 'c = mix(c, gather, gm); keep *= 1.0 - gm;', 'c = mix(c, vec3(1.0), hm); keep *= 1.0 - hm;', 'c = mix(c, ink, im); keep *= 1.0 - im;',
    'return vec4(c * a, a * (1.0 - keep));']) assert.ok(g.includes(line), line);
  assert.ok(g.indexOf('* 0.3200') < g.indexOf('* 0.4500') && g.indexOf('* 0.4500') < g.indexOf('vec3(1.0), hm') && g.indexOf('vec3(1.0), hm') < g.indexOf('c = mix(c, ink, im)'));
});

test('the trail, the glow and the wash: the trail is the drops\' own straw ("the trails should be similar color as the drops"), the glow and the wash keep the approved mock\'s tokens', () => {
  const hex = (c: readonly number[]) => '#' + c.map((v) => Math.round(v * 255).toString(16).padStart(2, '0')).join('').toUpperCase();
  for (const look of LOOK_IDS) {
    const c = dewColours(look);
    assert.deepEqual(c.trail, c.straw, `${look}: the trail is the drops' straw`);
    assert.deepEqual([hex(c.glow), hex(c.wash)], ['#DDEFC8', '#96BA8C'], look);
  }
  // (whole, at its middle, the trail tints what is under it about as much as the drop's plain middle does)
  assert.ok(Math.abs(TRAIL.a - DROP.tint) <= 0.02);
  // (both trails' programs read it: the liver's and the lobule's)
  const w = new LiverWeep(); w.bind(geo); w.applyLook('dark');
  const lt = (w.group.children.find((m) => m.name === 'liver-weep/trail') as Mesh).material, liv = lt instanceof ShaderMaterial ? (lt.uniforms.uTrail!.value as Color).toArray() : [];
  const ld = new LobuleDew(buildLobule(), 1, 0, 0, { value: 1 }, { value: [] }, lobClipUniforms(), { value: new Vector2(1, 1) }); ld.applyLook('dark');
  const bt = ld.trails.material, lob = bt instanceof ShaderMaterial ? (bt.uniforms.uTrail!.value as Color).toArray() : [];
  for (const got of [liv, lob]) assert.deepEqual(got.map((v) => +v.toFixed(6)), dewColours('dark').straw.map((v) => +v.toFixed(6)));
  assert.equal(DEW_PEAK, 0.8);
  assert.equal(DEW_K, 0.8);
});

// His words, 8 Dec 2026: "can we make it so that instead of the drops fading they also blur while they fade?" (10:42 PM ET), then "i don't want the droplet to become
// smaller as it disappears" (11:04 PM ET). The edge is where the drop falls to half its middle's opacity, along six rays.
test('a drop blurs as it fades and keeps its size: its edge stays within 2% of the whole drop\'s at every blur, ink width and pixel, and its quad holds all of it', () => {
  const c = dewColours('dark');
  assert.equal(DROP_BLUR, 0.45); assert.equal(DROP_BLUR_OUT, 0.75);
  // (whole, it is the picked mock's crisp drop)
  assert.deepEqual(dewDrop([0.5, -0.6], 0.2, 0.02, c, 0), dewDrop([0.5, -0.6], 0.2, 0.02, c));
  const edgeAt = (w: number, px: number, soft: number): number => {
    let sum = 0;
    for (const t of [0.3, 1.2, 2.2, 3.4, 4.6, 5.6]) {
      const f = (r: number) => dewDrop([r * Math.cos(t), r * Math.sin(t)], w, px, c, soft)[3], mid = f(0.5);
      let r = 0.5;
      while (r < 2 && f(r) > 0.5 * mid) r += 0.0005;
      sum += r;
    }
    return sum / 6;
  };
  for (const px of [0.02, 0.1]) for (const w of [0.05, 0.1, 0.2]) {
    const whole = edgeAt(w, px, 0);
    for (const soft of [0.1, 0.225, 0.35, DROP_BLUR]) {
      const now = edgeAt(w, px, soft);
      assert.ok(Math.abs(now / whole - 1) < 0.022, `ink ${w}, pixel ${px}, soft ${soft}: edge ${now.toFixed(3)} against ${whole.toFixed(3)} whole`);
    }
  }
  // (the blur reaches DROP_BLUR_OUT x soft past the outline and no further; the quad grows by as much, so nothing is cut at its side)
  for (const soft of [0, 0.1, 0.25, DROP_BLUR]) for (const [w, px] of [[0.2, 0.02], [0.2, 0.1], [0.05, 0.02]] as const) {
    const out = 1 + 0.5 * w + 0.5 * px + DROP_BLUR_OUT * soft;
    assert.ok(out < dropQuad(soft), `the quad holds the blur at soft ${soft}`);
    for (const t of [0, 1, 2, 3, 4, 5]) assert.equal(dewDrop([(out + 1e-6) * Math.cos(t), (out + 1e-6) * Math.sin(t)], w, px, c, soft)[3], 0);
  }
  assert.equal(dropQuad(0), DROP_QUAD);
  // (softer as it fades: just inside the outline it is no longer whole, and the highlight smears)
  const w = 0.2, px = 0.02, edge = (soft: number) => dewDrop([0, -(1 + 0.5 * w - 0.5 * px - 0.06)], w, px, c, soft)[3];
  assert.equal(edge(0), 1); assert.ok(edge(0.25) < 1 && edge(DROP_BLUR) < edge(0.25), `${edge(0.25)}, ${edge(DROP_BLUR)}`);
  const hi = (soft: number) => dewDrop([-0.36, 0.42], w, px, c, soft);
  assert.ok(hi(DROP_BLUR)[0] / hi(DROP_BLUR)[3] < hi(0)[0] / hi(0)[3], 'the highlight smears as it fades');
  // (the twins: as soft as faded, by its own turn, the liver's quad grown with it; whole at its place it is crisp; under Reduce Motion a fine drop holds whole and crisp)
  const P = geo.getAttribute('position').array, liv = liverDew(P, weepingEdge(P, meshOutline(geo.index!.array, geo.getAttribute('ringD').array)));
  const drip = liv.find((b) => b.run === 0)!, runner = liv.find((b) => b.run > 0)!;
  const at = (b: typeof drip, u: number, still = 0) => beadNow(b, [0, 0, 0], [0, -1, 0], u - b.phase, 1, still);
  assert.equal(at(drip, 0.4).soft, 0);
  assert.ok(Math.abs(at(drip, 0.85).soft - DROP_BLUR * (1 - dripLife(0.85)[3])) < 1e-12 && at(drip, 0.85).soft > 0.2);
  const d85 = at(drip, 0.85), l85 = dripLife(0.85);
  assert.ok(Math.abs(d85.size[0] - dropQuad(d85.soft) * drip.r * l85[0]) < 1e-12 && Math.abs(d85.size[1] - dropQuad(d85.soft) * drip.r * l85[1]) < 1e-12);
  assert.equal(at(drip, 0.85, 1).soft, 0);
  assert.ok(at(runner, 0.52).soft > 0 && at(runner, 0.2).soft === 0);
  const lb = lobuleDew(buildLobule())[0]!, lat = (u: number) => lobuleBeadNow(lb, u - lb.phase, 1, 0);
  assert.equal(lat(0.4).soft, 0); assert.ok(lat(0.8).soft > 0.2);
  // (the programs do the same: each works out its drop's softness from its own fade, grows its quad with it and hands it to the one drop)
  const lv = shaderText(GL_PROGRAMS.find((p) => p.name === 'liver dew')!.vs), bv = shaderText(LOBULE_PROGRAMS.find((p) => p.name === 'lobule dew')!.vs);
  assert.ok(lv.includes('vSoft = 0.4500 * (1.0 - a);') && bv.includes('vSoft = 0.4500 * (1.0 - life.y);'));
  for (const v of [lv, bv]) assert.ok(v.includes('float q = 1.3500 + 0.7500 * vSoft;'), 'the quad grows with the blur');
  assert.ok(lv.includes('vQ = aQ * q;') && lv.includes('mv.xy += aQ * q * aB.x * size * length(modelViewMatrix[0].xyz);'));
  assert.ok(bv.includes('vQ = vec2(aQ.x, -aQ.y) * q;') && bv.includes('vec2 p = w + aQ * q * aB.x * scr.x * max(life.x * vis, 0.001);'));
  const g = shaderText(DEW_DROP_GLSL);
  assert.ok(g.includes('float a = 1.0 - smoothstep(1.0 + 0.5 * wi - 0.5 * px - 1.2500 * soft, 1.0 + 0.5 * wi + 0.5 * px + 0.7500 * soft, d);'), 'the outline blurs across its edge');
});

// His words, 9 Dec 2026: "the droplets when they first appear should not be colored ... as they get to their final stage when they're about to drop ... they gain the final
// color that they have now"; his card pick "A Colourless at first" (/mnt/project-files/lymph-dew-clear-mock-9dec/).
test('a drop appears colourless and gains its straw as it nears the drop: the straw\'s grey and no tint at first, whole as it lets go, whole under Reduce Motion', () => {
  const c = dewColours('dark'), w = 0.2, px = 0.02, S = c.straw, L = 0.2126 * S[0] + 0.7152 * S[1] + 0.0722 * S[2];
  assert.deepEqual(DROP_HUE_AT, { drip: 0.6, run: 0.35, seep: 0.6 });
  // (whole in colour it is today's drop, everywhere)
  for (const p of [[0, 0], [0.5, -0.6], [-0.36, 0.42], [0, -1], [0.3, -0.38], [0.7, 0.1]] as const) assert.deepEqual(dewDrop(p, w, px, c, 0.1, 1), dewDrop(p, w, px, c, 0.1));
  // (colourless: its plain middle shows all of what is under it, and every part it draws is grey: the straw's own grey, its shade, its gathered light and its ink)
  assert.equal(dewDrop([0, 0], w, px, c, 0, 0)[3], 0);
  for (const p of [[0, -1], [0.3, -0.38], [-0.62, -0.58], [-0.36, 0.42]] as const) {
    const q = dewDrop(p, w, px, c, 0, 0);
    assert.ok(q[3] > 0 && Math.abs(q[0] - q[1]) < 1e-12 && Math.abs(q[1] - q[2]) < 1e-12, `grey at ${p}`);
  }
  const ink = dewDrop([0, -1], w, px, c, 0, 0);
  assert.ok(Math.abs(ink[0] / ink[3] - L * DROP.ink) < 1e-9, 'its ink the straw\'s grey at 0.56');
  // (in between, each colour and the tint go the same share of the way)
  const half = dewDrop([0, 0], w, px, c, 0, 0.5);
  assert.ok(Math.abs(half[3] - DROP.tint * 0.5) < 1e-12 && Math.abs(half[0] - (L + (S[0] - L) * 0.5) * DROP.tint * 0.5) < 1e-12);
  // (when: eased from none as it appears to whole as it lets go; the twins say the same, and hold whole under Reduce Motion)
  assert.equal(dropHue(0, 0.6), 0); assert.equal(dropHue(0.6, 0.6), 1); assert.equal(dropHue(0.9, 0.6), 1); assert.ok(Math.abs(dropHue(0.3, 0.6) - 0.5) < 1e-12);
  const P = geo.getAttribute('position').array, liv = liverDew(P, weepingEdge(P, meshOutline(geo.index!.array, geo.getAttribute('ringD').array)));
  const drip = liv.find((b) => b.run === 0)!, runner = liv.find((b) => b.run > 0)!;
  for (const u of [0.02, 0.2, 0.34, 0.5, 0.6, 0.8]) {
    assert.ok(Math.abs(beadNow(drip, [0, 0, 0], [0, -1, 0], u - drip.phase, 1, 0).hue - dropHue(u, 0.6)) < 1e-9);
    assert.ok(Math.abs(beadNow(runner, [0, 0, 0], [0, -1, 0], u - runner.phase, 1, 0).hue - dropHue(u, 0.35)) < 1e-9);
    assert.ok(Math.abs(beadNow(drip, [0, 0, 0], [0, -1, 0], u - drip.phase, 1, 1).hue - 1) < 1e-12, 'Reduce Motion: whole');
  }
  const lb = lobuleDew(buildLobule())[0]!;
  for (const u of [0.02, 0.3, 0.6, 0.8]) {
    assert.ok(Math.abs(lobuleBeadNow(lb, u - lb.phase, 1, 0).hue - dropHue(u, 0.6)) < 1e-9);
    assert.ok(Math.abs(lobuleBeadNow(lb, u - lb.phase, 1, 1).hue - 1) < 1e-12);
  }
  // (the programs: each works out its drop's share from its own turn, whole under Reduce Motion, and hands it to the one drop)
  const lv = shaderText(GL_PROGRAMS.find((p) => p.name === 'liver dew')!.vs), bv = shaderText(LOBULE_PROGRAMS.find((p) => p.name === 'lobule dew')!.vs);
  assert.ok(lv.includes('vHue = mix(dewHue(u, aR.x > 0.0 ? 0.3500 : 0.6000), 1.0, uStill);'));
  assert.ok(bv.includes('vHue = mix(dewHue(u, 0.6000), 1.0, uStill);'));
  const g = shaderText(DEW_DROP_GLSL);
  for (const line of ['vec4 dewDrop(vec2 p, float w, float px, vec3 straw, vec3 gather, vec3 ink, float soft, float hue) {', 'float L = dot(straw, vec3(0.2126, 0.7152, 0.0722));',
    'vec3 s = mix(vec3(L), straw, hue);', 'gather = mix(vec3(L + (1.0 - L) * 0.5000), gather, hue);', 'ink = mix(vec3(L * 0.5600), ink, hue);']) assert.ok(g.includes(line), line);
});

// His card pick, 9 Dec 2026: "At least 2 pt" (after "No droplets" on the Ascites talk's whole-lobule slide, where each drop's radius was 0.5 to 1.8 pt on his iPhone).
test('the lobule\'s drops are never under 2 pt on screen, laid on softly: close on a tract they keep their sizes and ink; their trails as wide as their drops', () => {
  const drops = lobuleDew(buildLobule());
  assert.equal(LOBULE_DROP_MIN_PT, 2);
  // (from far out to close on a tract: CSS px per lobule radius; his slide-4 frame was 167.7, the whole hexagon 503 device px wide on a 3x screen)
  for (const pxR of [40, 100, 167.7, 300, 600, 1500, 4000]) for (const b of drops) {
    const s = lobuleDropOnScreen(b.r, b.ink, pxR), rPx = b.r * pxR, now = b.r * pxR * s.k;
    assert.ok(Math.abs(now - Math.hypot(rPx, 2)) < 1e-9 && now >= 2, `radius ${now} px at ${pxR}`);
    // (its ink line: its own, or the v5 rule's fifth of the radius, 0.4 to 0.8 px, whichever is wider; never thinner than it was)
    assert.ok(s.ink * now >= Math.min(0.8, Math.max(0.4, 0.2 * now)) - 1e-9 && s.ink * now >= b.ink * rPx - 1e-9);
  }
  // (his slide-4 frame: the smallest 2.06 pt, the median and largest little above 2 to 2.7)
  const at4 = drops.map((b) => b.r * 167.7 * lobuleDropOnScreen(b.r, b.ink, 167.7).k).sort((x, y) => x - y);
  assert.ok(at4[0]! > 2 && at4[at4.length - 1]! < 2.8, `${at4[0]} to ${at4[at4.length - 1]}`);
  // (close on a tract, a drop at 20 px radius or more is drawn within 0.5% of its own size, with its own ink)
  for (const b of drops) {
    const pxR = 20 / b.r, s = lobuleDropOnScreen(b.r, b.ink, pxR);
    assert.ok(s.k < 1.005 && Math.abs(s.ink - b.ink / s.k) < 1e-9);
  }
  // (no camera: as in lobule radii, as the node pictures and the tests draw them)
  assert.deepEqual(lobuleDropOnScreen(0.005, 0.25, Infinity), { k: 1, ink: 0.25 });
  const b0 = drops[0]!, mid = lobuleBeadNow(b0, 0.5 - b0.phase, 1, 0), far = lobuleBeadNow(b0, 0.5 - b0.phase, 1, 0, 167.7);
  assert.ok(Math.abs(far.size / mid.size - lobuleDropOnScreen(b0.r, b0.ink, 167.7).k) < 1e-12 && far.ink === lobuleDropOnScreen(b0.r, b0.ink, 167.7).ink);
  // (the programs: each drop works out its CSS px per lobule radius through the camera at its place and lays on the same floor; its trail takes its drop's width)
  const bv = shaderText(LOBULE_PROGRAMS.find((p) => p.name === 'lobule dew')!.vs), tv = shaderText(LOBULE_PROGRAMS.find((p) => p.name === 'lobule dew trail')!.vs);
  for (const v of [bv, tv]) {
    assert.ok(v.includes('uniform vec2 uRes;') && v.includes('return sqrt(abs(sb.x * sc.y - sb.y * sc.x)) * 100.0;'));
    assert.ok(v.includes('float rPx = r * pxR, rF = sqrt(rPx * rPx + 4.0000);') && v.includes('return vec2(rF / max(rPx, 1e-6), max(ink * rPx, clamp(0.2 * rF, 0.4, 0.8)) / rF);'));
  }
  assert.ok(bv.includes('vec2 scr = lobDropOnScreen(aB.x, aB.y, lobPxPerR(w));') && bv.includes('vW = scr.y;') && bv.includes('vec2 p = w + aQ * q * aB.x * scr.x * max(life.x * vis, 0.001);'));
  assert.ok(tv.includes('float r = aB.x * lobDropOnScreen(aB.x, 0.0, lobPxPerR(lobWarp(aC))).x,'));
  // (and the drops show wherever the liver overflows: on every recorded slide whose lymph runs over, the dew's amount is above nothing)
  const decks = JSON.parse(readFileSync('tests/fixtures/decks-hp-numbers-3d.json', 'utf8')).decks as Record<string, { id: string; fp: Record<string, number> }[]>;
  let over = 0;
  for (const [deck, slides] of Object.entries(decks)) for (const s of slides) {
    if (!(s.fp.lymphOver! > 0)) continue;
    over++;
    assert.ok(weepAmount(liverOverflow(s.fp)) > 0, `${deck} ${s.id}: overflow ${s.fp.lymphOver} but no dew`);
  }
  assert.ok(over >= 40, `${over} overflowing slides`);
});

test('the draw orders: the lobule\'s wash over the cells and under the marks, its dew over the unit\'s outline; the liver\'s glow between its fill and its line, its dew after the gut and before the pool', () => {
  assert.ok(ORDER.lobuleWash > ORDER.lobuleCellPlate && ORDER.lobuleWash < ORDER.lobuleMarks);
  assert.ok(ORDER.lobuleDew > ORDER.lobuleUnit && ORDER.lobuleDew < ORDER.lobuleMark);
  assert.ok(ORDER.lobuleDewTrail > ORDER.lobuleUnit && ORDER.lobuleDewTrail < ORDER.lobuleDew, 'the lobule\'s trails over the unit\'s outline, under its drops');
  const liver = organOrder(ORGAN_ORDER.indexOf('liver'));
  assert.ok(ORDER.liverWeepGlow > liver + 0.5 && ORDER.liverWeepGlow < liver + 1, 'after the fill and the seat, before the line');
  const gut = Math.max(...Object.values(GUT_RENDER).map((r) => r.ink));
  assert.ok(ORDER.liverWeepTrail > gut && ORDER.liverWeep > ORDER.liverWeepTrail && ORDER.liverWeep < ORDER.pool);
});

test('the liver\'s weeping runs with the flow, holds still when paused, eases whole and still under Reduce Motion, and is not drawn with the figure gone or without the overflow', () => {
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
  weep.step(t, 1, 1, 0, 1, I4);
  assert.deepEqual(weep.drawn, { dew: false, trail: false, glow: false }, 'the figure dimmed away: nothing drawn');
  weep.step(t + 16, 0, 1, 1, 1, I4);
  assert.deepEqual(weep.drawn, { dew: false, trail: false, glow: false }, 'no overflow: nothing drawn');
});

test('free play weeps as the patient does: a decompensated liver shows its dew and glow with no talk and no slide, on the page\'s organs; a healthy one none; the lobule the same', async () => {
  setBakedOrgans(baked);
  const run = async (id: string) => {
    const d = new DiseaseLayer(createShared(), []), p = await presetState(id);
    d.organs.build();
    d.feed(p.frame, p.params, p.healthyP, { instant: true, presence: () => 1, recruit: () => 0 }, true);
    for (let now = 1000; now < 3000; now += 16.7) d.update(now);
    const lobule = weepAmount(lobuleModel(p.frame as never, null, p.params).lyOver ?? 0);
    return { bound: d.weep.bound, drawn: d.weep.drawn, lobule, over: liverOverflow((p.frame as { metrics?: { ascites?: never } }).metrics?.ascites) };
  };
  const sick = await run('cirr-decomp');
  assert.ok(sick.over > 0.1, `the preset's liver overflows (${sick.over.toFixed(3)} mL/min)`);
  assert.ok(sick.bound, 'laid on the page\'s liver');
  assert.ok(sick.drawn.dew && sick.drawn.glow, `free play draws the dew and the glow (${JSON.stringify(sick.drawn)})`);
  assert.ok(Math.abs(sick.lobule - weepAmount(sick.over)) < 1e-9 && sick.lobule > 0.5, `and the lobule weeps as much (${sick.lobule.toFixed(2)})`);
  const well = await run('healthy');
  assert.deepEqual(well.drawn, { dew: false, trail: false, glow: false }, 'a healthy liver does not weep');
  assert.equal(well.lobule, 0);
});

// His "radiating lines" off the liver's lower edge, 10 Dec 2026 (still there after the drops went straight down): the glow drew them, and only on the scarred liver. The glow is a
// strip whose cross-section at each of its points was laid across the edge's way over 8 px of it; the nodular rim swings that way by tens of degrees from one scallop to the next
// (and its bumps tip it in depth, so seen face on it shortens and turns at random), while the strip is 2 x 24 px across. Neighbouring cross-sections crossed, the strip folded,
// and each fold drew the glow's bright middle as a thin streak across the edge. The strip's way is now the edge's course over the strip's own width (2 reaches), so no two cross-sections cross.
test('the glow never folds: on the scarred liver too, from near and far, front, turned and from below, each cross-section of the strip lies past the last, the same way round', () => {
  for (const c of [0, 0.85, 1]) {
    const own = ownLiverGeometry(geo), w = new LiverWeep();
    w.bind(own);
    const pa = own.getAttribute('position') as BufferAttribute;
    const shape = new LiverShape({ array: pa.array as Float32Array, get needsUpdate() { return false; }, set needsUpdate(v: boolean) { pa.needsUpdate = v; } }, own.getAttribute('hullN').array, planeMap('liver'));
    if (shape.apply(c)) computeVertexNormals(own);
    w.step(0, 1, 1, 1, 1, new Matrix4());
    const reach = GLOW_REACH_PX * LIVER_DEW_PX, pts = w.glowEdge().pts, ts = w.glowWays();
    own.computeBoundingBox();
    const mid = own.boundingBox!.getCenter(new Vector3());
    for (const [yaw, pitch, far] of [[0, 0, 6], [0, 0, 1.1], [0, 0, 0.7], [30, 0, 1.1], [-30, 0, 6], [0, -25, 1.1], [0, 20, 0.7]] as const) {
      const cam = new PerspectiveCamera(30, 390 / 844, 0.05, 50), y = yaw * Math.PI / 180, q = pitch * Math.PI / 180;
      cam.position.set(mid.x + far * Math.sin(y) * Math.cos(q), mid.y + far * Math.sin(q), mid.z + far * Math.cos(y) * Math.cos(q)); cam.lookAt(mid); cam.updateMatrixWorld();
      const V = cam.matrixWorldInverse;
      // (the program's own corners: the point in the camera's frame, pushed across its way as the camera sees it by the reach each side)
      const sec = pts.map((p, k) => {
        const m = new Vector3(...p).applyMatrix4(V), t = new Vector3(...ts[k]!).transformDirection(V), l = Math.hypot(t.x, t.y) || 1, sx = -t.y / l, sy = t.x / l;
        const at = (s: number) => { const v = new Vector3(m.x + sx * s * reach, m.y + sy * s * reach, m.z).applyMatrix4(cam.projectionMatrix); return [v.x * 195, v.y * 422] as const; };
        return { a: at(-1), b: at(1), s: [sx, sy] as const };
      });
      const cross = (p: readonly number[], q: readonly number[], r: readonly number[]) => (q[0]! - p[0]!) * (r[1]! - p[1]!) - (q[1]! - p[1]!) * (r[0]! - p[0]!);
      const meet = (p1: readonly number[], p2: readonly number[], p3: readonly number[], p4: readonly number[]) =>
        cross(p1, p2, p3) * cross(p1, p2, p4) < 0 && cross(p3, p4, p1) * cross(p3, p4, p2) < 0;
      for (let k = 0; k + 1 < sec.length; k++) {
        const s0 = sec[k]!, s1 = sec[k + 1]!, at = `cirrhosis ${c}, yaw ${yaw} pitch ${pitch} at ${far}: glow points ${k}-${k + 1}`;
        assert.ok(s0.s[0] * s1.s[0] + s0.s[1] * s1.s[1] > Math.cos(Math.PI / 6), `${at} turn ${(Math.acos(Math.min(1, s0.s[0] * s1.s[0] + s0.s[1] * s1.s[1])) * 180 / Math.PI).toFixed(0)} degrees`);
        assert.ok(!meet(s0.a, s0.b, s1.a, s1.b) && !meet(s0.a, s1.a, s0.b, s1.b), `${at} fold`);
      }
    }
  }
});

// His "still the glow is strandy / streaky", 10 Dec 2026 (after the folds were gone): faint vertical strands in the band under the edge. The glow faded by the drops' facing
// (FACE_FADE, centred on the horizon) of the nearest rim vertex's normal; the rim IS the horizon, so face on every point sat inside that band, drawn at 0.1 to 0.56 of itself, a
// different share from one point to the next: a strand at each. Its normal is now the rim's over the strip's width, and it fades only once its stretch has turned behind.
test('the glow is one even band: face on every point of it is drawn whole, and its share never jumps from one point to the next, from any side', () => {
  const w = new LiverWeep(); w.bind(geo); w.step(0, 1, 1, 1, 1, new Matrix4());
  const ns = w.glowNormals();
  assert.equal(ns.length, w.glowEdge().pts.length);
  for (const [k, n] of ns.entries()) assert.equal(glowFacing(n, [0, 0, 1]), 1, `face on, glow point ${k} drawn at ${glowFacing(n, [0, 0, 1]).toFixed(2)}`);
  for (const [yaw, pitch] of [[0, 0], [40, 0], [-60, 0], [0, -45], [0, 30], [180, 0]] as const) {
    const y = yaw * Math.PI / 180, q = pitch * Math.PI / 180, eye: [number, number, number] = [Math.sin(y) * Math.cos(q), Math.sin(q), Math.cos(y) * Math.cos(q)];
    // (a share that changes along the edge is a soft fade, read straight across each stretch; a point lit or dimmed against both its neighbours is a strand)
    const a = ns.map((n) => glowFacing(n, eye));
    for (let k = 1; k + 1 < a.length; k++) {
      const d = Math.min(Math.abs(a[k]! - a[k - 1]!), Math.abs(a[k]! - a[k + 1]!)), spike = (a[k]! - a[k - 1]!) * (a[k]! - a[k + 1]!) > 0;
      assert.ok(!spike || d < 0.02, `yaw ${yaw} pitch ${pitch}: glow point ${k} drawn ${d.toFixed(3)} off both its neighbours`);
    }
  }
  const gvs = shaderText(GL_PROGRAMS.find((p) => p.name === 'liver dew glow')!.vs);
  assert.ok(!gvs.includes('dewFacing') && gvs.includes('vF = smoothstep(-0.5000, -0.2000, dot(normalize(normalMatrix * aN), toEye));'), 'the glow fades by its own facing');
});
