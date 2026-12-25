// The share link on the real app: what it reads (the stores, the scene's camera) and what a link acts on (share.ts holds the rules, as the share-flow.js does).
import type { Params } from '../../shared/params-type.ts';
import { useShell } from './store.ts';
import { useUi } from '../ui-store.ts';
import { slideIdAt } from '../deck/slide-at.ts';
import { movedLink } from '../deck/moved-slides.ts';
import { talkOn, talkId } from '../../state/deck.ts';
import { latest, useEngine } from '../../engine/index.ts';
import { UI } from '../strings.generated.ts';
import { historyOf, shareableId } from '../histories/meta.ts';
import { timeline } from '../timeline/index.ts';
import { cel, sceneApi } from '../../scene/api.ts';
import { currentParams, updateParams } from '../action/params.ts';
import { selectStructure, useSelection } from '../action/selection.ts';
import { loadPatient } from '../patients/index.ts';
import { adoptShared, yoursRecipe } from '../readings/yours.ts';
import { beginNavigation } from '../patients/switching.ts';
import { goToView } from './view-actions.ts';
import { hasShare, loadShared, readShare, shareUrl, sharedParams, SHARE_WORDS, type ShareDeps, type ShareNow, type FigureExtras, type Shared, bindTalkEdits, addressWatcher } from './share.ts';
import { courseOf } from './share.ts';
import { SHARE_SHEETS, sheetName, type Cam } from './share-state.ts';
import { applyExtras } from './share-apply.ts';
import { figureSwitches } from './figure-switch.ts';
import { useLens } from '../../scene/lenses/store.ts';

import { clock } from '../../clock/frame.ts';
import { slideLanded, onLanded, slideKey } from '../deck/landing.ts';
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
  const deckId = talkOn() ? talkId() : null, id = useEngine.getState().presetId ?? sh.patientId;
  return {
    preset: shareableId(id), course: deckId ? undefined : courseOf(historyOf(id)?.id, latest.frame?.day ?? 0, timeline.trail()),
    params: currentParams(), view: sh.view, sel: useSelection.getState().sel,
    cam: moved ? { orbit, k: hand.k, x: hand.x, y: hand.y } : null,
    deck: deckId ? { id: deckId, slide: useUi.getState().pos.stop + 1, slideId: slideIdAt(useUi.getState().stops, useUi.getState().pos.stop) } : null,
    fig: figureNow(), vp: { w: useUi.getState().vp.w, h: useUi.getState().vp.h },
    yours: yoursRecipe(id),
  };
}
/** The address that reopens what is on the screen (share(): the page's own path and `#s=`; in a talk, the talk and its slide). */
export const shareLinkNow = (): string => shareUrl(shareNow(), `${location.origin}${location.pathname}`);

let camGen = 0;
/** The hand's view goes back on once the figure has landed (a view's flight would take it home again).
 *  A newer link, a patient chosen meanwhile (`isCurrent`, patients/switching.ts), or 20 s, ends the wait. */
function cameraWhenLanded(cam: Cam, from?: { w: number; h: number }, isCurrent: () => boolean = () => true): void {
  // (the pan is in canvas px: scaled from the screen the link was made on to this one, so the same part of the figure is framed)
  const vp = useUi.getState().vp, sx = from && from.w > 0 ? vp.w / from.w : 1, sy = from && from.h > 0 ? vp.h / from.h : 1;
  cam = { ...cam, x: cam.x * sx, y: cam.y * sy };
  const gen = ++camGen, t0 = Date.now();
  const put = () => sceneApi.setCameraView({ orbit: (cam.orbit * Math.PI) / 180, k: cam.k, x: cam.x, y: cam.y });
  const ready = () => sceneApi.placed && !sceneApi.cameraMoving;
  const t = clock.every(() => {
    if (gen !== camGen || !isCurrent()) { clock.cancel(t); return; }
    if (ready() || Date.now() - t0 > 20000) { clock.cancel(t); put(); }
  }, 150);
}

