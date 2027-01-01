// Viewer settings, kept in localStorage (a convenience, never needed to run): the look and the
// Settings rows (Display: Blur effect, Figure detail, Sharp while moving, Keyboard shortcuts; Diagnostics: frame rate, frame breakdown).
import { create } from 'zustand';
import { LOOK_IDS, type LookChoice } from '../looks/looks.ts';
import { setWordsLarge } from '../shared/words-size.ts';
import { LITE_KEYS, withLite, type LiteBy, type LiteOwn } from './lite.ts';

/** Settings › Figure detail: three steps, each aimed at a rung of the screen's own ladder of pixel ratios
 *  (scene/quality.ts ratioLadder: the ratios the screen divides by a whole number, so no edge is ever resampled). What a step does therefore depends on the device: Soft is
 *  always 1x; Standard is the rung nearest 1.5x (2x on a 2x Mac or iPad, 1.5x on a 3x iPhone); Sharp is the top rung, up to 2x
 *  (the same as Standard on a 2x screen, which the sheet says). Standard is the default, one step below is Soft, one above Sharp. */
export const FIGURE_DETAIL = [{ name: 'Soft', aim: 'floor' }, { name: 'Standard', aim: 'default' }, { name: 'Sharp', aim: 'top' }] as const;
export const FIGURE_DETAIL_DEFAULT = 1;

export const TEXT_SIZES = ['normal', 'large'] as const;
export type TextSize = (typeof TEXT_SIZES)[number];

export interface Settings {
  look: LookChoice;
  /** True once the viewer picked a look in Settings: until then the app follows the device (System; looks.js: a missing pps.theme is System): dark on a dark device, light on a light one. */
  lookChosen: boolean;
  /** Blur effect: the frosted glass under cards, the pill, the strip and menus. On by default on every device. Off is the solid look (html[data-noglass]). */
  blur: boolean;
  /** index into FIGURE_DETAIL */
  figureDetail: number;
  sharpMoving: boolean;
  /** Keyboard shortcuts: single keys on (WCAG 2.1.4). Off leaves Esc and Ctrl or Cmd with a key. */
  keys: boolean;
  /** Text size: a teaching card's words at their size, or about a fifth bigger (shared/words-size.ts). */
  textSize: TextSize;
  showFps: boolean;
  showBreakdown: boolean;
  /** Preview pill (preview builds only): the orange "PREVIEW · commit · checks" tab at the top edge. Off by default; on shows it, and Settings › Diagnostics still says which build this is. */
  showBuildPill: boolean;
  /** Teaching card on top (a talk on an iPhone or an upright iPad): the instrument card stands at the foot and tucks downward. Off: the instrument on top. */
  wordsTop: boolean;
  /** Living-donor graft: the Graft tab in Tests and the graft's orders in Treat for every patient. Off by default (1 Jan): a patient with a graft has them anyway. */
  graftTools: boolean;
  /** Figure depth (3D only, a deliberate step beyond the base figure; Settings › Figure depth). Each is its own switch so the owner can compare each with the base figure: see DEPTH_KEYS. */
  organDepth: boolean;
  tilt: boolean;
  /**
   * Gentle tilt on a phone or tablet that must ask before it reads its motion (iOS): whether the person turned the switch on themselves. Off by default
   * (owner, 28 Nov: "It's annoying the app keeps asking"): nothing is asked until then. Elsewhere it is not read. docs/approved/tilt-parallax.md.
   */
  tiltMotion: boolean;
  dof: boolean;
  /** Living fluid: the ascites pool's soft wall edges, climbing meniscus, slosh, pale rim and deeper amber (ascites.ts). Off: the plain pool (hard wall edges, flat tint); the surface ripple stays. */
  fluidSurface: boolean;
  /** Device shadows: a soft contact shadow under every catheter, balloon tube, stent sleeve and scope, on what lies beneath it (devices/contact-shadow.ts). Off: the devices with none. */
  deviceShadow: boolean;
  /**
   * Lite figure (state/lite.ts): a calmer figure for a machine that cannot run the full one. While it stands the switches in LITE_KEYS READ off here and
   * the person's own values are kept underneath (`own` below); `liteBy` says who chose it.
   */
  lite: boolean;
  liteBy: LiteBy;
}
interface Store extends Settings {
  setLook(l: LookChoice): void; setBlur(on: boolean): void;
  /** The device's own fallback (a machine with no GPU): lite for this visit. No Settings switch, and it is never saved. */
  setLite(on: boolean, by: 'device'): void;
  set<K extends keyof Settings>(key: K, value: Settings[K]): void;
  /** Several settings in one change and one save (a Figure preset writes ten). */
  setMany(patch: Partial<Settings>): void;
  /** Several settings for this visit only: nothing is saved, so the person's own saved choices are not touched (a capture page's look, the audit's presets, lite's `liteBy`). */
  setUnsaved(patch: Partial<Settings>): void;
  reset(): void;
}

