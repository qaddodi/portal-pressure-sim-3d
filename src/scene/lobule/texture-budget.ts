// What the Lobule holds on the GPU, counted from the same constants the code allocates with (graphics review GFX-04, 2 Dec 2026:
// "about 190 MB of lobule textures against the repo's own 32 MB budget").
// One table: every texture the plate shader samples, its size, its format and mips, and the views it is resident in. tests/lobule-texture-budget.test.ts sums it per view against the budget and
// against a ceiling that only goes down; the lobule's code is pinned to the table (the formats and the release), so a texture added anywhere has to be added here.
import { PLATE_PX } from './plate.ts';
import { DETAIL_PX } from './strand-detail.ts';
import { ID_N, SD_N } from './hepatocytes.ts';

/** Megabytes the way the review counts them (decimal). */
export const MB = 1e6;
/** The strands' canvas is two plates wide: the look's colours on the left, the stain's on the right (strands.ts). */
export const STRANDS_W = PLATE_PX * 2;

export type LobuleView =
  /** the camera is away from the lobule for LOBULE_RELEASE_MS: everything is let go */
  | 'away'
  /** the lobule at the fit or any view that does not need the zoom window */
  | 'fit'
  /** a station's zoom, the camera at rest: the strands and the plate are painted again for the screen (strand-detail.ts) */
  | 'zoom'
  /** a pan or a zoom inside a station's zoom: the new window crosses over the one on screen, which stays whole under it until it is whole (strand-detail-layer.ts `under`) */
  | 'pan'
  /** a look, a stain or a state change is crossfading in: the plate and the strands each have a twin */
  | 'crossfade';
export const VIEWS: readonly LobuleView[] = ['away', 'fit', 'zoom', 'pan', 'crossfade'];

export interface LobuleTexture {
  name: string; w: number; h: number;
  /** bytes a texel: 4 for RGBA8, 3 for RGB8, 2 for RG8, 1 for R8 */
  bpt: number;
  mips: boolean;
  /** the views it is resident in */
  views: readonly LobuleView[];
  /** where it is made */
  source: string;
}
/** A texture's GPU bytes: its texels at the format's size, a third more with the mip chain. */
export const textureBytes = (t: Pick<LobuleTexture, 'w' | 'h' | 'bpt' | 'mips'>): number => Math.round(t.w * t.h * t.bpt * (t.mips ? 4 / 3 : 1));

/** The textures the Lobule's plate shader samples now. */
export const LOBULE_TEXTURES: readonly LobuleTexture[] = [
  { name: 'plate', w: PLATE_PX, h: PLATE_PX, bpt: 4, mips: true, views: ['fit', 'zoom', 'pan', 'crossfade'], source: 'lobule3d.ts newPlateTexture (the worker\'s bitmap)' },
  { name: 'plate, crossing in', w: PLATE_PX, h: PLATE_PX, bpt: 4, mips: true, views: ['crossfade'], source: 'lobule3d.ts texSpare: made when a plate arrives, let go when it has crossed' },
  { name: 'strands (look and stain halves)', w: STRANDS_W, h: PLATE_PX, bpt: 4, mips: true, views: ['fit', 'zoom', 'pan', 'crossfade'], source: 'lobule3d.ts strNow' },
  { name: 'strands, crossing in', w: STRANDS_W, h: PLATE_PX, bpt: 4, mips: true, views: ['crossfade'], source: 'lobule3d.ts strNext' },
  { name: 'strand arrival times', w: PLATE_PX, h: PLATE_PX, bpt: 4, mips: false, views: ['fit', 'zoom', 'pan', 'crossfade'], source: 'lobule3d.ts installStrandTimes' },
  { name: 'zoom window, strands', w: DETAIL_PX, h: DETAIL_PX, bpt: 4, mips: false, views: ['zoom', 'pan'], source: 'strand-detail-layer.ts picture' },
  { name: 'zoom window, tissue plate', w: DETAIL_PX, h: DETAIL_PX, bpt: 4, mips: true, views: ['zoom', 'pan'], source: 'strand-detail-layer.ts picture' },
  // (audit 10 Dec: the window crossing under on a pan, and the cells, were held but not counted here)
  { name: 'zoom window under a pan, strands', w: DETAIL_PX, h: DETAIL_PX, bpt: 4, mips: false, views: ['pan'], source: 'strand-detail-layer.ts under' },
  { name: 'zoom window under a pan, tissue plate', w: DETAIL_PX, h: DETAIL_PX, bpt: 4, mips: true, views: ['pan'], source: 'strand-detail-layer.ts under' },
  { name: 'cells, distance', w: SD_N, h: SD_N, bpt: 4, mips: false, views: ['fit', 'zoom', 'pan', 'crossfade'], source: 'hepatocytes.ts CellPlate uSd (released with the rasters)' },
  { name: 'cells, ids', w: ID_N * 3, h: ID_N * 4, bpt: 4, mips: false, views: ['fit', 'zoom', 'pan', 'crossfade'], source: 'hepatocytes.ts CellPlate uIds (released with the rasters)' },
];

