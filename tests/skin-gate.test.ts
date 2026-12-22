// THE HOLES (Mohammad, 22 Nov: "actual holes in the drawing, in the joins, turning around from all directions"): ROOT CAUSE the depth hold-out compared the pixel's depth with the axis' depth at the arm's nearest SCREEN point; an arm along the view is foreshortened to a few px,
// so its own pixels were held out and dropped past the band, and the tube is cut there. It is now the exact 3D distance (skin/shaders.ts skinArmPx); the cases below turn the figure.
// THE SKIN GATE (Mohammad, 21 Nov: "zoomed out the vessels look fucked": at a phone's scale every junction skin was line from edge to edge, with the tubes' blue only between them). A skin change ships only with a case here that fails without it.
// The real junction skins are drawn in node (tests/skin-gate-lib.ts: the fragment stage's own outline rule on the camera the app has at a screen's size) at an iPhone and a laptop, and one number per skin says whether it is a vessel: the share of
// its pixels that are lumen. ROOT CAUSE of the day's break: the outline's DEPTH rule (skin/shaders.ts skinArmPx) held an arm out when the pixel's surface lay more than the arm's radius from the arm's depth, but the mesh is built INK wider than the lumen,
// so its surface is a radius PLUS THE LINE away. The line is a fixed 1.6 to 3 CSS px, a growing share of a small vessel: at a phone's scale (a lumen 2.5 CSS px across) the gap was always more than the blend width, every arm was held out, and the whole joint
// came out as line. At a laptop only the thin vessels broke, which is why it went unseen. The rule must hold at every scale, so the gate judges both.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { SKIN_FS } from '../src/scene/vessels/skin/shaders.ts';
import { gateSkins, rasterSkins } from './skin-gate-lib.ts';
import { budgets } from './budgets.ts';

const SCREENS = [{ name: 'iPhone', w: 393, h: 852, dpr: 2 }, { name: 'laptop', w: 1440, h: 900, dpr: 2 }] as const;
/** The least share of a skin's pixels that must be lumen (the line is a band round it: a vessel a few px wide is about half line, a broken joint is all of it), for a skin big enough on the screen to judge. */
const LUMEN_MIN = 0.3, JUDGED_PIXELS = 100;
/** The share of the azygos weld's pixels the depth rule may change the colour of (lumen, line or dropped). */
const HELD_MAX = budgets(import.meta.url).HELD_MAX;
const DROPPED_MAX = budgets(import.meta.url).DROPPED_MAX;   // (a skin whose arms really lie at other depths, a wall skin or the renal vein under the cava, drops the pixels of the arm out of reach by design: 5 % at most at a laptop)

