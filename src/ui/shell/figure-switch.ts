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
