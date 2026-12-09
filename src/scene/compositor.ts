// THE COMPOSITOR: the one place that says how the figure is put together on screen (GFX-01 and GFX-11 of the 2 Dec graphics review).
//
// The figure is a 2D layer stack drawn on a depth renderer. Two passes over a cleared depth (scene/parts/render.ts): the organs (camera layer 0), then the vessels over them (VESSEL_LAYER),
// so no organ's relief can ever hide a vessel. Everything that decides who is over whom inside a pass was, until now, a number written where it was used: 51 `renderOrder` assignments and five
// stencil bits chosen by comment (bit 4 had two owners). This file owns all three tables, and tests/compositor.test.ts pins them:
//   1. PASSES: the passes, in the order they are drawn, with the camera layer each draws and what is cleared before it.
//   2. STENCIL: every stencil bit, its owner, and the passes it is written or read in. No two owners share a bit (not even in different passes: the stencil is not cleared between them while the
//      depth of field is on, so a shared bit would leak from one pass into the next, GFX-11). The lint rule `stencil-bit-literal` stops a bit being written as a bare number anywhere else.
//   3. ORDER: the draw order inside a pass, as named bands. The lint rule `render-order-literal` stops a bare number being assigned to a `renderOrder` anywhere else.
//   4. The camera layers (every one numbered here: tests/camera-layers.test.ts holds them all different) and the OCCLUSION table: which vessels and organs the figure draws behind which organ, as
//      data (what the vessels' veil copy, the organ veil and the focus reveal all read).
// What this file does NOT own: the line pass (scene/outline/).
import { Scene, type Camera, type Material, type Object3D, type WebGLRenderer } from 'three';

// ---- the camera layers and the per-layer render lists (was scene/layers.ts) ----------------------------------------------------------------------------------------------
// The camera layers of the two passes the scene draws (scene.ts render): layer 0 the organs and the body, then, over the cleared depth, VESSEL_LAYER: the vessels
// and everything in them (the catheters, the
// stents, the Tests devices, the varices). A device left on layer 0 is drawn BEFORE the vessels and the vessels, drawing after it, cover it (a catheter "behind" its vein, a stent with no mesh in it).

// ONE REGISTRY, ONE NUMBER PER LAYER (owner, 26 Nov: "when I click on the tips, the whole figure is glowing").
// ROOT CAUSE: the vessels' glow mask pass and the organ veil's map each took layer 3 (and the organs' glow mask and the veil's
// "behind" mask each took 4), so every organ's fill, which sits on the veil's layers, was drawn into the glow's mask
// the moment any vessel was lit: every organ got a halo. Every camera layer is made here and nowhere else,
// and tests/camera-layers.test.ts holds them all different.
export const VESSEL_LAYER = 1;
/** The camera layer nothing is drawn from: the cava's solid mesh, kept only to be picked. */
export const FAINT_ONLY_LAYER = 2;
/** Puts an object and everything under it on the vessels' pass. Call it for whatever is added after the scene was built (a catheter made when its procedure first plays). */
export function inVesselPass<T extends Object3D>(o: T): T { o.traverse((c) => c.layers.set(VESSEL_LAYER)); return o; }

/** The organ veil's camera layers (organ-veil/): the organs' fills (and the gut's depth pass) are ALSO drawn into a map half the figure's size, which the vessels
 *  read to know what lies in front of them; the organs that let others show through
 *  them (kidney, spleen, caudate: the ones behind) are drawn flat into a mask. Nothing else is on these layers, and no pass of the figure draws them. */
export const ORGAN_MAP_LAYER = 3;
export const ORGAN_BACK_LAYER = 4;

/** The camera layer the vessels' glow mask pass draws (the vessels' glow meshes live on it and nowhere else; the figure's own passes never draw it). */
export const GLOW_LAYER = 5;
/** The camera layer of a tapped or pinned ORGAN's glow mask (organs/glow-mask.ts): its own pass and textures, so the vessels' glow and the organs' never paint each other's. */
export const ORGAN_GLOW_LAYER = 6;

/** Every named camera layer (the figure's own, layer 0, is the default and is not listed): all different, so a pass that draws one can never draw another's objects. */
export const CAMERA_LAYERS = { VESSEL_LAYER, FAINT_ONLY_LAYER, ORGAN_MAP_LAYER, ORGAN_BACK_LAYER, GLOW_LAYER, ORGAN_GLOW_LAYER } as const;