const KEY = `${STORAGE_PREFIX}settings.v1`;
/** The Figure depth switches and Organ fill are saved with this version. Every Settings change saves ALL the settings, so a phone that changed its look while See-through was still the default
 *  stored 'seethrough' as if it had been chosen (20 Nov 2026: "still glass" on an iPhone while the Mac was cel). A saved figure choice older than this is dropped and the defaults apply; raise it
 *  when a default changes. */
export const FIGURE_SETTINGS_VERSION = 4;   // (4: the figure switches' defaults moved once; a save made before this carries the old defaults, so the figure switches are taken afresh once)
import { STORAGE_PREFIX } from './storage-scope.ts';
export { STORAGE_PREFIX };
/** The "Figure depth" switches (owner, 19 Nov 2026: "Yes do all properly"): each its own switch. All on by default except Free tilt (the 3D lobule and sinusoid are all 3D, Mohammad 20 Nov 2026);. */
export const DEPTH_KEYS = ['organDepth', 'tilt', 'dof', 'fluidSurface', 'deviceShadow'] as const;
export type DepthKey = (typeof DEPTH_KEYS)[number];
export const DEPTH_DEFAULTS: Record<DepthKey, boolean> = { organDepth: true, tilt: true, dof: true, fluidSurface: true, deviceShadow: true };
export const DEFAULTS: Settings = {
  look: 'system', lookChosen: false, blur: true, figureDetail: FIGURE_DETAIL_DEFAULT, sharpMoving: true, keys: true, textSize: 'normal',
  showFps: false, showBreakdown: false, showBuildPill: false, wordsTop: false, graftTools: false,
  ...DEPTH_DEFAULTS, tiltMotion: false, lite: false, liteBy: null,
};

/** Saves that carry this word hold the person's own choice of the preview pill (Mohammad, 1 Dec: off by default); older saves held only the old default. */
const BUILD_PILL_VERSION = 1;
/** A save without this word may hold a ?perf Bench's 1x as if chosen: Soft with Sharp while moving on is read as the default once (24 Dec). */
const DETAIL_VERSION = 1;
const bool = (v: unknown, d: boolean) => (typeof v === 'boolean' ? v : d);
export function parseSettings(raw: string | null): Settings {
  try {
    const o = raw ? JSON.parse(raw) : {};
    const fig = o.figureV === FIGURE_SETTINGS_VERSION ? o : {};
    const leftSoft = o.detailV !== DETAIL_VERSION && o.figureDetail === 0 && o.sharpMoving !== false;
    // (an older save never chose the figure switches: the defaults; a key the app no longer has, like the retired blood streaks' `particles`, is never read, and the next save leaves it out)
    return {
      look: o.lookChosen === true && (o.look === 'system' || LOOK_IDS.includes(o.look)) ? o.look : DEFAULTS.look,
      lookChosen: o.lookChosen === true && (o.look === 'system' || LOOK_IDS.includes(o.look)),
      blur: bool(o.blur, DEFAULTS.blur),
      figureDetail: !leftSoft && Number.isInteger(o.figureDetail) && o.figureDetail >= 0 && o.figureDetail < FIGURE_DETAIL.length ? o.figureDetail : DEFAULTS.figureDetail,
      sharpMoving: bool(o.sharpMoving, DEFAULTS.sharpMoving), keys: bool(o.keys, true), showFps: bool(o.showFps, false), showBreakdown: bool(o.showBreakdown, false),
      textSize: TEXT_SIZES.includes(o.textSize) ? o.textSize : DEFAULTS.textSize,
      // (a save from before the pill went off by default holds its old "on" only because that was the default: it is read as no choice)
      showBuildPill: o.pillV === BUILD_PILL_VERSION ? bool(o.showBuildPill, DEFAULTS.showBuildPill) : DEFAULTS.showBuildPill,
      wordsTop: bool(o.wordsTop, false), graftTools: bool(o.graftTools, false),
      organDepth: bool(fig.organDepth, DEPTH_DEFAULTS.organDepth), tilt: bool(fig.tilt, DEPTH_DEFAULTS.tilt), dof: bool(fig.dof, DEPTH_DEFAULTS.dof), fluidSurface: bool(fig.fluidSurface, DEPTH_DEFAULTS.fluidSurface), deviceShadow: bool(fig.deviceShadow, DEPTH_DEFAULTS.deviceShadow),
      tiltMotion: bool(o.tiltMotion, false),
      lite: false, liteBy: null,   // (never read from a save: the Lite figure switch is gone, so anyone who had it saved gets the full figure; the device's own fallback lasts the visit only)
    };
  } catch { return { ...DEFAULTS }; }
}
const read = (): Settings => { try { return parseSettings(localStorage.getItem(KEY)); } catch { return parseSettings(null); } };
// (lite is never saved: only the device's visit-long fallback sets it)
const pick = (s: Settings): Settings => ({
  look: s.look, lookChosen: s.lookChosen, blur: s.blur, figureDetail: s.figureDetail, sharpMoving: s.sharpMoving, keys: s.keys, textSize: s.textSize,
  showFps: s.showFps, showBreakdown: s.showBreakdown,
  showBuildPill: s.showBuildPill, wordsTop: s.wordsTop, graftTools: s.graftTools, organDepth: s.organDepth, tilt: s.tilt, dof: s.dof, fluidSurface: s.fluidSurface, deviceShadow: s.deviceShadow,
  tiltMotion: s.tiltMotion, lite: false, liteBy: null,
});
/** The person's own values of the switches lite quiets (LITE_KEYS), whatever the figure reads while lite stands. Saved in place of the quiet ones, so a reload in lite still holds them. */
const ownOf = (s: Settings): LiteOwn => Object.fromEntries(LITE_KEYS.map((k) => [k, s[k]])) as LiteOwn;
const isLiteKey = (k: string): k is (typeof LITE_KEYS)[number] => (LITE_KEYS as readonly string[]).includes(k);
/**
 * Keys a deleted feature left on a device, taken off at the first read so nothing it stored lingers (owner, 4 Dec 2026: "every single shred"): the widget cards' two
 * (2 Dec), the Circuit's remembered turn (21 Nov), the first-run hint (21 Nov) and the anatomy editor's drafts (24 Nov).
 * tests/storage-keys.test.ts fails when a key the app once wrote (tests/fixtures/storage-keys.json) is neither written now nor listed here.
 */
