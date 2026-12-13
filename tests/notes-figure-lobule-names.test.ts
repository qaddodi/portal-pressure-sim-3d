// The Lecture notes' Lobule figures keep their tract's names (13 Dec 2026, the one approved headless run of NCPH 8, "What does the trichrome stain show in PSVD?": the printed figure had no
// "Portal venule 21.5", the slide's key number, and no arteriole or lymph). The run's own log (?capwhy, LobuleCaptions.tsx) named the cause: the corner credit, hidden in the notes' frame
// (global.css html.pps-notes-frame), still claimed 228 px of the frame's bottom-left corner, because a credit not laid out took 220 px for granted (Credit.tsx); the tract's dots stood under the
// claim (hidden) and its venule's name had no room left (dropped). A credit that is not drawn now claims nothing (credit-foot.ts drawnWidth). Judged here at the print boxes with the frame's
// own geometry (the bare room: the whole box; the run's anchors were these, venule at 239,259), node only.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { buildLobule } from '../src/scene/lobule/geometry.ts';
import { buildLobuleCaptions, lobuleLabelView } from '../src/scene/lobule/captions.ts';
import { solve } from '../src/scene/labels/solver.ts';
import { FOV } from '../src/scene/camera/shots.ts';
import { effectiveDistance } from '../src/scene/camera/room.ts';
import { LOBULE_SCALE } from '../src/scene/lobule/frames.ts';
import { LOBULE_R, lobuleShot } from '../src/scene/lobule/shots.ts';
import { talkTop } from '../src/ui/layout/plan.ts';
import { interWidth } from '../src/scene/labels/inter-width.ts';
import { drawnWidth } from '../src/ui/shell/credit-foot.ts';
import { BOX } from '../src/ui/deck/figures/blocks.ts';
import type { Box } from '../src/scene/labels/geometry.ts';

const net = buildLobule();
const measure = (t: string, size: number, weight: number, track = 0) => interWidth(t, size, weight >= 600 ? 600 : 400) + track * t.length;
/** The notes' frame at a print box: the bare room is the whole box (plan.ts barePlan), the Lobule framed in it as the rig does, the names solved as LobuleCaptions solves them. */
function printBox(w: number, h: number, walls: Box[]) {
  const vp = { w, h, safe: { top: 0, right: 0, bottom: 0, left: 0 } }, room = { x: 0, y: 0, w, h };
  const view = lobuleLabelView(vp, talkTop(vp), room);
  const D = effectiveDistance(lobuleShot('lobule'), room, h, w);
  const pxR = (h / (2 * Math.tan((FOV * Math.PI) / 360)) / D) * LOBULE_R * LOBULE_SCALE;
  const proj = (x: number, y: number): [number, number] => [w / 2 + x * pxR, h / 2 + y * pxR];
  const ROOM = 64;
  const inView = (x: number, y: number) => x > view.x0 + ROOM && x < view.x1 - ROOM && y > view.y0 + ROOM && y < view.y1 - ROOM && !walls.some((b) => x > b.x0 && x < b.x1 && y > b.y0 && y < b.y1);
  const c = buildLobuleCaptions({ proj, vp, measure, net, layers: { zones: false, lymph: true }, inView, unit: true, pUnit: true });
  const out = solve({ items: c.items, view, blockers: walls, lines: c.lines, keep: c.keep, leaderLineCost: 9, leaderLineCap: 2 });
  return { c, out, anchor: (id: string) => c.items.find((i) => i.id === id)! };
}

test('a credit that is not drawn claims no room; one that is drawn claims its own width', () => {
  assert.equal(drawnWidth(0), null, 'not laid out (display: none): no width, so no claim');
  assert.equal(drawnWidth(183.5), 183.5);
});

test('at both print boxes the Lobule\'s tract keeps its venule\'s name and the central vein\'s, with nothing hidden claiming the corner', () => {
  for (const [name, b] of Object.entries(BOX)) {
    const { out } = printBox(b.w, b.h, []);
    const placed = new Set(out.placed.map((p) => p.id));
    assert.ok(placed.has('triad'), `${name} ${b.w}x${b.h}: "Portal venule" and its reading print (placed ${[...placed]}, dropped ${out.dropped}, hidden ${out.hidden})`);
    assert.ok(placed.has('cv') && placed.has('sin'), `${name}: the central vein and the sinusoids print`);
  }
});

test('the run\'s cause, kept: with the hidden credit\'s old claim over the bottom-left corner, the venule\'s name is lost', () => {
  const { out, anchor } = printBox(BOX.wide.w, BOX.wide.h, [{ x0: 6, y0: 257, x1: 234, y1: 282 }]);
  const a = anchor('triad');
  assert.deepEqual([Math.round(a.ax), Math.round(a.ay)], [239, 259], 'the frame\'s geometry is the run\'s: the venule stood at 239,259');
  assert.ok(!out.placed.some((p) => p.id === 'triad'), 'under the old claim the venule\'s name had no room, as the run logged ("dropped": ["triad"])');
});
