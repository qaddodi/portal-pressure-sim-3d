// The one writer of a figure switch (audit W2). A switch has one owner: the Blood menu's five live in the scene's `useBlood` (chevrons, key chevrons, pressure values,
// potential collaterals, organ names; organ names also in the labels' `useLabels`), the lobule's three layers (zones, lymph, bile) in the shell's `figure`. The menus (ShowMenu)
// and a link or bug packet (share-apply) both write through here, so a link changes the figure exactly as the tap does, and `figureNow` (share-wire) reads the owners back.
import { useBlood, type BloodChoice } from '../../scene/blood/options.ts';
import { useLabels } from '../../scene/labels/store.ts';
import { sceneApi } from '../../scene/api.ts';
import { talkOn } from '../../state/deck.ts';
import { useShell } from './store.ts';
import { unitCam, type LobuleCam } from '../../scene/lobule/shots.ts';
import { freePlayRoom } from './view-actions.ts';
import type { UnitId } from '../../scene/lobule/geometry.ts';

export const BLOOD_SWITCHES = ['chevrons', 'keyChevrons', 'chips', 'collaterals', 'labels'] as const satisfies readonly (keyof BloodChoice)[];
export const LAYER_SWITCHES = ['zones', 'lymph', 'bile', 'neighbours', 'trichrome', 'reticulin', 'hne'] as const;
/** The stains, one on at most (trichrome.ts STAIN_KINDS). */
const STAIN_SWITCHES = ['hne', 'trichrome', 'reticulin'] as const;
export type BloodSwitch = (typeof BLOOD_SWITCHES)[number];
export type LayerSwitch = (typeof LAYER_SWITCHES)[number];
export type FigureSwitch = BloodSwitch | LayerSwitch;

export const isBloodSwitch = (k: string): k is BloodSwitch => (BLOOD_SWITCHES as readonly string[]).includes(k);
export const isLayerSwitch = (k: string): k is LayerSwitch => (LAYER_SWITCHES as readonly string[]).includes(k);

/** Turn a figure switch on or off through its owner and tell the scene (it eases: nothing pops). Returns false for a key that is no switch. */
export function setFigureSwitch(key: string, on: boolean): boolean {
  if (isBloodSwitch(key)) {
    sceneApi.setBlood({ [key]: on }, talkOn());
    if (key === 'labels') useLabels.getState().set({ organNames: on });
    return true;
  }
  if (isLayerSwitch(key)) {
    // (one stain at a time, stain.ts: turning one on turns the other off; the figure eases the shown one out before the other comes in)
    const stain = (STAIN_SWITCHES as readonly string[]).includes(key);
    const p = { ...(stain && on ? Object.fromEntries(STAIN_SWITCHES.map((s) => [s, false])) : {}), [key]: on };
    useShell.getState().setFigure(p);
    sceneApi.setLobuleLayers(p);
    return true;
  }
  return false;
}

/** Every switch as it stands now, read from its owner. */
export function figureSwitches(): Record<FigureSwitch, boolean> {
  const b = useBlood.getState(), f = useShell.getState().figure;
  return { chevrons: b.chevrons, keyChevrons: b.keyChevrons, chips: b.chips, collaterals: b.collaterals, labels: b.labels, zones: f.zones, lymph: f.lymph, bile: f.bile,
    neighbours: f.neighbours,
    trichrome: f.trichrome, reticulin: f.reticulin, hne: f.hne };
}

// The Show menu's flow arrows (owner, 1 Dec 2026, "3a"): one three-way choice over the two stored switches.
export type FlowArrows = 'off' | 'main' | 'all';
/** The two stored switches read as one choice: off, the main routes only, or every vessel. */
export const flowOf = (b: { chevrons: boolean; keyChevrons: boolean }): FlowArrows => (!b.chevrons ? 'off' : b.keyChevrons ? 'main' : 'all');
/** The choice written back through the switches' one writer (figure-switch.ts), so a link and a talk read the same two keys as before. */
export function setFlow(v: FlowArrows) {
  if (v === 'off') { setFigureSwitch('chevrons', false); return; }
  setFigureSwitch('keyChevrons', v === 'main');
  setFigureSwitch('chevrons', true);
}

/** The Lobule's stain, one pick (Mohammad, 1 Dec 2026, 3:55 PM ET: "just make it a pick between H&E, Trichrome, Reticulin"): H&E is no stain. Stored as the two switches as before
 *  (one on at most), so a link, a talk and a slide read the same keys; the figure crosses straight from one stain to the other (lobule3d.ts stepStain). */
