// The share link on the real app: what it reads (the stores, the scene's camera) and what a link acts on (share.ts holds the rules, as the 2D share-flow.js does).
import { useShell } from './store.ts';
import { useUi } from '../ui-store.ts';
import { slideIdAt } from '../deck/slide-at.ts';
import { talkOn, talkId } from '../../state/deck.ts';
import { useEngine } from '../../engine/index.ts';
import { UI } from '../strings.generated.ts';
import { shareableId } from '../histories/meta.ts';
import { cel, sceneApi } from '../../scene/api.ts';
import { currentParams, updateParams } from '../action/params.ts';
import { selectStructure, useSelection } from '../action/selection.ts';
import { loadPatient } from '../patients/index.ts';
import { isYours, keepYours, yoursRecipe } from '../readings/yours.ts';
import { yoursRecord } from '../../engine/hales/portal/yours.js';
import { goToView } from './view-actions.ts';
import { hasShare, loadShared, readShare, shareUrl, sharedParams, SHARE_WORDS, type ShareDeps, type ShareNow, type FigureExtras } from './share.ts';
import { SHARE_SHEETS, sheetName, type Cam } from '../debug/packet/state.ts';
import { applyExtras } from './share-apply.ts';
import { figureSwitches } from './figure-switch.ts';
import { useLens } from '../../scene/lenses/store.ts';

import { clock } from '../../clock/frame.ts';
import { slideLanded, onLanded } from '../deck/landing.ts';
/** The sheet or panel a share link names (Compare, Show, the lens): the menu in the slot, else Compare's panel. */
function sharedSheet(): { sheet?: string } {
  const sh = useShell.getState(), up = sh.sheet ?? (sh.panels.compare ? 'compare' : null);
  return up && SHARE_SHEETS.includes(up) ? { sheet: up } : {};
}
/** What the figure wears beyond its view (N4): the lens when it is not the default, the label level and the figure's switches. */
function figureNow(): FigureExtras {
  const f = useShell.getState().figure, lens = useLens.getState().lens;
  const flags: Record<string, boolean> = { ...figureSwitches() };   // (each from its owner: useBlood for the Blood menu's, the shell for the lobule's layers)
  // (the lens and the lobule's unit always ride, the default too: a reader's own lens or unit must never fill in what the link left out)
  return { lens, unit: f.unit, labels: f.labelLevel, figure: flags, ...sharedSheet() };
}
/** The scenario on the screen now. The camera rides only when the hand has moved it (a view frames itself). */
export function shareNow(): ShareNow {
  const sh = useShell.getState(), hand = cel.rig.handView, orbit = Math.round(((cel.rig.orbitAngle * 180) / Math.PI) * 10) / 10;
  const moved = orbit !== 0 || hand.k !== 1 || hand.x !== 0 || hand.y !== 0;
  const deckId = talkOn() ? talkId() : null;
  return {
    preset: shareableId(useEngine.getState().presetId ?? sh.patientId), params: currentParams(), view: sh.view, sel: useSelection.getState().sel,
    cam: moved ? { orbit, k: hand.k, x: hand.x, y: hand.y } : null,
    deck: deckId ? { id: deckId, slide: useUi.getState().pos.stop + 1, slideId: slideIdAt(useUi.getState().stops, useUi.getState().pos.stop) } : null,
    fig: figureNow(), vp: { w: useUi.getState().vp.w, h: useUi.getState().vp.h },
    yours: yoursRecipe(useEngine.getState().presetId ?? sh.patientId),
  };
}
/** The address that reopens what is on the screen (2D share(): the page's own path and `#s=`; in a talk, the talk and its slide). */
export const shareLinkNow = (): string => shareUrl(shareNow(), `${location.origin}${location.pathname}`);

