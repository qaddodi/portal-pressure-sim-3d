// Deep links on load, (openDeepLink): ?script=<id>&slide=<n> opens that talk at that slide, ?preset=<id> that patient in free play,
// ?home=explore|present the menu at Patients or Present. A mistyped patient never opens another: it says so and opens Patients with the link's first word in the search.
import { useShell } from './store.ts';
import { parseDeepLink, queryFromId, talkInHash, linkLanded } from './deep-link.ts';
import { readScriptLink } from '../talk/library.ts';
import { loadPatient } from '../patients/index.ts';
import { startTalk } from './talk.ts';
import { linkShown } from '../../boot/link-shown.ts';
import { movedLink } from '../deck/moved-slides.ts';
import { noPatientCalled } from './words.ts';
import { UI } from '../strings.generated.ts';
import { openSharedFromAddress, watchSharedAddress, applyTalkEdits } from './share-wire.ts';
import { savedForThisLoad, restoreFree, startSessionKeep } from '../patients/session-wire.ts';

export async function applyDeepLink(search: string): Promise<void> {
  // (the session is kept from here on, not before: what a reload brings back is read first, so a write of the fresh page never replaces it)
  // (a talk that is starting shows its picture when its first slide lands: talk.ts says so then)
  let talk = false;
  try { talk = await openFromAddress(search); } finally { linkLanded(); startSessionKeep(); if (!talk) linkShown(); }
}

async function openFromAddress(search: string): Promise<boolean> {
  watchSharedAddress();   // (a share link pasted into the open tab later is applied as at start)
  // A shared script (#script=…) adds itself to this device's library; the menu opens at Present so it shows.
  if (readScriptLink()) { useShell.getState().setMenu({ sheet: 'menu', menuTab: 'present' }); return false; }
  const l = parseDeepLink(search), sh = useShell.getState();
  // (the one link a talk makes names its talk and slide inside the #s= code, shell/share.ts; it opens as the older `?script=&slide=` form does, which a link made before 9 Dec still is)
  if (!l.script) { const t = talkInHash(location.hash); if (t) l.script = t; }
  // (a slide the talks have since moved or cut is followed to where it is taught now)
  if (l.script) l.script = movedLink(l.script);
  // A shared scenario (#s=…, shell/share.ts): the patient with its settings, view, selection and camera. A talk's link wins, as it names where to be.
  if (!l.script && await openSharedFromAddress()) { if (l.home) useShell.getState().setMenu({ sheet: 'menu', menuTab: l.home }); return false; }
  // A reload, or a tab the browser discarded and reopened, brings the tab's last session back (patients/session-store.ts):
  // the patient as it was, with its History, and the talk at the slide it was left on.
  // An address that names a patient or a talk wins, except where it names the very one the session was in:
  // the work there comes back too, and a talk's own slide, not the one in the link.
  const back = savedForThisLoad();
  if (back?.free && (!l.preset || back.free.presetId === l.preset) && (!l.script || back.talk?.id === l.script.id)) restoreFree(back.free);
  if (l.script) {
    // (a talk that is not there says so and opens nothing; a slide past the end opens the last one. The talk is read first when it is one read on opening.)
    const mine = back?.talk?.id === l.script.id ? back.talk : null;
    const slide = mine ? mine.slide : l.script.slide, slideId = mine ? mine.slideId : l.script.slideId;
    // (one that is not there opens the menu at Present and says so: talkMissing)
    const ok = startTalk(l.script.id, slide, slideId ?? null);
    applyTalkEdits();   // (the settings the link's learner had made in the talk, once the slide has landed; none when the talk was not there)
    return ok;
  }
  if (back && !l.preset && !l.home) {
    const ok = back.talk ? startTalk(back.talk.id, back.talk.slide, back.talk.slideId ?? null) : false;
    if (back.free || back.talk) return ok;
  }
  if (l.preset && back?.free?.presetId === l.preset) return false;   // (the session was in this patient: it is back, nothing to load over it)
  if (l.preset) {
    if (UI.presets.some((p) => p.id === l.preset)) { await loadPatient(l.preset); return false; }
    useShell.getState().setMenu({ sheet: 'menu', menuTab: 'patients', menuQuery: queryFromId(l.preset) });
    sh.say(noPatientCalled(l.preset));
    return false;
  }
  if (l.home) useShell.getState().setMenu({ sheet: 'menu', menuTab: l.home });
  return false;
}
