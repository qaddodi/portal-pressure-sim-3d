// The one writer of a figure switch (audit W2). A switch has one owner: the Blood menu's five live in the scene's `useBlood` (chevrons, key chevrons, pressure values,
// potential collaterals, organ names; organ names also in the labels' `useLabels`), the lobule's three layers (zones, lymph, bile) in the shell's `figure`. The menus (FigureMenu)
// and a link or bug packet (share-apply) both write through here, so a link changes the figure exactly as the tap does, and `figureNow` (share-wire) reads the owners back.
import { useBlood, type BloodChoice } from '../../scene/blood/options.ts';
import { useLabels } from '../../scene/labels/store.ts';
import { sceneApi } from '../../scene/api.ts';
import { talkOn } from '../../state/deck.ts';
import { useShell } from './store.ts';

export const BLOOD_SWITCHES = ['chevrons', 'keyChevrons', 'chips', 'collaterals', 'labels'] as const satisfies readonly (keyof BloodChoice)[];
export const LAYER_SWITCHES = ['zones', 'lymph', 'bile', 'trichrome', 'reticulin', 'hne'] as const;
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

// ---- The stain pill's tiles (owner, 2 Dec 2026: "Stain switcher: A", docs/approved/stain-pill.md): a tiny micrograph of each stain before its word, drawn in the stain's own hexes.
// The colours are the figure's (trichrome.ts TRI_HEX, HNE_HEX, RET_HEX): copied here as plain strings so the shell does not import the scene's stain module, and held to them by
// tests/stain-pill.test.ts, one source. Gross has no stain and no hex in the figure yet: the tan is the mock's own (mocks/stain-switcher/render.py), a placeholder.
export type TileShape =
  | { k: 'rect'; fill: string; o?: number }
  | { k: 'circle'; x: number; y: number; r: number; fill: string; o?: number }
  | { k: 'poly'; pts: string; fill: string }
  | { k: 'line'; x1: number; y1: number; x2: number; y2: number; stroke: string; w: number }
  | { k: 'ring'; x: number; y: number; r: number; stroke: string; w: number };

const circles = (pts: readonly (readonly [number, number])[], r: number, fill: string): TileShape[] => pts.map(([x, y]) => ({ k: 'circle', x, y, r, fill }));

export const TILE_HEX = {
  gross: '#B9806B', grossLight: '#C48E78', grossDark: '#AB725D',
  hneCyto: '#EFA3C0', hneCyto3: '#E58DB1', hneNucleus: '#4A2C7A',
  triCyto: '#D27C90', triCyto3: '#B44E68', triCollagen: '#4F7DB8', triDense: '#28508F', triNucleus: '#2C2850',
  retCyto: '#EBB4C8', retLumen: '#FAF0F3', retFibre: '#14110F',
} as const;
const H = TILE_HEX;

/** Each stain's tile on a 100 x 100 square (drawn by TopBar.tsx StainTile, clipped to a rounded square by the stylesheet). */
export const TILES: Record<'gross' | 'hne' | 'trichrome' | 'reticulin', readonly TileShape[]> = {
  gross: [{ k: 'rect', fill: H.gross }, { k: 'circle', x: 28, y: 30, r: 26, fill: H.grossLight }, { k: 'circle', x: 74, y: 62, r: 30, fill: H.grossDark },
    { k: 'circle', x: 40, y: 82, r: 22, fill: H.grossLight }, { k: 'circle', x: 80, y: 18, r: 18, fill: H.gross }],
  hne: [{ k: 'rect', fill: H.hneCyto }, { k: 'circle', x: 50, y: 50, r: 40, fill: H.hneCyto3, o: 0.5 },
    ...circles([[24, 28], [62, 22], [80, 56], [42, 60], [22, 78], [68, 84]], 8.5, H.hneNucleus)],
  trichrome: [{ k: 'rect', fill: H.triCyto }, { k: 'circle', x: 50, y: 50, r: 38, fill: H.triCyto3, o: 0.5 },
    { k: 'poly', pts: '-5,66 60,-5 105,-5 105,18 32,105 -5,105', fill: H.triCollagen }, { k: 'poly', pts: '-5,76 52,10 70,10 -5,96', fill: H.triDense },
    ...circles([[78, 48], [62, 72], [86, 80], [26, 20]], 7.5, H.triNucleus)],
  reticulin: [{ k: 'rect', fill: H.retCyto },
    { k: 'line', x1: -5, y1: 25, x2: 105, y2: 35, stroke: H.retFibre, w: 4.5 }, { k: 'line', x1: -5, y1: 62, x2: 105, y2: 52, stroke: H.retFibre, w: 4.5 },
    { k: 'line', x1: 30, y1: -5, x2: 40, y2: 105, stroke: H.retFibre, w: 4.5 }, { k: 'line', x1: 72, y1: -5, x2: 66, y2: 105, stroke: H.retFibre, w: 4.5 },
    { k: 'circle', x: 50, y: 44, r: 12, fill: H.retLumen }, { k: 'ring', x: 50, y: 44, r: 12, stroke: H.retFibre, w: 4.5 }],
};