// Per-layer render lists (GFX-12, review of 2 Dec 2026). The figure's mask passes (the organ veil's map and back mask, the organ glow's mask, the vessels' glow mask) each
// draw a handful of meshes on a camera layer
// of their own, but `gl.render(scene, camera)` walks the whole graph (about 1,100 objects) to find them, and so did the veil's cache key: six walks a frame for a few dozen meshes.
//
// `LayerIndex` lists, once, the renderable objects on the mask layers (the figure's own passes, layers 0 and 1, draw nearly everything and keep walking the scene), and is
// rebuilt only when the graph's shape
// changes: every object it has seen tells its parent's `childadded` / `childremoved` events here. `LayerPass` draws such a list: a holder scene whose `children` array is
// filled with the list's objects (not
// `add`ed: they keep their parents, so their world matrices stay what the scene's own update made them) and handed to `gl.render`. An object whose ancestor is hidden is
// left out, as the walk would leave it.
// A camera layer enabled or disabled on an object AFTER the index has seen it is noticed too: the index keeps the layer mask each renderable had when it was listed and compares them
// (an integer each, about 1,100 of them) at every ask, so a change rebuilds the lists on that ask; three's `Layers` has no event to hook, so a compare is the way
// (tests/layer-index.test.ts holds the index equal to a full walk across the scene's states, layer changes included).
/** The camera layers the index lists: the ones only a mask pass draws. */
export const MASK_LAYERS: readonly number[] = [ORGAN_MAP_LAYER, ORGAN_BACK_LAYER, GLOW_LAYER, ORGAN_GLOW_LAYER];
const MASK_BITS = MASK_LAYERS.reduce((m, l) => m | (1 << l), 0);

interface Renderable extends Object3D { isMesh?: boolean; isLine?: boolean; isPoints?: boolean; isSprite?: boolean }
const renderable = (o: Object3D): boolean => { const r = o as Renderable; return !!(r.isMesh || r.isLine || r.isPoints || r.isSprite); };

/** True when `o` and every ancestor are visible: what `traverseVisible` and the renderer's walk require of an object. */
export function visibleChain(o: Object3D): boolean {
  for (let p: Object3D | null = o; p; p = p.parent) if (!p.visible) return false;
  return true;
}

export class LayerIndex {
  private all: Renderable[] = [];
  /** Every renderable of the graph and the layer mask it had when the lists were built: a mask that differs now means a layer was changed since. */
  private seen: Renderable[] = [];
  private seenMasks: number[] = [];
  private byMask = new Map<number, Renderable[]>();
  private stale = true;
  private readonly watched = new WeakSet<Object3D>();
  /** How many times the graph was walked to build the lists (tests, ?perf): a still scene is walked once. */
  builds = 0;
  private readonly dirty = (): void => { this.stale = true; };

  private readonly root: Object3D;
  constructor(root: Object3D) { this.root = root; }

  private rebuild(): void {
    this.builds++;
    this.all = []; this.byMask.clear(); this.seen = []; this.seenMasks = [];
    this.root.traverse((o) => {
      if (renderable(o)) { this.seen.push(o as Renderable); this.seenMasks.push(o.layers.mask); }
      if (!this.watched.has(o)) { this.watched.add(o); o.addEventListener('childadded', this.dirty); o.addEventListener('childremoved', this.dirty); }
      if ((o.layers.mask & MASK_BITS) !== 0 && renderable(o)) this.all.push(o as Renderable);
    });
    this.stale = false;
  }

  /** True when some renderable's layer mask is not what it was when the lists were built (a layer enabled or disabled since). */
  private layersMoved(): boolean {
    const seen = this.seen, masks = this.seenMasks;
    for (let i = 0; i < seen.length; i++) if (seen[i]!.layers.mask !== masks[i]) return true;
    return false;
  }

  /** The renderable objects on any layer of `mask` (a mask of the mask layers), in the walk's order, visible or not: the caller keeps what `visibleChain` allows. */
  forMask(mask: number): readonly Object3D[] {
    if (!this.stale) this.stale = this.layersMoved();
    if (this.stale) this.rebuild();
    let l = this.byMask.get(mask);
    if (!l) { l = this.all.filter((o) => (o.layers.mask & mask) !== 0); this.byMask.set(mask, l); }
    return l;
  }
}