let camGen = 0;
/** The hand's view goes back on once the figure has landed (a view's flight would take it home again). A newer link, or 20 s, ends the wait. */
function cameraWhenLanded(cam: Cam, from?: { w: number; h: number }): void {
  // (the pan is in canvas px: scaled from the screen the link was made on to this one, so the same part of the figure is framed)
  const vp = useUi.getState().vp, sx = from && from.w > 0 ? vp.w / from.w : 1, sy = from && from.h > 0 ? vp.h / from.h : 1;
  cam = { ...cam, x: cam.x * sx, y: cam.y * sy };
  const gen = ++camGen, t0 = Date.now();
  const put = () => sceneApi.setCameraView({ orbit: (cam.orbit * Math.PI) / 180, k: cam.k, x: cam.x, y: cam.y });
  const ready = () => sceneApi.placed && !sceneApi.cameraMoving;
  const t = clock.every(() => {
    if (gen !== camGen) { clock.cancel(t); return; }
    if (ready() || Date.now() - t0 > 20000) { clock.cancel(t); put(); }
  }, 150);
}

const deps: ShareDeps = {
  loadPatient,
  // (a patient this device already holds keeps its own record, readings and all: only a new one is saved, with no readings)
  adoptYours: async (y) => {
    const r = yoursRecord(y.f, y.p, {}, 0, y.steps ?? null) as { id: string } | null;
    if (!r) return null;
    return isYours(r.id) ? r.id : (await keepYours(y.f, y.p, {}, y.steps ?? null))?.id ?? null;
  },
  currentParams,
  setParams: (params) => { updateParams(() => params, { settle: true, history: false, base: true, label: 'From the link' }); },
  view: () => useShell.getState().view,
  goToView: (v) => { goToView(v); },
  select: (sel) => selectStructure(sel),
  setCamera: cameraWhenLanded,
  say: (text, tone) => useShell.getState().say(text, tone),
  setFigure: (fig) => { applyExtras({ ...fig, sheet: undefined }); },
  // (an old link that names Blood or Layers opens the one Show menu: sheetName)
  openSheet: (sheet) => {
    const name = sheetName(sheet);
    if (!SHARE_SHEETS.includes(name)) return;
    useShell.getState().open(name as 'compare' | 'show' | 'lens');
  },
};
/** A talk's link carries the settings the learner had made (in its `#s=` code; the older `?script=&slide=#s=` too): once the slide has landed they go back on,
 *  when they differ from what the slide set. The talk keeps the patient, view and camera. */
export function applyTalkEdits(hash: string = location.hash): void {
  const s = hasShare(hash) ? readShare(hash, presetIds()) : null;
  if (!s?.params) return;
  const put = () => {
    const r = sharedParams(s.params, currentParams());
    if (JSON.stringify(r.params) !== JSON.stringify(currentParams())) deps.setParams(r.params);
  };
  if (slideLanded()) put(); else {
    // (a talk that never opens must not leave this waiting for some later one: 30 s, then it is dropped)
    const off = onLanded(() => { off(); put(); }), t = clock.after(() => { off(); }, 30000);
    void t;
  }
}
const presetIds = () => UI.presets.map((p) => p.id);

/** On load: open the address's shared scenario. True when the address carried one (read or not), so the plain deep link is not applied over it. */
export async function openSharedFromAddress(hash: string = location.hash): Promise<boolean> {
  if (!hasShare(hash)) return false;
  const s = readShare(hash, presetIds());
  if (!s) { useShell.getState().say(SHARE_WORDS.unread, 'bad'); return false; }
  await loadShared(s, deps);
  return true;
}

/** A share link pasted into the open tab (the address changes, the page does not reload) is applied as at start (2D main.js, B6). Returns the remover. */
export function watchSharedAddress(): () => void {
  let last = location.hash;
  const on = () => {
    if (!hasShare(location.hash) || location.hash === last) return;
    last = location.hash;
    const s = readShare(location.hash, presetIds());
    if (!s) { useShell.getState().say(SHARE_WORDS.unreadOpen, 'bad'); return; }
    if (talkOn()) return;   // (a talk is running: the link waits for the next load, the talk is not thrown away)
    if (s.talk) {   // (a link made in a talk opens the talk at its slide, then the learner's settings go back on, as at start)
      const t = s.talk;
      void import('./talk.ts').then((m) => { if (m.startTalk(t.id, t.slide, t.slideId ?? null)) applyTalkEdits(); });
      return;
    }
    void loadShared(s, deps);
  };
  window.addEventListener('hashchange', on);
  return () => window.removeEventListener('hashchange', on);
}
