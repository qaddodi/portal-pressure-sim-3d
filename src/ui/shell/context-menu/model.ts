// The figure's right-click menu, its pure half (owner, 1 Dec: "1A, 2 yes, 4 no"; docs/approved/context-menu.md). Which rows a pointed-at thing carries, in which groups, from one
// source: the card catalogue's own verb ids (ui/action/cards.ts). A row is only ever a shortcut to a verb the card already has, so a vessel that cannot narrow shows no Narrow.
import type { ViewId } from '../views.ts';

/** What the pointer was on: a vessel, an organ, a part of the lobule, or nothing. */
export type CmKind = 'edge' | 'organ' | 'lobule' | 'empty';
export type CmRowId = 'open' | 'narrow' | 'clot' | 'shunt' | 'doppler' | 'ir' | 'lobule' | 'sinusoid' | 'copy' | 'save' | 'layers';
export interface CmRow { id: CmRowId; label: string; /** a small word at the right (Open card: "click") */ hint?: string; /** a chevron: the row goes somewhere */ chev?: boolean }
export interface CmGroup { title: string | null; rows: CmRow[] }

/** The words of the menu (the mock's, menu-mocks.png panels A, T and D). */
export const CM_WORDS = {
  open: 'Open card', openHint: 'click', narrow: 'Narrow', clot: 'Clot', shunt: 'Add shunt from here', doppler: 'Doppler', ir: 'Test in IR', lobule: 'Open the lobule', sinusoid: 'Open the sinusoid',
  copy: 'Copy figure', save: 'Save figure', layers: 'Zones, Lymph, Bile, Trichrome', blood: 'Chevrons, Pressure values, Collaterals, Organ names',
  change: 'Change', look: 'Look', go: 'Go', figure: 'Figure', layersHead: 'Layers', figureView: 'Figure view',
  views: { anatomic: 'Anatomy', circuit: 'Circuit', lobule: 'Lobule', sinusoid: 'Sinusoid' } as Record<string, string>,
} as const;

/** The vessels that run into the liver, where "Open the lobule" goes down a level from the thing pointed at:
 *  the hepatic veins, the portal branches in the hilum, the hepatic artery, the sinusoids. */
export const LIVER_VESSELS: ReadonlySet<string> = new Set(['RHV_IVC', 'MHV_IVC', 'LHV_IVC', 'PVH_R', 'PVH_L', 'A_HEP', 'A_HR', 'A_HL', 'SIN_RR', 'SIN_LL']);

export interface CmInput {
  kind: CmKind; view: ViewId | string;
  /** the ids of the verbs the card shows now (narrow, clot, shunt, doppler, ir, lobule) */ verbs: ReadonlySet<string>;
  /** the vessel's id, for a vessel */ edge?: string;
  /** a finger made it: "click" means nothing there */ touch?: boolean;
  /** a talk is up: no Layers row (the talk sets its own layers) */ talk?: boolean;
  /** the top-bar menu the empty figure's Layers row opens has words of its own */ lobuleLayers?: boolean;
}

const FIGURE: CmGroup = { title: CM_WORDS.figure, rows: [{ id: 'copy', label: CM_WORDS.copy }, { id: 'save', label: CM_WORDS.save }] };

/** The groups of the menu, in order. Open card is first, with no heading; Change, Look, Go, then Figure (always, in every lens and view). Empty groups are left out. */
export function groupsFor(i: CmInput): CmGroup[] {
  const out: CmGroup[] = [];
  const has = (v: string) => i.verbs.has(v);
  if (i.kind === 'empty') {
    if (i.talk) { out.push(FIGURE); return out; }
    out.push(FIGURE, { title: CM_WORDS.layersHead, rows: [{ id: 'layers', label: i.lobuleLayers ? CM_WORDS.layers : CM_WORDS.blood, chev: true }] });
    return out;
  }
  out.push({ title: null, rows: [{ id: 'open', label: CM_WORDS.open, hint: i.touch ? undefined : CM_WORDS.openHint }] });
  const change: CmRow[] = [];
  if (i.kind === 'edge') {
    if (has('narrow')) change.push({ id: 'narrow', label: CM_WORDS.narrow, chev: true });
    if (has('clot')) change.push({ id: 'clot', label: CM_WORDS.clot, chev: true });
    if (has('shunt')) change.push({ id: 'shunt', label: CM_WORDS.shunt });
  }
  if (change.length) out.push({ title: CM_WORDS.change, rows: change });
  if (i.kind === 'edge' && has('doppler')) out.push({ title: CM_WORDS.look, rows: [{ id: 'doppler', label: CM_WORDS.doppler }] });
  const go: CmRow[] = [];
  if (i.kind === 'edge' && has('ir')) go.push({ id: 'ir', label: CM_WORDS.ir });
  const down = i.view === 'lobule' ? i.kind === 'lobule' : i.view === 'anatomic' || i.view === 'circuit' ? (i.kind === 'edge' ? LIVER_VESSELS.has(i.edge ?? '') : has('lobule')) : false;
  if (down) go.push({ id: i.view === 'lobule' ? 'sinusoid' : 'lobule', label: i.view === 'lobule' ? CM_WORDS.sinusoid : CM_WORDS.lobule });
  if (go.length) out.push({ title: CM_WORDS.go, rows: go });
  out.push(FIGURE);
  return out;
}

/** Every row of the groups, flat, in the order the arrow keys walk them. */
export const flatRows = (g: readonly CmGroup[]): CmRow[] => g.flatMap((x) => x.rows);

/** Where a floating menu's top-left lands for a pointer at (x, y): at the pointer, moved back inside the room (left, top, right, bottom) with a margin. Pure numbers. */
export function placeFloat(x: number, y: number, w: number, h: number, room: { left: number; top: number; right: number; bottom: number }, gap = 2): { x: number; y: number; maxH: number } {
  const maxH = Math.max(0, room.bottom - room.top);
  const hh = Math.min(h, maxH);
  const px = Math.min(Math.max(room.left, x + gap), Math.max(room.left, room.right - w));
  const py = Math.min(Math.max(room.top, y + gap), Math.max(room.top, room.bottom - hh));
  return { x: px, y: py, maxH: hh < h ? hh : 0 };
}