/** Draws a layer's list from a holder scene (see the file's head): the holder's `background` and `overrideMaterial` are the pass's own. */
export class LayerPass {
  private readonly holder = new Scene();
  private readonly index: LayerIndex;
  constructor(index: LayerIndex) {
    this.index = index;
    this.holder.matrixWorldAutoUpdate = false;   // (the objects' matrices are the scene's: the caller updated it)
    this.holder.matrixAutoUpdate = false;
  }

  /** The objects `render` would draw for a camera on `mask`'s layers (tests). */
  listFor(mask: number): Object3D[] { return this.index.forMask(mask).filter(visibleChain); }

  render(gl: Pick<WebGLRenderer, 'render'>, cam: Camera, mask: number, override: Material | null = null): void {
    const kids = this.holder.children as Object3D[];
    kids.length = 0;
    for (const o of this.index.forMask(mask)) if (visibleChain(o)) kids.push(o);
    this.holder.overrideMaterial = override;
    try { gl.render(this.holder, cam); } finally { kids.length = 0; this.holder.overrideMaterial = null; }
  }
}

/** The index and pass of a scene, made the first time they are asked for. */
const lists = new WeakMap<Object3D, { index: LayerIndex; pass: LayerPass }>();
export function layerListsOf(scene: Object3D): { index: LayerIndex; pass: LayerPass } {
  let l = lists.get(scene);
  if (!l) { const index = new LayerIndex(scene); l = { index, pass: new LayerPass(index) }; lists.set(scene, l); }
  return l;
}

/** The figure's passes in drawing order. `layer` is the camera layer the pass draws. `clear` says what is cleared before it, `unlessDof` that the depth
 *  of field keeps the first pass's depth for the second. */
export const PASSES = {
  organs: { layer: 0, clear: 'colour, depth and stencil', unlessDof: false },
  vessels: { layer: VESSEL_LAYER, clear: 'depth and stencil', unlessDof: true },
} as const;
export type PassName = keyof typeof PASSES;

/** The stencil bits (the buffer has 8). Each is written by exactly one owner; `passes` are the passes it is written and read in. */
export const STENCIL = {
  /** The micro parts' ink (the strands, the lobule's vessels): a pixel takes the line once, so strands crossing each other and their vein show one outline round the union (micro3d/cel.ts). */
  MICRO_INK: 1,
  /** The gut is one see-through surface: each gut fill marks the pixels it drew and a later gut fill leaves a marked pixel alone (organs/layer.ts GUT_RENDER). */
  GUT_FILL: 2,
  /** The caudate lobe's fill marks its pixels so its ink draws only where the fill is not (organs/layer.ts). */
  CAUDATE: 4,
  /** The focus reveal: the occluder's silhouette, cleared where the hidden organ draws (organs/layer.ts buildFocusReveal). */
  REVEAL: 8,
  /** An opaque vessel surface (tubes, the cava veil, junction skins): the crossing shadow draws only where it is set (vessels/cel-ink.ts). Was bit 4, the caudate's: GFX-11. */
  VESSEL: 16,
} as const;
export type StencilOwner = keyof typeof STENCIL;

/** Who writes each bit and in which pass: the table the test reads. A new use of the stencil adds a row here, with a new bit. */
export const STENCIL_USERS: ReadonlyArray<{ owner: StencilOwner; passes: readonly PassName[]; what: string }> = [
  { owner: 'MICRO_INK', passes: ['organs'], what: 'micro parts: one line per pixel' },
  { owner: 'GUT_FILL', passes: ['organs'], what: 'the gut: one fill per pixel' },
  { owner: 'CAUDATE', passes: ['organs'], what: 'the caudate lobe: ink only outside its fill' },
  { owner: 'REVEAL', passes: ['organs'], what: 'the focus reveal: the occluder\'s silhouette' },
  { owner: 'VESSEL', passes: ['vessels'], what: 'vessel surfaces: where the crossing shadow may fall' },
];

/** The draw order (three.js `renderOrder`, ascending) of everything the figure draws, by band.
 *  Inside the organs' pass: the lobule's own space (before every organ: it is the organ's inside while diving), the flank and the ascites' back shell,
 *  the organs two slots each (fill, then its line), the gut's slots (a depth pass, the fills, the seat, the lines), the ascites pool over every organ,
 *  then the glows and marks. Inside the vessels' pass: the tubes (0), their veil copy (2), the crossing shadow (3), the thread (4), the glow (30),
 *  the devices (1000 and on). */