export type StainPick = 'gross' | 'hne' | 'trichrome' | 'reticulin';
/** The words of Show > Stain (strings.generated.ts menus.stain) and the pick each sets: the menu and the stain pill read the one table. */
export const STAIN_ID: Record<string, StainPick> = { Gross: 'gross', 'H&E': 'hne', Trichrome: 'trichrome', Reticulin: 'reticulin' };
export const stainOfFigure = (f: { trichrome: boolean; reticulin?: boolean; hne?: boolean }): StainPick =>
  (f.reticulin ? 'reticulin' : f.trichrome ? 'trichrome' : f.hne ? 'hne' : 'gross');
export function setStainPick(v: StainPick): void {
  if (v === 'gross') { const p = { trichrome: false, reticulin: false, hne: false }; useShell.getState().setFigure(p); sceneApi.setLobuleLayers(p); return; }
  setFigureSwitch(v, true);
}

// ---- The stain pill's drops (owner, 2 Dec 2026: "let's implement A", the washed drop, with the net for reticulin; docs/approved/stain-pill.md): a drop of each stain before its word, a wash
// from the stain's light colour to its deep one, one highlight, a hairline edge. Gross has no stain: the empty drop. The light colours are the figure's own hexes (trichrome.ts TRI_HEX, HNE_HEX,
// RET_HEX), copied here as plain strings so the shell does not import the scene's stain module, and held to them by tests/stain-pill.test.ts, one source. The deep colours of H&E and the
// reticulin pink, and Gross's neutral, are the mock's own (mocks/stain-switcher/v3/drops.py), not in the figure.
export interface Drop { from: string; to: string; edge: string; /** fibre lines (polylines on the 100 x 100 drop), clipped to the drop */ fibres?: readonly string[]; empty?: boolean }

export const TILE_HEX = {
  hneCyto: '#EFA3C0', hneDeep: '#7B4BB3', hneNucleus: '#4A2C7A',
  triCyto: '#D27C90', triCollagen: '#4F7DB8', triDense: '#28508F',
  retCyto: '#EBB4C8', retDeep: '#E4A0BA', retFibre: '#14110F',
  grossEdge: '#7A6A5A', grossFill: '#F4EBDD',
} as const;
const H = TILE_HEX;
/** The drop's outline on a 100 x 100 square: a tip at the top over a circle of radius 31 (tangent points worked out in the mock). */
export const DROP_PATH = 'M50 5 L76.2 46.4 A31 31 0 1 1 23.8 46.4 Z';
/** The highlight: a short arc on the drop's lower left. */
export const DROP_GLOSS = 'M43.2 84.8 A20 20 0 0 1 30.3 69.5';

export const DROPS: Record<StainPick, Drop> = {
  gross: { from: H.grossFill, to: H.grossFill, edge: H.grossEdge, empty: true },
  hne: { from: H.hneCyto, to: H.hneDeep, edge: H.hneNucleus },
  trichrome: { from: H.triCyto, to: H.triCollagen, edge: H.triDense },
  // reticulin: the net of black fibres (the figure's own fibre colour) over pale pink, as the stain looks
  reticulin: { from: H.retCyto, to: H.retDeep, edge: H.retFibre, fibres: ['20,50 45,44 80,52', '20,72 50,66 80,74', '40,30 44,60 38,95', '62,30 58,60 64,95'] },
};

// ---- Show > Lobule drawn as (Mohammad, 8 Dec 2026, the lobule-definitions mocks, option A; docs/approved/lobule-units.md): one pick of the ways the lobule is drawn.
// The figure draws the unit's outline (the Classic lobule draws none in free play: today's picture) and, in the Lobule, the camera glides to centre it.
// A talk draws its own slide's unit and gives the pick back when it closes.
export function setUnitPick(u: UnitId): void {
  useShell.getState().setFigure({ unit: u });
  if (talkOn()) return;
  sceneApi.setLobuleUnit(u);
  frameLobule(unitCam(u));
}
/** In free play on the Lobule, glide the camera to `cam` framed in the figure's own room. (It framed `boxes.free`, the room a talk's cards leave: empty outside a talk, so a pick in
 *  free play moved nothing, and after a talk it framed that talk's room: his 8 Dec "when i draw lobule as portal or acinus, we should maybe recenter the camera/fit view?".) */
function frameLobule(cam: LobuleCam): void {
  if (talkOn() || useShell.getState().view !== 'lobule') return;
  const room = freePlayRoom('lobule');
  if (room.w > 0 && room.h > 0) sceneApi.showView('lobule', room, cam);
}