test('the depth hold-out is judged in 3D: the pixel\'s own place in the figure against the arm\'s capsule, not the axis depth at the nearest screen point', () => {
  assert.match(SKIN_FS, /float gap = skinArmSd3\(fragP, arm, 1\.0, g3, r3\) \/ max\(/);
  assert.match(SKIN_FS, /skinArmHeld\(i, 1\.0 \/ gl_FragCoord\.w, vPos, kPx\)/);
  assert.match(SKIN_FS, /float sdPx = skinSdPx\(kPx, false\);/);
  assert.doesNotMatch(SKIN_FS, /abs\(fragW - wNear\)/);
});

/** The figure turned a quarter and a half turn each way, as a hand turns it (Mohammad, 22 Nov: holes in the junctions "turning around from all directions"). */
const TURNS = [{ yaw: 1.05 }, { yaw: 1.57, pitch: 0.3 }, { yaw: -1.05 }, { yaw: 2.4, pitch: -0.3 }] as const;
/** At most this share of a skin's pixels may be dropped. The hold-out drops none; what is left (measured 1.4 % at most) is a one-pixel sliver of the mesh's OUTER edge where an arm is seen end on and the mesh, stood out by the line, lies a pixel past the outline's band: past the vessel, not in it. Holes were 5 to 50 %. */
const TURNED_DROP_MAX = budgets(import.meta.url).TURNED_DROP_MAX;

test('the gate bites: with the hold-out judged at the nearest screen point (until 22 Nov) a turned figure loses a fifth of its junctions\' pixels', () => {
  const g = gateSkins();
  try {
    const stats = rasterSkins(g.scene, g.skins, 1440, 900, 1, { screenDepth: true, ramp: [0.25, 1], view: { yaw: 1.05 } }).filter((k) => k.pixels >= JUDGED_PIXELS);
    const holed = stats.filter((k) => k.dropped / k.pixels > 0.05);
    assert.ok(holed.length >= 6, `${holed.length} of ${stats.length} skins lose over 5 % of their pixels without the fix`);
  } finally { g.done(); }
});

test('no junction skin has a hole at any turn of the figure: the hold-out drops none of a skin\'s pixels (it lay in the tube\'s cut, so a dropped pixel is a hole in the vessel)', () => {
  const g = gateSkins();
  try {
    let judged = 0;
    for (const view of TURNS) {
      for (const k of rasterSkins(g.scene, g.skins, 1440, 900, 1, { view })) {
        if (k.pixels < JUDGED_PIXELS) continue;
        judged++;
        assert.ok(k.dropped / k.pixels <= TURNED_DROP_MAX, `yaw ${view.yaw} ${k.node}: ${(100 * k.dropped / k.pixels).toFixed(1)} % of ${k.pixels} pixels dropped`);
      }
    }
    assert.ok(judged >= 40, `${judged} skin x turn cases judged`);
    // a phone, turned
    for (const k of rasterSkins(g.scene, g.skins, 393, 852, 2, { view: { yaw: 1.2, pitch: 0.3 } })) if (k.pixels >= JUDGED_PIXELS) assert.ok(k.dropped / k.pixels <= TURNED_DROP_MAX, `iPhone turned ${k.node}: ${(100 * k.dropped / k.pixels).toFixed(1)} % dropped`);
  } finally { g.done(); }
});

/** The azygos weld's share of pixels the depth rule recolours on each screen, read off the run below. */
const azygosWeld: { screen: string; recoloured: number }[] = [];

test('every junction skin is a vessel at every screen: its lumen is there (no skin is line from edge to edge) and the depth rule drops none of it', () => {
  const g = gateSkins();
  try {
    const rows: string[] = [];
    for (const s of SCREENS) {
      const stats = rasterSkins(g.scene, g.skins, s.w, s.h, s.dpr);
      assert.ok(stats.length >= 20, `${stats.length} skins`);
      for (const k of stats) {
        if (k.pixels < JUDGED_PIXELS) continue;
        const lumen = k.lumen / (k.lumen + k.line), dropped = k.dropped / k.pixels;
        rows.push(`${s.name} ${k.node}: lumen ${(100 * lumen).toFixed(0)} %, dropped ${(100 * dropped).toFixed(0)} % of ${k.pixels}`);
        assert.ok(lumen >= LUMEN_MIN, `${s.name} ${k.node}: only ${(100 * lumen).toFixed(0)} % of its pixels are lumen (the joint is drawn as line)`);
        assert.ok(dropped <= DROPPED_MAX, `${s.name} ${k.node}: ${(100 * dropped).toFixed(0)} % of its pixels dropped past the line's band`);
        if (k.node === 'SVC') azygosWeld.push({ screen: s.name, recoloured: k.recoloured / k.pixels });
      }
    }
    assert.ok(rows.length >= 30, `${rows.length} skin x screen cases judged`);
  } finally { g.done(); }
});

// THE AZYGOS WELD (Mohammad, 21 Nov: "Azygos weld into SVC sucks"): a dive in depth made the depth rule draw ragged ink in the lumen. The skin that holds the azygos is `SVC` since 25 Nov.
// Counted: pixels the rule changes between lumen, line and dropped (22 Dec; a distance moved deep in the lumen changes no colour).
test('the azygos weld into the superior cava keeps its colour where its shape puts it: the depth rule changes few of its pixels', () => {
  assert.equal(azygosWeld.length, SCREENS.length, 'the weld was judged on every screen (the run above reached it)');
  for (const w of azygosWeld) assert.ok(w.recoloured <= HELD_MAX, `${w.screen}: the depth rule changes the colour of ${(100 * w.recoloured).toFixed(1)} % of the azygos weld's pixels`);
});

test('the weld count bites: with the hold-out ramp as it was until 22 Nov the azygos weld changes colour past the limit on every screen', () => {
  const g = gateSkins();
  try {
    const weld = g.skins.filter((k) => k.node === 'SVC');
    for (const s of SCREENS) {
      const [k] = rasterSkins(g.scene, weld, s.w, s.h, s.dpr, { ramp: [0.25, 1] });
      assert.ok(k!.recoloured / k!.pixels > HELD_MAX, `${s.name}: ${(100 * k!.recoloured / k!.pixels).toFixed(1)} % recoloured by the broken rule`);
    }
  } finally { g.done(); }
});

// (22 Dec: the varices' drain arrives from behind the see-through superior cava; cut short of the join, its end showed through as a ragged notch)
test('a growing arm that arrives from behind a see-through junction keeps its tube whole; the other arms are cut where the skin takes over', () => {
  const g = gateSkins();
  try {
    const end = (id: string): number => g.scene.vesselObject(id)!.skinCut()[1];
    assert.equal(end('C1b'), 2, 'the drain\'s tube runs on to the node');
    for (const id of ['AZY_SVC', 'C4']) assert.ok(g.scene.vesselObject(id)!.skinCut().some((u) => u >= 0 && u <= 1), `${id} is still cut at its seam`);
  } finally { g.done(); }
});