export const ORDER = {
  // the lobule's own space (micro3d/lobule3d.ts), in the organs' pass before every organ
  lobuleGround: -6, lobuleCells: -5, lobuleField: -3, lobuleCellPlate: -2.5, lobuleMarks: -2, lobuleLines: -1.9, bile: -1.8, lymph: -1.7, lobuleVessels: -1, lobuleScar: 0, lobuleUnit: 0.5,
  /** The lymph weeping (lobule/dew.ts): its faint wash over the cells and under every vessel and the marks; its dew over every tube and the unit's outline, as the
   *  approved mock laid it over the whole frame (lymph-dew.md); its big drops' trails just under the dew. */
  lobuleWash: -2.45, lobuleDewTrail: 0.55, lobuleDew: 0.6,
  // the disease layer under the organs
  flank: -1, shellBack: -0.5,
  /** Organs: slot `2 * rank` for the fill and `2 * rank + 1` for the line (organOrder). The gut has its own table below. */
  organStep: 2,
  /** The ascites pool: after every organ and its line (organs run to `2 * 9 + 1`). */
  pool: 19,
  /** The liver's weeping (disease/weep.ts): the faint glow along its lower edge after the liver's fill and seat and before its line (the edge stays one crisp line over it);
   *  the runners' wet trails, then the dew and the drops, after the gut's lines (the drops run down over the bowel below the liver, as in the mock) and before the pool. The
   *  vessels' pass comes later, so a vessel crossing the edge lies over them (lymph-dew.md). */
  liverWeepGlow: 10.7, liverWeepTrail: 15.8, liverWeep: 15.85,
  /** The sinusoid's Kupffer cell and its nucleus (blended, writing depth), and its basement membrane / marks. */
  kupffer: 10, kupfferNucleus: 11, sinusoidFocus: 20, lobuleMark: 1,
  // the vessels' pass (vessels/vessel-object.ts, skin-object.ts, suture.ts)
  vesselTube: 0, vesselVeil: 2, crossingShadow: 3, thread: 4,
  /** A pinned or picked thing's highlight and the map's dots. */
  highlight: 20, mapDots: 20,
  /** The vessels' and the resistors' glow draws. */
  glow: 30,
  /** The Circuit's tubes and dots, the embolisation marks and the scope's ring. */
  marks: 60,
  /** The Circuit's plate, under its tubes. */
  mapPlate: -2,
  /** Tests devices (devices/device-object.ts): every device is after every vessel. */
  device: 1000, deviceGlow: 1001, shuntGuide: 1100,
  /** The inspector's markers (parts/inspect.ts): the last slot before the devices. */
  inspector: 999,
} as const;

/** The organs' drawing order, back to front, as the approved mock sorts it in the front view: the heart and its atrium, the left kidney and the spleen,
 *  the caudate lobe on the liver's back first (so the
 *  liver's wash lies over it), then the liver, then the gut as one surface (the stomach, the duodenum's funnel, the small bowel, the colon). An organ's rank is its place in this list. */
export const ORGAN_ORDER = ['heart', 'heart-ra', 'kidney-l', 'spleen', 'caudate', 'liver', 'stomach', 'duodenum', 'bowel', 'colon'];

/** The organ layer's slot for an organ of rank `rank` in the drawing order (back to front): its fill is `organOrder(rank)`, its line `organOrder(rank) +
 *  1`, its seat or shadow half a slot after the fill. */
export const organOrder = (rank: number): number => ORDER.organStep * rank;

/** The gut's slots (organs/layer.ts GUT_RENDER): a depth pass of every part first (`pre`, each pixel keeps only the nearest wall), then the fills (the
 *  tubes first), the stomach's seat, then every line. */
export const GUT_RENDER: Readonly<Record<string, { fill: number; ink: number; pre?: number; seat?: number }>> =
  { duodenum: { pre: 14, fill: 14.4, ink: 15.4 }, bowel: { pre: 14.05, fill: 14.5, ink: 15.5 }, colon: { pre: 14.1, fill: 14.6, ink: 15.6 }, stomach: { pre: 14.15, fill: 14.7, seat: 15, ink: 15.7 } };

/** The skin copies of a junction (vessels/skin/skin-object.ts): the front copy, the one under the organs, and the veil copy; and their camera layers. */
export const SKIN_COPY_ORDER = [ORDER.vesselTube, ORDER.vesselTube, ORDER.vesselVeil] as const;
export const SKIN_COPY_LAYER = [VESSEL_LAYER, 0, VESSEL_LAYER] as const;