const deps: ShareDeps = {
  // (a model patient is opened by their history, the page's own way: histories/open.ts)
  loadPatient: async (id, o) => (historyOf(id) ? (await import('../histories/open.ts')).openHistory(id, o) : loadPatient(id, o)),
  replay: async (course, isCurrent) => (await import('./share-replay.ts')).replayLink(course, isCurrent),
  startedAs: (params) => { timeline.startedAs(params); },
  // (a patient this device already holds keeps its own record, readings and all: only a new one is saved, with no readings, and never over a full list: readings/yours.ts adoptShared)
  adoptYours: adoptShared,
  currentParams,
  setParams: (params) => { updateParams(() => params as Params, { settle: true, history: false, base: true, label: 'From the link' }); },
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
  const params = s.params;
  const put = () => {
    const r = sharedParams(params, currentParams());
    if (JSON.stringify(r.params) !== JSON.stringify(currentParams())) deps.setParams(r.params);
  };
  // (the settings are the slide's they were made on: bound to it when the talk opens it, dropped when the learner leaves it, ends the talk or starts another, share.ts bindTalkEdits)
  bindTalkEdits({
    talkOn, talkId: () => (talkOn() ? talkId() : null), stops: () => useUi.getState().stops, slideKey, landed: slideLanded, onLanded,
    onChange: (fn) => useUi.subscribe((s, p) => { if (s.pos !== p.pos || s.stops !== p.stops || s.deck !== p.deck) fn(); }),
    after: (fn, ms) => clock.after(fn, ms), cancel: (h) => { clock.cancel(h as Parameters<typeof clock.cancel>[0]); },
  }, s.talk?.id ?? null, put);
}
const presetIds = () => UI.presets.map((p) => p.id);

// A link takes a navigation ticket when it is asked for (patients/switching.ts): a patient chosen, or another link opened, afterwards ends everything this one has still to do. Leaving the link's
// address (clearing it, going back) ends what a link has pending too, and only a link: a patient tapped in the menu is not cancelled by the address changing (12 Dec 2026 outside review, H2 and L1).
let linkGen = 0;
function linkTicket(): () => boolean {
  const nav = beginNavigation(), mine = ++linkGen;
  return () => nav() && mine === linkGen;
}
/** Open a link, and say so when it cannot be opened at all (a rejected adoption or import used to be an unhandled error): only for the link that is still the newest. */
async function openLink(s: Shared): Promise<boolean> {
  const current = linkTicket();
  try { return await loadShared(s, deps, current); }
  catch (e) { console.error(e); if (current()) useShell.getState().say(SHARE_WORDS.unreadOpen, 'bad'); return false; }
}

/** On load: open the address's shared scenario. True when the address carried one (read or not), so the plain deep link is not applied over it. */
export async function openSharedFromAddress(hash: string = location.hash): Promise<boolean> {
  if (!hasShare(hash)) return false;
  const s = readShare(hash, presetIds());
  if (!s) { useShell.getState().say(SHARE_WORDS.unread, 'bad'); return false; }
  await openLink(s);
  return true;
}

/** A share link pasted into the open tab (the address changes, the page does not reload) is applied as at start (main.js, B6). Returns the remover. */
export function watchSharedAddress(): () => void {
  const on = addressWatcher<Shared>({
    hash: () => location.hash, hasShare, talkOn, isTalk: (s) => !!s.talk, unread: () => { useShell.getState().say(SHARE_WORDS.unreadOpen, 'bad'); },
    read: (hash) => readShare(hash, presetIds()),
    left: () => { linkGen++; },   // (the address left the link: what it still had pending is dropped)
    open: (s) => { void openLink(s); },
    // (a link made in a talk opens the talk at its slide, then the learner's settings go back on, as at start)
    openTalk: (s, hash) => {
      const t = movedLink(s.talk!), current = linkTicket();
      // (the settings are read from this address, not from whatever the address is when the talk's chunk has come in)
      void import('./talk.ts').then((m) => { if (current() && m.startTalk(t.id, t.slide, t.slideId ?? null)) applyTalkEdits(hash); })
        .catch((e) => { console.error(e); if (current()) useShell.getState().say(SHARE_WORDS.unreadOpen, 'bad'); });
    },
  });
  window.addEventListener('hashchange', on);
  return () => window.removeEventListener('hashchange', on);
}
