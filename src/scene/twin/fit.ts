// How each half of the split orbit frames its figure, and where its name stands (docs/approved/split-orbit.md, 3 Dec). No GL, no clock.
//
// Root cause of the figure cut down the middle (the 3 Dec mock, Meso-Rex 8): each half was fitted to the slide's shot, whose half extents hold the slide's SUBJECT (the splenic and portal veins),
// while the figure drawn round it (the liver, the stomach, the spleen, the bowel) reaches well past them. In a whole room that overhang falls under the cards or off the room's edge and is never
// cut; in the split, each figure is drawn only in its own region of the canvas, so the overhang that crossed the cut was sliced off on a straight line (the left figure's spleen and stomach, the
// right figure's liver). Each half now frames its whole figure across (the drawn organs' width, as Fit frames it) and the slide's own subject up and down, so neither figure reaches the cut.
import { boxOfNames, VISIBLE_FIGURE_NAMES, type Box3 } from '../anatomy/source.ts';
import { SHOTS, WHOLE_MARGIN, FOV, halfFor, viewAxes, type Shot, type ShotName } from '../camera/shots.ts';
import { effectiveDistance, type Room } from '../camera/room.ts';
import { interWidth } from '../labels/inter-width.ts';

let drawnBox: Box3 | null = null;
/** What the figure draws across (the organs' silhouette, the box Fit frames): measured once. */
function drawn(): Box3 {
  drawnBox ??= boxOfNames(VISIBLE_FIGURE_NAMES, true).box;
  if (!drawnBox) throw new Error('the figure names nothing placed');
  return drawnBox;
}

/** How far the drawn figure reaches across the view from a shot's aim, scene units: [left, right] along the camera's right (left is negative). */
export function drawnAcross(s: Pick<Shot, 'yaw' | 'pitch' | 'target'>, b: Box3 = drawn()): [number, number] {
  const { right } = viewAxes(s.yaw, s.pitch);
  let lo = Infinity, hi = -Infinity;
  for (const x of [b[0], b[3]]) for (const y of [b[1], b[4]]) for (const z of [b[2], b[5]]) {
    const d = (x - s.target[0]) * right[0] + (y - s.target[1]) * right[1] + (z - s.target[2]) * right[2];
    lo = Math.min(lo, d); hi = Math.max(hi, d);
  }
  return [lo, hi];
}

/** The split's turn (the approved orbit's three frames: about 49 degrees toward the patient's left, front, 49 the other way). */
export const SWEEP_DEG = 49;

/** A slide's shot as one half of the split frames it: across, the whole drawn figure and the shot's own subject, aimed at their middle, held at every angle of the turn (the front and
 *  `SWEEP_DEG` each way, so the turn is one zoom from start to end and nothing reaches the cut on the way); up and down, the shot's own. */
export function splitShot(s: ShotName | Shot, turnDeg = SWEEP_DEG): Shot {
  const shot = typeof s === 'string' ? SHOTS[s] : s;
  const [lo, hi] = drawnAcross(shot);
  const { right } = viewAxes(shot.yaw, shot.pitch);
  const mid = (Math.min(lo, -shot.half[0]) + Math.max(hi, shot.half[0])) / 2;
  const target: Shot['target'] = [shot.target[0] + right[0] * mid, shot.target[1] + right[1] * mid, shot.target[2] + right[2] * mid];
  // (the reach from the new aim, the farther side, at each angle the turn passes)
  const turn = (turnDeg * Math.PI) / 180;
  let reach = 0;
  for (const dy of [0, -turn, turn]) {
    const [l, h] = drawnAcross({ yaw: shot.yaw + dy, pitch: shot.pitch, target });
    reach = Math.max(reach, -l, h);
  }
  const across = (own: number) => Math.max(reach + WHOLE_MARGIN, own + Math.abs(mid));
  const out: Shot = { ...shot, target, half: [across(shot.half[0]), shot.half[1]] };
  // (a whole-figure frame's fitBox would be grown again by the scene's fit and the split's width lost: the split's frame is a plain shot)
  delete out.fitBox;
  if (shot.halfNarrow) out.halfNarrow = [across(shot.halfNarrow[0]), shot.halfNarrow[1]];
  return out;
}

/** The gap between a name's foot and the top of its figure, px. */
export const NAME_GAP = 10;
/** A name's line: 13 px type at 1.2 (SplitLabels.tsx). */
export const NAME_LINE = 16;
/** The line under a name (7 Dec, the owner's pick of the mock's title B: "Chronic PVT / Before the bypass"): 12 px type at 1.2, a little under the name. */
export const NOTE_LINE = 15;
/** The space between a name and its line, px. */
export const NOTE_GAP = 2;
/** The least a name stands below the room's top edge, px (where it stood for every split before 3 Dec). */
export const NAME_EDGE = 8;

/** The switch of the turn by hand (twin/SplitLabels.tsx): its height (a full touch target) and the width the layout keeps for it, px. */
export const SWITCH_H = 44;
export const SWITCH_W = 150;
/** The space kept between the switch and a title beside it, px. */
export const SWITCH_GAP = 8;

/** How tall a title is: the name, and its line when it has one. */
export const titleHeight = (note: string | undefined): number => (note ? NAME_LINE + NOTE_GAP + NOTE_LINE : NAME_LINE);

/** Pixels one scene unit spans at distance 1, on a canvas `viewportH` tall. */
const perPx = (viewportH: number): number => viewportH / (2 * Math.tan((FOV * Math.PI) / 360));