/** What the Lobule held at 80f6f6d8, before the collagen atlas and its times were dropped (the review's table, plus the zoom window the strand fix added): the "before" of GFX-04. */
export const LOBULE_TEXTURES_BEFORE: readonly LobuleTexture[] = [
  ...LOBULE_TEXTURES.filter((t) => t.name !== 'plate, crossing in'),
  { name: 'plate, spare (kept)', w: PLATE_PX, h: PLATE_PX, bpt: 4, mips: true, views: ['fit', 'zoom', 'pan', 'crossfade'], source: 'lobule3d.ts texSpare (kept for the next crossfade)' },
  {
    name: 'collagen atlas', w: PLATE_PX * 2, h: PLATE_PX, bpt: 4, mips: true, views: ['fit', 'zoom', 'pan', 'crossfade'],
    source: 'collagen-atlas.ts (sampled, then overwritten by the strands: uStrK was always 1)',
  },
  { name: 'collagen atlas, twin', w: PLATE_PX * 2, h: PLATE_PX, bpt: 4, mips: true, views: ['crossfade'], source: 'collagen-atlas.ts' },
  {
    name: 'collagen arrival times', w: PLATE_PX, h: PLATE_PX, bpt: 4, mips: false, views: ['fit', 'zoom', 'pan', 'crossfade'],
    source: 'lobule3d.ts installTau (read by the plate and the field, both gated by growth the strands do not use: no effect)',
  },
];
/** Bytes resident in a view. */
/** `neverReleased`: nothing was let go when the camera left (the 'before': away held what the fit held). */
export function lobuleBytes(view: LobuleView, list: readonly LobuleTexture[] = LOBULE_TEXTURES, neverReleased = false): number {
  const v: LobuleView = neverReleased && view === 'away' ? 'fit' : view;
  return list.filter((t) => t.views.includes(v)).reduce((a, t) => a + textureBytes(t), 0);
}

/** The repo's own budget (docs/rebuild-options.md section 8: textures under about 32 MB), and twice that while a crossfade runs (GFX-04 acceptance). */
export const BUDGET_BYTES: Record<LobuleView, number> = { away: 0, fit: 32 * MB, zoom: 32 * MB, pan: 64 * MB, crossfade: 64 * MB };
/** What the Lobule holds today, rounded up: a ceiling that only goes down as the rasters become distance fields (GFX-03), until it meets BUDGET_BYTES.
 *  (10 Dec: these rose from 84, 146 and 152 only because the cells and a pan's second window, always held, are now counted; nothing new is held, and the away
 *  view's 17 MB of cells, held before and counted nowhere, now goes.) */
export const CEILING_BYTES: Record<LobuleView, number> = { away: 0, fit: 101 * MB, zoom: 162 * MB, pan: 224 * MB, crossfade: 168 * MB };
