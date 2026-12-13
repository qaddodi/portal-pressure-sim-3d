// Viewer settings, kept in localStorage (a convenience, never needed to run): the look and the 2D app's
// Settings rows (Display: Blur effect, Figure detail, Sharp while moving, Keyboard shortcuts; Diagnostics: frame rate, frame breakdown).
import { create } from 'zustand';
import { LOOK_IDS, type LookChoice } from '../looks/looks.ts';
import { LITE_KEYS, withLite, type LiteBy, type LiteOwn } from './lite.ts';

/** Settings › Figure detail: three steps, each aimed at a rung of the screen's own ladder of pixel ratios
 *  (scene/quality.ts ratioLadder: the ratios the screen divides by a whole number, so no edge is ever resampled). What a step does therefore depends on the device: Soft is
 *  always 1x; Standard is the rung nearest 1.5x (2x on a 2x Mac or iPad, 1.5x on a 3x iPhone); Sharp is the top rung, up to 2x
 *  (the same as Standard on a 2x screen, which the sheet says). Names follow the 2D app's words (fig-detail-words.js): Standard is the default, one step below is Soft, one above Sharp. */
export const FIGURE_DETAIL = [{ name: 'Soft', aim: 'floor' }, { name: 'Standard', aim: 'default' }, { name: 'Sharp', aim: 'top' }] as const;
export const FIGURE_DETAIL_DEFAULT = 1;