export const RETIRED_KEYS: readonly string[] = [
  'widgets.v1', 'widgets.readings.v1', 'circuitRot', 'hint', 'edit-shapes.v1', 'editor.draft.v1', 'editor.exported.v1', 'editor.history.v1', 'editor.view.v1',
].map((k) => `${STORAGE_PREFIX}${k}`);
const dropRetired = (): void => { try { for (const k of RETIRED_KEYS) localStorage.removeItem(k); } catch { /* no storage here: nothing was kept */ } };
dropRetired();
const initial = read();
setWordsLarge(initial.textSize === 'large');
let own: LiteOwn = ownOf(initial);
// (the saved values of what was set for this visit only: a later save writes these, not the visit's, until the person chooses that switch)
let held: Partial<Settings> = {};
const chosen = (...keys: string[]): void => { held = Object.fromEntries(Object.entries(held).filter(([k]) => !keys.includes(k))) as Partial<Settings>; };
const save = (s: Settings) => {
  const out = { ...pick(s), ...held, ...own, figureV: FIGURE_SETTINGS_VERSION, pillV: BUILD_PILL_VERSION, detailV: DETAIL_VERSION };
  try { localStorage.setItem(KEY, JSON.stringify(out)); } catch { /* private window: the choice lasts for this visit */ }
};

/** The settings with the person's own values of the quiet switches (what a preset reads back, so Settings still shows the person's own choice while lite stands). */
export const ownSettings = (s: Settings): Settings => ({ ...s, ...own });

export const useSettings = create<Store>((set, get) => ({
  ...initial, ...withLite(own, initial.lite),
  setLook: (look) => { chosen('look', 'lookChosen'); set({ look, lookChosen: true }); save({ ...get(), look, lookChosen: true }); },
  setBlur: (blur) => { chosen('blur'); own.blur = blur; set({ blur }); save({ ...get(), blur }); },
  set: (key, value) => {
    if (isLiteKey(key)) own[key] = value as boolean;   // (a switch chosen while lite stands is the person's: it reads on, and stays theirs when lite goes)
    chosen(key); set({ [key]: value } as Pick<Settings, typeof key>); save({ ...get(), [key]: value });
  },
  setMany: (patch) => {
    for (const k of Object.keys(patch)) if (isLiteKey(k)) own[k] = patch[k as keyof typeof patch] as boolean;   // (a preset's switches are the person's own, as one switch is)
    chosen(...Object.keys(patch)); set(patch); save({ ...get(), ...patch });
  },
  setUnsaved: (patch) => {
    const now = get(), before = Object.fromEntries(Object.keys(patch).map((k) => [k, now[k as keyof Settings]]));
    held = { ...before, ...held } as Partial<Settings>;
    set(patch);
  },
  setLite: (on, by) => { const next = { lite: on, liteBy: by, ...withLite(own, on) }; set(next); save({ ...get(), ...next }); },
  reset: () => { const d = parseSettings(null); own = ownOf(d); held = {}; set({ ...d, ...withLite(own, d.lite) }); save(d); },
}));

// (every path that changes a setting, a reset too, tells the cuts)
useSettings.subscribe((s) => setWordsLarge(s.textSize === 'large'));

/** Large text is html[data-words="large"]: the stylesheet sizes a teaching card's words under it. */
export function applyWordsSize(size: TextSize, root: HTMLElement = document.documentElement): void {
  if (size === 'large') root.setAttribute('data-words', 'large'); else root.removeAttribute('data-words');
}

/** Blur off is the page's solid look: html[data-noglass] (the stylesheet draws no glass under it). Written before anything paints, then on every change. */
export function applyGlass(on: boolean, root: HTMLElement = document.documentElement): void {
  if (on) root.removeAttribute('data-noglass'); else root.setAttribute('data-noglass', '');
}
