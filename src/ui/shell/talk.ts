// Starting and leaving a talk. The talk's own UI (src/ui/DeckUi.tsx) opens its deck when it mounts; leaving takes the deck out of `useUi`: that is the whole of "a talk is on" (state/deck.ts).
// A talk is a built-in deck (src/decks/registry.ts) or one of your own (a script or an imported deck kept on this device, ui/deck/script-library.ts).
import { onWordsSize } from '../../shared/words-size.ts';
import { plateOf } from '../cards/card-window.ts';
import { talkOn } from '../../state/deck.ts';
import { setComingHome, useShell } from './store.ts';
import { useUi } from '../ui-store.ts';
import { displayLoad, loadMaths, mathsText, deckNeedsMaths } from '../type-faces.ts';
import { cel } from '../../scene/api.ts';
import { openById, cancelOpen, isAlias } from '../deck/deck-of.ts';
import { W } from '../deck/words.ts';
import type { Deck } from '../../decks/schema.ts';
import { rememberFocus } from './talk-focus.ts';
import { closeForTalk } from './talk-closes.ts';
import { cleanAddress } from './talk-history.ts';
import { captureSaved, restoreSaved, type Saved } from '../talk/deck-model.ts';
import { loadToolCard, toolCardReady } from '../talk/tool-card-load.ts';
import { loadDeckUi, deckUiReady, deckUiFailure } from './deck-ui-load.ts';
import { chunkProblem, ChunkError } from '../../boot/lazy-retry.ts';
import { coverUp, coverDown } from './curtain.ts';
import { dipIn, dipOut } from './figure-dip.ts';
import { onLanded } from '../deck/landing.ts';
import { linkShown } from '../../boot/link-shown.ts';
import { rail, OUT_DONE } from '../cards/rail.ts';
import { reduced } from '../a11y/motion.ts';
import { D_SMALL, EASE_IN } from '../motion.ts';

import { clock } from '../../clock/frame.ts';
import { mark } from '../../clock/blocks.ts';
import { holdAwakeWhileTalk } from './talk-awake.ts';

holdAwakeWhileTalk();   // (the screen stays awake while a talk is on, on this page as in the presenter's window: talk-awake.ts)
let saved: Saved | null = null;
/** The patient a closed talk still owes the person: a talk started before he is back keeps this one, never the half-restored figure. */
let owed: Saved | null = null;
/** The charts' chunk was asked for and has answered once (it is never asked for again: where it cannot be fetched the talk still opens, and a card asks again when it mounts). */
let chartsTried = false;
/** A start overtaken by a newer start, or by leaving: the older one installs nothing. Taken when a start has its talk in hand (`startTalk`), not when the cover begins:
 *  a first request still waiting on the talk's chunks must lose to a second one asked after it, whichever chunk answers last
 *  (11 Dec review: the older request resumed after the newer had begun, and its start took over). */
let startGen = 0;
let stopping = false;
const wait = (ms: number) => new Promise<void>((r) => clock.after(r, ms));
/** A wait on the network (the fonts' files), in REAL time: the audit's speed mode must not shorten it (rule `race-page-time`). */
const waitReal = (ms: number) => new Promise<void>((r) => clock.afterReal(r, ms));
/** The slides' fonts, every subset they draw from, loaded under the start's cover (fontsIn): a subset is otherwise fetched on first use and its words show in a stand-in, then swap and change size. */
const fontsIn = (deck: Deck): Promise<unknown> => {
  if (typeof document === 'undefined' || !document.fonts?.load) return Promise.resolve();
  const faces: Promise<unknown>[] = ['400 16px Inter', '600 16px Inter', displayLoad(600, '32px')].map((f) => document.fonts.load(f, 'Aāαἀ').catch(() => undefined));
  // (STIX Two Math is not in the install list: a talk with an equation has it in under the cover, so no card is measured while it loads
  // and its letters are never swapped in late; a talk with none never asks for it)
  if (deckNeedsMaths(deck)) faces.push(loadMaths(mathsText(deck)));
  return Promise.race([Promise.all(faces), waitReal(1500)]);
};

/** A talk that is not there (a mistyped link, a session whose talk was deleted): the menu opens at Present, where the talks are, and says so,
 *  as a missing patient opens Patients (4 Dec review E-12). */