export interface Settings {
  look: LookChoice;
  /** True once the viewer picked a look in Settings: until then the app follows the device (System), as the 2D app does with no saved look (looks.js: a missing pps.theme is System): dark on a dark device, light on a light one. */
  lookChosen: boolean;
  /** Blur effect: the frosted glass under cards, the pill, the strip and menus. On by default on every device, as in the 2D app; off is the solid look (html[data-noglass]). */
  blur: boolean;
  /** index into FIGURE_DETAIL */
  figureDetail: number;
  sharpMoving: boolean;
  /** Auto detail (3D only): the figure lowers its own detail below the Figure detail step while frames run slow, and brings it back when they settle (scene/detail-governor.ts). Off: the step is held. */
  autoDetail: boolean;
  /** Keyboard shortcuts: single keys on (WCAG 2.1.4). Off leaves Esc and Ctrl or Cmd with a key. */
  keys: boolean;
  showFps: boolean;
  showBreakdown: boolean;
  /** Preview pill (preview builds only): the orange "PREVIEW · commit · checks" tab at the top edge. Off by default; on shows it, and Settings › Diagnostics still says which build this is. */
  showBuildPill: boolean;
  /** Figure depth (3D only, a deliberate step beyond 2D; Settings › Figure depth). Each is its own switch so the owner can compare with 2D: see DEPTH_KEYS. */
  organDepth: boolean;
  tilt: boolean;
  /**
   * Gentle tilt on a phone or tablet that must ask before it reads its motion (iOS): whether the person turned the switch on themselves. Off by default
   * (owner, 28 Nov: "It's annoying the app keeps asking"): nothing is asked until then. Elsewhere it is not read. docs/approved/tilt-parallax.md.
   */
  tiltMotion: boolean;
  dof: boolean;
  /** Living fluid: the ascites pool's soft wall edges, climbing meniscus, slosh, pale rim and deeper amber (ascites.ts). Off: the pool as 2D draws it (hard wall edges, flat tint); the surface ripple is 2D's and stays. */
  fluidSurface: boolean;
  /** Device shadows: a soft contact shadow under every catheter, balloon tube, stent sleeve and scope, on what lies beneath it (devices/contact-shadow.ts). Off: the devices as 2D draws them, with none. */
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

const KEY = 'pps3d.settings.v1';
/** The Figure depth switches and Organ fill are saved with this version. Every Settings change saves ALL the settings, so a phone that changed its look while See-through was still the default
 *  stored 'seethrough' as if it had been chosen (20 Nov 2026: "still glass" on an iPhone while the Mac was cel). A saved figure choice older than this is dropped and the defaults apply; raise it
 *  when a default changes. */
export const FIGURE_SETTINGS_VERSION = 4;   // (4: the figure switches' defaults moved once; a save made before this carries the old defaults, so the figure switches are taken afresh once)
/** Everything this app stores on the device starts with this, so Reset everything can clear it and nothing else. */
export const STORAGE_PREFIX = 'pps3d.';
/** The "Figure depth" switches (owner, 19 Nov 2026: "Yes do all properly"): a deliberate exception to match-2D, each behind its own switch. All on by default except Free tilt (the 3D lobule and sinusoid are no longer a switch: everything is 3D, Mohammad 20 Nov 2026);. */
export const DEPTH_KEYS = ['organDepth', 'tilt', 'dof', 'fluidSurface', 'deviceShadow'] as const;
export type DepthKey = (typeof DEPTH_KEYS)[number];
export const DEPTH_DEFAULTS: Record<DepthKey, boolean> = { organDepth: true, tilt: true, dof: true, fluidSurface: true, deviceShadow: true };
export const DEFAULTS: Settings = { look: 'system', lookChosen: false, blur: true, figureDetail: FIGURE_DETAIL_DEFAULT, sharpMoving: true, autoDetail: true, keys: true, showFps: false, showBreakdown: false, showBuildPill: false, ...DEPTH_DEFAULTS, tiltMotion: false, lite: false, liteBy: null };

/** Saves that carry this word hold the person's own choice of the preview pill (Mohammad, 1 Dec: off by default); older saves held only the old default. */
const BUILD_PILL_VERSION = 1;
const bool = (v: unknown, d: boolean) => (typeof v === 'boolean' ? v : d);
export function parseSettings(raw: string | null): Settings {
  try {
    const o = raw ? JSON.parse(raw) : {};
    const fig = o.figureV === FIGURE_SETTINGS_VERSION ? o : {};
    // (an older save never chose the figure switches: the defaults; a key the app no longer has, like the retired blood streaks' `particles`, is never read, and the next save leaves it out)
    return {
      look: o.lookChosen === true && (o.look === 'system' || LOOK_IDS.includes(o.look)) ? o.look : DEFAULTS.look,
      lookChosen: o.lookChosen === true && (o.look === 'system' || LOOK_IDS.includes(o.look)),
      blur: bool(o.blur, DEFAULTS.blur),
      figureDetail: Number.isInteger(o.figureDetail) && o.figureDetail >= 0 && o.figureDetail < FIGURE_DETAIL.length ? o.figureDetail : DEFAULTS.figureDetail,
      sharpMoving: bool(o.sharpMoving, DEFAULTS.sharpMoving), autoDetail: bool(o.autoDetail, DEFAULTS.autoDetail), keys: bool(o.keys, true), showFps: bool(o.showFps, false), showBreakdown: bool(o.showBreakdown, false), showBuildPill: o.pillV === BUILD_PILL_VERSION ? bool(o.showBuildPill, DEFAULTS.showBuildPill) : DEFAULTS.showBuildPill,   // (a save from before the pill went off by default holds its old "on" only because that was the default: it is read as no choice)
      organDepth: bool(fig.organDepth, DEPTH_DEFAULTS.organDepth), tilt: bool(fig.tilt, DEPTH_DEFAULTS.tilt), dof: bool(fig.dof, DEPTH_DEFAULTS.dof), fluidSurface: bool(fig.fluidSurface, DEPTH_DEFAULTS.fluidSurface), deviceShadow: bool(fig.deviceShadow, DEPTH_DEFAULTS.deviceShadow),
      tiltMotion: bool(o.tiltMotion, false),
      lite: false, liteBy: null,   // (never read from a save: the Lite figure switch is gone, so anyone who had it saved gets the full figure; the device's own fallback lasts the visit only)
    };
  } catch { return { ...DEFAULTS }; }
}
const read = (): Settings => { try { return parseSettings(localStorage.getItem(KEY)); } catch { return parseSettings(null); } };
const pick = (s: Settings): Settings => ({ look: s.look, lookChosen: s.lookChosen, blur: s.blur, figureDetail: s.figureDetail, sharpMoving: s.sharpMoving, autoDetail: s.autoDetail, keys: s.keys, showFps: s.showFps, showBreakdown: s.showBreakdown, showBuildPill: s.showBuildPill, organDepth: s.organDepth, tilt: s.tilt, dof: s.dof, fluidSurface: s.fluidSurface, deviceShadow: s.deviceShadow, tiltMotion: s.tiltMotion, lite: false, liteBy: null });   // (lite is never saved: only the device's visit-long fallback sets it)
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
let own: LiteOwn = ownOf(initial);
const save = (s: Settings) => { try { localStorage.setItem(KEY, JSON.stringify({ ...pick(s), ...own, figureV: FIGURE_SETTINGS_VERSION, pillV: BUILD_PILL_VERSION })); } catch { /* private window: the choice lasts for this visit */ } };

/** The settings with the person's own values of the quiet switches (what a preset reads back, so Settings still shows the person's own choice while lite stands). */
export const ownSettings = (s: Settings): Settings => ({ ...s, ...own });

export const useSettings = create<Store>((set, get) => ({
  ...initial, ...withLite(own, initial.lite),
  setLook: (look) => { set({ look, lookChosen: true }); save({ ...get(), look, lookChosen: true }); },
  setBlur: (blur) => { own.blur = blur; set({ blur }); save({ ...get(), blur }); },
  set: (key, value) => {
    if (isLiteKey(key)) own[key] = value as boolean;   // (a switch chosen while lite stands is the person's: it reads on, and stays theirs when lite goes)
    set({ [key]: value } as Pick<Settings, typeof key>); save({ ...get(), [key]: value });
  },
  setMany: (patch) => {
    for (const k of Object.keys(patch)) if (isLiteKey(k)) own[k] = patch[k as keyof typeof patch] as boolean;   // (a preset's switches are the person's own, as one switch is)
    set(patch); save({ ...get(), ...patch });
  },
  setUnsaved: (patch) => set(patch),
  setLite: (on, by) => { const next = { lite: on, liteBy: by, ...withLite(own, on) }; set(next); save({ ...get(), ...next }); },
  reset: () => { const d = parseSettings(null); own = ownOf(d); set({ ...d, ...withLite(own, d.lite) }); save(d); },
}));

/** Blur off is the page's solid look: html[data-noglass] (the stylesheet draws no glass under it). Written before anything paints, then on every change. */
export function applyGlass(on: boolean, root: HTMLElement = document.documentElement): void {
  if (on) root.removeAttribute('data-noglass'); else root.setAttribute('data-noglass', '');
}