/** Where the top of a half's frame stands on screen (CSS px, y down), the shot fitted into `room` as the camera fits it at rest. */
export function frameTop(shot: Shot, room: Room, viewportW: number, viewportH: number): number {
  const d = effectiveDistance(shot, room, viewportH, viewportW);
  const half = halfFor(shot, room.w);
  return room.y + room.h / 2 - (half[1] * perPx(viewportH)) / d;
}

/** Where a box's corners land on screen (CSS px, y down: the top, over the whole box), the shot fitted into `room` as the camera fits it at rest and turned `dyaw` from it. */
export function boxTop(b: Box3, shot: Shot, room: Room, viewportW: number, viewportH: number, dyaw = 0): number {
  const d = effectiveDistance(shot, room, viewportH, viewportW), per = perPx(viewportH);
  const yaw = shot.yaw + dyaw, p = shot.pitch, { up } = viewAxes(yaw, p);
  const back = [Math.sin(yaw) * Math.cos(p), Math.sin(p), Math.cos(yaw) * Math.cos(p)];
  const eye = shot.target.map((v, i) => v + back[i]! * d);
  const cy = room.y + room.h / 2;
  let top = Infinity;
  for (const x of [b[0], b[3]]) for (const y of [b[1], b[4]]) for (const z of [b[2], b[5]]) {
    const q = [x - eye[0]!, y - eye[1]!, z - eye[2]!];
    const depth = -(q[0]! * back[0]! + q[1]! * back[1]! + q[2]! * back[2]!);
    top = Math.min(top, cy - (per * (q[0]! * up[0] + q[1]! * up[1] + q[2]! * up[2])) / depth);
  }
  return top;
}

/** Where the top of the figure a half really draws stands on screen: the highest the drawn organs reach at the front and at each end of the turn, so a title above it never lands on anatomy. */
export function figureTop(shot: Shot, room: Room, viewportW: number, viewportH: number, turnDeg = SWEEP_DEG): number {
  const turn = (turnDeg * Math.PI) / 180;
  return Math.min(...[0, -turn, turn].map((dy) => boxTop(drawn(), shot, room, viewportW, viewportH, dy)));
}

/** The two titles' boxes on screen (CSS px), while the split shows: what every writer of words on the figure keeps off (labels/chrome-claims.ts; review 3 Dec C-11: they were in no
 *  claim list, so a station's name could stand over "Months later"). Each is centred on its x and stands as tall as its title (the name, and its line when it has one); its width is Inter's
 *  at 13 px, weight 600 for the name and 12 px, weight 500 (measured at 600, the safe side) for the line. */
type NameUi = { on: boolean; left: string; right: string; lx: number; ly: number; rx: number; ry: number; leftNote?: string; rightNote?: string; cx?: number; cy?: number };
export function splitNameBoxes(s: NameUi): { x0: number; y0: number; x1: number; y1: number }[] {
  if (!s.on) return [];
  const box = (t: string, note: string | undefined, x: number, y: number) => {
    const w = Math.max(interWidth(t, 13, 600), note ? interWidth(note, 12, 600) : 0);
    return { x0: x - w / 2, y0: y, x1: x + w / 2, y1: y + titleHeight(note) };
  };
  const boxes = [box(s.left, s.leftNote, s.lx, s.ly), box(s.right, s.rightNote, s.rx, s.ry)].filter((b) => b.x1 > b.x0);
  // (the switch under the titles' row stands in the keep-out too: no station's name stands over it)
  if (s.cx !== undefined && s.cy !== undefined && boxes.length) boxes.push({ x0: s.cx - SWITCH_W / 2, y0: s.cy, x1: s.cx + SWITCH_W / 2, y1: s.cy + SWITCH_H });
  return boxes;
}

/** Where the switch of the turn by hand stands (CSS px: its middle across, its top): at the cut, level with the two titles when the room between them holds it, else just under them.
 *  (7 Dec: it stood at the foot of the room, under the slide's dock and crowded against the screen's edge; the cut's top is clear on every slide, between the two figures' tops.) */
export function switchPlace(s: Omit<NameUi, 'on'>, cutX: number, roomTop: number): { cx: number; cy: number } {
  const w = (t: string, note: string | undefined) => Math.max(interWidth(t, 13, 600), note ? interWidth(note, 12, 600) : 0);
  const gap = (s.rx - w(s.right, s.rightNote) / 2) - (s.lx + w(s.left, s.leftNote) / 2);
  const top = Math.min(s.ly, s.ry), h = Math.max(titleHeight(s.leftNote), titleHeight(s.rightNote));
  if (gap >= SWITCH_W + 2 * SWITCH_GAP) return { cx: cutX, cy: Math.max(roomTop + NAME_EDGE, top + h / 2 - SWITCH_H / 2) };
  return { cx: cutX, cy: top + h + 2 };
}

/** Where a half's title stands (CSS px: its middle across, its top): over its own figure, its foot a gap above the higher of the frame's top and the top of what is drawn, never above the room.
 *  Root cause of "Chronic PVT" and "Months later" floating beside the right atrium (7 Dec, the owner's capture of Meso-Rex 8): the title stood on the shot's
 *  frame top alone, which holds the slide's SUBJECT (the portal and splenic veins), while the figure drawn round it reaches well above that. */
export function nameOver(shot: Shot, room: Room, viewportW: number, viewportH: number, height = NAME_LINE): { x: number; y: number } {
  const top = Math.min(frameTop(shot, room, viewportW, viewportH), figureTop(shot, room, viewportW, viewportH));
  return { x: room.x + room.w / 2, y: Math.max(room.y + NAME_EDGE, top - NAME_GAP - height) };
}