export function talkMissing(): void {
  linkShown();
  useShell.getState().setMenu({ sheet: 'menu', menuTab: 'present' });
  useShell.getState().say(W.notFound);
}
/** A talk whose files would not come, in the chunk problem's words: offline it says to connect, never to reload. */
function sayTalkUnread(err: unknown): void { useShell.getState().say(chunkProblem(err, {}, 'This talk').text, 'bad'); }
/** Opens a talk at a slide (the slide number minus one: 0 is the outline), or at the slide `slideId` names where the talk still has it (a link or a restored session: 4 Dec review E-13).
 *  Returns false when there is no such talk, and then the menu opens at Present and says so. A built-in talk whose data is read
 *  when it opens (its own small chunk) opens as soon as it is in: `openById` is the one path, for the menu, the search, a link on a cold load and the debug page. */
export function startTalk(deckId: string, at = 0, slideId: string | null = null): boolean {
  // (an old id opens its new talk at the start: openById; its slide ids are the old talk's, so they name nothing)
  const named = isAlias(deckId) ? null : slideId;
  // (the start's number is taken where the talk's data is in hand and the shell begins to wait on its chunks, so a mistyped link, which opens nothing, overtakes nothing)
  const ok = openById(deckId, at, { open: (d, n) => show(d, n, named, ++startGen), fail: () => sayTalkUnread(new ChunkError('The talk was not read', false, false)) });
  if (!ok) talkMissing();
  // (everything free play has open goes, each by its own eased close, while the cover fades in: talk-closes.ts, the one table of what can be open)
  else closeForTalk();
  return ok;
}
function show(deck: Deck, at: number, slideId: string | null, mine: number): void {
  if (mine !== startGen) return;   // (a newer start, or leaving, was asked while this one waited for a chunk: it opens nothing)
  // the talk's own UI is a chunk of its own (deck-ui-load.ts; the idle ladder has usually read it in): the talk opens once it is in, so the slot mounts it in the commit that opens the deck. Out of reach after three tries, it says so in words.
  if (!deckUiReady()) {
    void loadDeckUi().then((ok) => {
      if (mine !== startGen) return;
      if (ok) show(deck, at, slideId, mine); else sayTalkUnread(deckUiFailure());
    });
    return;
  }
  // a talk's charts are their own chunk (ui/talk/ToolCard.tsx): the talk opens once they are in, so no slide's card shows before its chart can draw
  // (asked once: where they cannot be fetched the talk still opens, and a card asks again when it mounts)
  if (!toolCardReady() && !chartsTried) { void loadToolCard().then(() => { chartsTried = true; show(deck, at, slideId, mine); }); return; }
  void begin(deck, at, slideId, mine);
}
/** The start is one composed reveal (presenter-start.js start): a calm "Preparing the slides" cover fades over the screen, the projector layout, the first patient and the first slide are set
 *  up under it, and it fades away once the first slide has landed (the camera still, its cards in). */
async function begin(deck: Deck, at: number, slideId: string | null, mine: number): Promise<void> {
  if (mine !== startGen) return;
  await Promise.all([coverUp(deck.title), fontsIn(deck)]);
  if (mine !== startGen) return;
  mark('talk:cover-up');
  rememberFocus(typeof document !== 'undefined' ? document.activeElement : null, talkOn());   // (focus returns here when the talk ends: talk-focus.ts)
  if (!talkOn()) { saved = owed ?? captureSaved(); owed = null; }   // (starting another talk while one runs keeps the patient from before the first)
  cel.setView('body');
  // (the cover lifts at the first landing the new talk makes; landing.ts begins it once the talk's stops are in)
  const off = onLanded(() => { off(); if (mine === startGen) void coverDown(); linkShown(); });
  mark('talk:open-deck');
  useUi.getState().openDeck(deck, at, slideId);
  useShell.getState().setView('anatomic', true);
  mark('talk:opened');
}