// ---- the occlusion table (was scene/occlusion.ts) -------------------------------------------------------------------------------------------------------------------------
// THE OCCLUSION TABLE (GFX-01, 2 Dec graphics review): which thing the figure draws BEHIND which organ, as data, in one place.
//
// The figure keeps the 2D picture's rule that vessels are drawn over the organs (two passes over a cleared depth, scene/compositor.ts). Where the 2D picture drew a thing BEHIND an organ, 3D
// restores it by authored special cases: the vessels' veil copy (vessels/vessel-object.ts setBehindOrgans), the organ veil (organ-veil/: an organ in front pales what lies behind it, and lets
// the organs behind show through) and the focus reveal (focus-reveal/: the liver's tip fades where the GE junction lies behind it). Each of those used
// to hold its own list. They all read this table:
//   - the veil copies and the cava rule: `vesselsBehind()` (anatomy/source.ts BACK_EDGES is derived from it) and `sinksBehind()`,
//   - the organ veil: `organsBehind()` and `organsInFront()` (organ-veil/config.ts),
//   - the focus reveal: `occludersOf(focus)` and `shownBy(focus)` (focus-reveal/config.ts).
// `occlusionWords()` writes every row as a sentence ("IVC: behind every organ in the body view, by the table"), so Mohammad can check the figure against the table without reading code.
//
// A row with `sink: true` is a vessel the
// veil must treat as BEHIND the organ it passes under wherever an organ covers it on screen, whatever the depth says: the cava lies in front of the small bowel's mesh in depth, so the depth
// test alone left it as a solid pale band over the bowel (GFX-01, SEEN on every Anatomy capture). The strength, the zoom and the fade are still the organ veil's own (organ-veil/config.ts).
//
// What a row's `views` means: the figure views where the relation is drawn at all (`body`: the Anatomy figure; the Circuit's plate and the dive have no organs in front). Nothing switches on the
// view's name at run time (that was the dive's flicker, render.ts): the veil and the reveal follow the organs' own fade, so a row says where it is TRUE, not when it is applied.
// Pure data, no GPU: tests/occlusion.test.ts holds it.

export type OcclusionView = 'body' | 'circuit' | 'lobule' | 'sinusoid';

export interface OcclusionRow {
  /** A short id (the tests and the words name it). */
  id: string;
  /** What is behind: `vessel` rows name vessel hosts (engine edge ids: every piece of a split vein comes with its host); `organ` rows name organ ids (organs/layer.ts ORGAN_ORDER); `device` rows
   *  name a device (`endoscope`) and `behind` the organs it lies INSIDE (the device is drawn over their walls, and `opens` says what that opens up). */
  kind: 'vessel' | 'organ' | 'device';
  ids: readonly string[];
  /** The organs it passes behind. */
  behind: readonly string[];
  views: readonly OcclusionView[];
  /** A vessel the veil must treat as behind wherever an organ covers it on screen (the cava): see the file's header. */
  sink?: boolean;
  /** An organ row that is also a focus: while the camera frames the focus, the organs it is behind fade round it (focus-reveal/config.ts FOCI). */
  focus?: string;
  /** A device row only: the focus (focus-reveal/config.ts FOCI id) that is framed while the device is on that organ, so the organ hiding it fades round it. */
  opens?: string;
  /** In words: why. */
  why: string;
}

/** Every organ the Anatomy figure draws: the 2D picture's "behind the organs" meant all of them. */
export const EVERY_ORGAN: readonly string[] = ORGAN_ORDER;

/** The organs the others let show through (the organ veil's first pass; Mohammad 25 Nov: kidney, spleen and caudate first) lie behind these. */
const IN_FRONT = ['liver', 'stomach', 'duodenum', 'bowel', 'colon'];