/** The words' size changed while a talk is on (Settings › Text size): its slides are cut again, so it opens again where it was (registry.ts has already dropped the old cut). */
function reopen(): void {
  const s = useUi.getState(), at = s.aside?.from ?? s, deck = at.deck, st = at.stops[at.pos.stop];
  if (!deck || !talkOn()) return;
  // (a slide's later part may not be in the new cut: its first part is in both)
  const here = st?.kind === 'slide' ? st.slide.id : null, base = here?.replace(/-[2-9]$/, '');
  startTalk(deck.id, at.pos.stop, base && deck.slides.some((x) => x.id === base) ? base : here);
}
onWordsSize(reopen);

export { cleanAddress } from './talk-history.ts';

/** The ONE place a talk ends: the deck goes (a talk is on while `useUi.deck` is set, state/deck.ts), its cards' boxes with it, and the sheet over it closes. */
function closeTalk(): void { useUi.getState().openDeck(null); useShell.getState().close(); }

/** The talk is taken down at once (nothing eases here: `stopTalk` is the way a person leaves; this is what it ends with, and what a test or the debug page uses). */
export function leaveTalk(): void {
  cancelOpen();   // (a talk still being read does not open over what the person went to instead)
  startGen++; void coverDown();
  closeTalk();
  cleanAddress();
  const s = saved ?? owed, mine = startGen; saved = owed = null;
  if (s) void restoreSaved(s, () => mine === startGen);
}

/** Leaving the talk, every way (Esc, ✕, Finish, a swipe past the last), as stop() and putHealthy do: the cards and the presenter's bar fade out (D_SMALL, on the rail), then the talk is taken down
 *  and the figure dims to 22 % while the patient the person came with is put back and the view is fitted, then the dim lifts. Nothing snaps: the one path, so Esc and ✕ end a talk the way Finish does. */
export function stopTalk(): void {
  if (stopping || !talkOn()) return;
  stopping = true; cancelOpen(); const mineStop = ++startGen; void coverDown();
  void (async () => {
    try {
      const cards = [...document.querySelectorAll<HTMLElement>('.dk-card[data-card]:not([data-phase="out"])')];
      const reduce = reduced();
      for (const c of cards) {
        const plate = plateOf(c);
        rail.leave(plate ? [c, plate] : [c], { dir: 1, par: 1, reduce });
      }
      // the presenter's bar and what else floats over the talk fade with them (the cards and their glass fade, then chrome comes back in)
      // (the bar holds glass, so it never fades whole, or its frost goes flat: its face and parts fade by the attribute, deck-ui.css; the veil holds none)
      for (const b of document.querySelectorAll<HTMLElement>('.dk-bar')) b.setAttribute('data-leaving', '');
      const veils: (Animation | undefined)[] = [];
      for (const b of document.querySelectorAll<HTMLElement>('.pz-veil')) {
        // lint-ok layout-read: the veil's opacity as it stands, the fade's own start (as before)
        veils.push(b.animate?.([{ opacity: getComputedStyle(b).opacity }, { opacity: 0 }], { duration: D_SMALL, easing: EASE_IN, fill: 'forwards' }));
      }
      await wait(cards.length ? (reduce ? D_SMALL : OUT_DONE) + 40 : 0);
      if (mineStop !== startGen) {   // (a talk was asked while this one faded: it is not closed under the new one, and the fade this took on is let go; 19 Dec review E-11)
        for (const v of veils) v?.cancel();
        for (const b of document.querySelectorAll<HTMLElement>('.dk-bar')) b.removeAttribute('data-leaving');
        return;
      }
      const who = {}, s = saved;
      const dim = s ? dipIn(who) : null;   // (the dim begins with the talk's end)
      // (the bars wait for the patient and come in once, as the dim lifts: they used to come in under it with the talk's patient, then change; owner, 25 Dec, choice C)
      if (s) setComingHome(true);
      cancelOpen();
      closeTalk();
      cleanAddress();
      saved = null;
      if (s) {
        owed = s;
        const current = () => mineStop === startGen;   // (a talk asked while this puts the patient back takes the figure over: nothing more lands on it)
        await dim;
        if (current()) await restoreSaved(s, current);   // (under the dim: the patient and clock the person came with; the view's own fit follows the figure's return to free play)
        if (current()) { owed = null; await wait(260); }
        setComingHome(false);
        await dipOut(who);
      }
    } finally { stopping = false; setComingHome(false); }
  })();
}