export const OCCLUSION: readonly OcclusionRow[] = [
  { id: 'cava', kind: 'vessel', ids: ['IVC_IS', 'ILI_IVC', 'IVCS_RA'], behind: EVERY_ORGAN, views: ['body'], sink: true,
    why: 'the inferior vena cava lies behind the liver, the duodenum, the bowel and the colon: in the 2D figure it is drawn behind the organs' },
  { id: 'upper-veins', kind: 'vessel', ids: ['SVC_RA', 'V_UP'], behind: EVERY_ORGAN, views: ['body'],
    why: 'the superior vena cava and the upper veins are drawn behind the organs, as the 2D figure draws them' },
  { id: 'collaterals', kind: 'vessel', ids: ['C7', 'C9'], behind: EVERY_ORGAN, views: ['body'],
    why: 'the ascending lumbar and the paravertebral collaterals run behind the organs, as the 2D figure draws them' },
  { id: 'organs-behind', kind: 'organ', ids: ['kidney-l', 'spleen', 'caudate'], behind: IN_FRONT, views: ['body'],
    why: 'the organs in front let these show through them, elegantly, as the zoom nears (organ veil)' },
  { id: 'gej-behind-liver', kind: 'organ', ids: ['stomach'], behind: ['liver'], views: ['body'], focus: 'gej',
    why: 'the GE junction and the stomach\'s cardia lie behind the liver\'s left lobe: the lobe fades where the camera frames them (focus reveal)' },
  { id: 'scope-in-stomach', kind: 'device', ids: ['endoscope'], behind: ['stomach'], views: ['body'], opens: 'gej',
    why: 'on the Stomach site the scope lies inside the stomach, its shaft passing the cardia behind the liver\'s left lobe: '
      + 'it is drawn over the stomach\'s wall, and the lobe fades round the junction so the scope\'s way in reads' },
];

const uniq = (xs: readonly string[]): string[] => [...new Set(xs)];
const rowsOf = (kind: OcclusionRow['kind']): OcclusionRow[] => OCCLUSION.filter((r) => r.kind === kind);

/** The vessel hosts the figure draws behind the organs (they get a veil copy). */
export const vesselsBehind = (): string[] => uniq(rowsOf('vessel').flatMap((r) => r.ids));
/** The vessel hosts the veil treats as behind whatever the depth says (the cava). */
export const sinksBehind = (): string[] => uniq(rowsOf('vessel').filter((r) => r.sink).flatMap((r) => r.ids));
/** The organs the others let show through, and the organs that let them. */
export const organsBehind = (): string[] => uniq(rowsOf('organ').filter((r) => !r.focus).flatMap((r) => r.ids));
export const organsInFront = (): string[] => IN_FRONT.filter((id) => rowsOf('organ').some((r) => !r.focus && r.behind.includes(id)));
/** The organs that hide a focus, and the organs shown under them while it is looked at. */
export const occludersOf = (focus: string): string[] => uniq(OCCLUSION.filter((r) => r.focus === focus).flatMap((r) => r.behind));
export const shownBy = (focus: string): string[] => uniq(OCCLUSION.filter((r) => r.focus === focus).flatMap((r) => r.ids));
/** The foci a device being on its organ frames (a device row's `opens`): the endoscope on the Stomach site opens the GE junction. */
export const opensOf = (device: string): string[] => uniq(OCCLUSION.filter((r) => r.kind === 'device' && r.ids.includes(device) && r.opens).map((r) => r.opens!));

/** Whether `vesselId` (a host or a piece, `IVC_IS_1`) is a vessel the veil sinks. A piece belongs to its host: the engine's junction table names them `<host>_<n>`. */
export function sinks(vesselId: string, hosts: readonly string[] = sinksBehind()): boolean {
  return hosts.some((h) => vesselId === h || (vesselId.startsWith(`${h}_`) && /^\d+$/.test(vesselId.slice(h.length + 1))));
}

const plain = (ids: readonly string[]): string => ids.join(', ');
/** Every row as a sentence a physician can check: "Cava (IVC_IS, ILI_IVC, IVCS_RA): behind every organ in the body view; the veil treats it as behind wherever an organ covers it. Why: ..." */
export function occlusionWords(): string[] {
  return OCCLUSION.map((r) => {
    const orgs = r.behind.length === EVERY_ORGAN.length && EVERY_ORGAN.every((o) => r.behind.includes(o)) ? 'every organ' : plain(r.behind);
    const views = r.views.map((v) => `${v === 'body' ? 'Anatomy' : v} view`).join(' and ');
    const what = r.kind === 'vessel' ? `${r.id} (${plain(r.ids)})` : `${plain(r.ids)}`;
    const sunk = ' The veil treats it as behind wherever an organ covers it, whatever the depth says.';
    const framed = ` While the camera frames the ${r.focus}, ${plain(r.behind)} fades round it.`;
    const inside = ` While it is on that organ the camera frames the ${r.opens}, and the organs hiding it fade round it.`;
    if (r.kind === 'device') return `${what}: inside ${orgs} in the ${views}.${inside} Why: ${r.why}.`;
    const how = r.sink ? sunk : r.focus ? framed : '';
    return `${what}: behind ${orgs} in the ${views}.${how} Why: ${r.why}.`;
  });
}
