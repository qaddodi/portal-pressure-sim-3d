// The UI's own state: where the deck is, how big the screen is, which wallet card shows, the readings the cards print, and the boxes
// the cards take (the scene's camera frames the figure in `boxes.free`). The engine's store calls `setReadings` when a frame lands;
// nothing here imports the engine, and nothing in the engine imports this.

import { toolStep } from './talk/tool-step.ts';
import { lapseNext } from './deck/lapse-next.ts';
import { procStep } from './deck/proc-step.ts';
import { create } from 'zustand';
import { useSettings } from '../state/settings.ts';
import type { Deck } from '../decks/schema.ts';
import type { Rect, Viewport } from './layout/device.ts';
import { deviceClass, type DeviceClass } from './layout/device.ts';
import type { Plan } from './layout/plan.ts';
import { isSideways } from './layout/card-rules.ts';
import { publishLayout } from './layout/layout-class.ts';
import { walletStart, swap as walletSwap, resetForSlide, type WalletState } from './wallet/wallet-machine.ts';
import { first, apply, goto, samePos, isLast, type Pos, type Move, type Stop } from './deck/presenter-machine.ts';

/** The talk is on its last stop with no page left to turn: a Next from here ends the talk (presenter.js next(): `else stop()`). */
export const atEnd = (s: { stops: Stop[]; pos: Pos; page: number | 'last'; pageCount: number }): boolean =>
  s.stops.length > 0 && isLast(s.stops, s.pos) && (s.page === 'last' || s.page >= s.pageCount - 1);

/** The one place that says what Next does: a step of the talk (`'moved'`), or from the last stop with no page left `'end'` (the caller then ends the talk, cards/advance.ts `endTalk`). */
export function stepNext(ui: ReturnType<typeof useUi.getState> = useUi.getState()): 'moved' | 'end' {
  if (ui.aside && atEnd(ui)) { ui.endAside(); return 'moved'; }   // (an aside never ends the talk: it goes back to the slide it was asked on)
  if (atEnd(ui)) return 'end';
  ui.move('next');
  return 'moved';
}

/** The numbers the cards print, by tile key (the engine's fingerprint names: hvpg, whvp, co, lsm …; `key@slide` is a reading at another slide of the deck). */
export type Readings = Partial<Record<string, number | null>>;

export interface Boxes {
  words: Rect | null;
  data: Rect | null;
  strip: Rect | null;
  /** The presenter bar and, on a wide screen, the deck's title beside it: drawn over the figure, so the figure's room keeps clear of them (plan.ts) and so must every name. */
  bars: Rect[];
  /** The figure's room: the largest rectangle the cards leave free (CSS px, the camera shifts its projection into it). */
  free: Rect;
  /** The stop (slide) these boxes are the FINAL layout of: published only once every card of it is measured at its last ladder step, split and fitted (CardLayer `final`). The camera's slide move waits for it
   *  (deck/scene-link.ts), so a slide arrives fitted to the room it will keep, in one move. Absent (tests, free play): the boxes are taken as they are. */
  stop?: number;
}

/** Where a talk stands: what an aside goes back to. */
export interface Place { deck: Deck; stops: Stop[]; pos: Pos }
/** A slide, a patient or a treatment shown to answer a question, with the slide it was asked on (`from`). `made`: a slide made for the question alone, by its readings. */
export interface Aside { from: Place; made: readonly AskedRow[] | null }
export type Figure = 'turn' | 'flat';
export interface AskedRow { name: string; was: string | null; now: string }

export interface UiState {
  /** The talk on show (built in, or one of your own); null in free play. */
  deck: Deck | null;
  /** Where the talk opens, as a slide number minus one (0 = the outline). */
  startAt: number;
  /** The slide the talk opens on, by id, when a link or a restored session named one; it wins over `startAt` while the talk has it (4 Dec review E-13). */
  startSlide: string | null;
  /** Rises with every start, so starting the talk already on show (From the start) opens it again. */
  nonce: number;
  openDeck(deck: Deck | null, at?: number, slideId?: string | null): void;
  /** The talk has stepped aside for a question (null: it is on its own slides). Asides do not nest: each goes back to the slide the first was asked on. */
  aside: Aside | null;
  openAside(to: Place, made: Aside['made']): void;
  /** Back to the slide the question was asked on, or (`stop`) to another slide of that talk. */
  endAside(stop?: number): void;
  /** The start whose stops are already in (an aside brings its own): the talk's UI does not lay them again. */
  placed: number;
  /** The position an aside came back to: its links take it as Back from the slide after, so its days are lived and its procedure done. */
  returned: Pos | null;
  /** The black screen (B, . or W) and the slide list (G) are over the talk. */
  black: boolean;
  jump: boolean;
  setBlack(on?: boolean): void;
  setJump(on?: boolean): void;
  /** Figure mode (V): the figure is the presenter's to move and the slide stays. 'flat' where the view cannot turn (the Circuit, the sinusoid). */
  figure: Figure | null;
  setFigure(f: Figure | null): void;
  /** Asked before leaving a slide: true in figure mode, where it stays (`figureKept` counts the times). */
  figureKept: number;
  figureKeeps(): boolean;
  /** How far figure mode has the pill's glass reach further left, px (plan.ts figureGrow): the bar says, the key dock and the labels read. */
  figureGrow: number;
  setFigureGrow(px: number): void;
  stops: Stop[];
  pos: Pos;
  /** +1 forward, -1 back: which way the last move went (the cards enter from the side that says so). */
  dir: 1 | -1;
  vp: Viewport;
  device: DeviceClass;
  wallet: WalletState;
  readings: Readings;
  boxes: Boxes;
  /** The page of the words card on show when it is split (a card taller than its room splits; it never shrinks or scrolls). 'last' = arriving from the next card by Back. */
  page: number | 'last';
  /** How many pages the words card on show has (1 = whole). Set by the card layer once the card is measured. */
  pageCount: number;
  setPageCount(n: number): void;
  /** `open` has the last word on where a talk opened at `at` stands (deck/answered.ts: a question not yet answered opens on its card) */
  setStops(stops: Stop[], at?: number, open?: (p: Pos) => Pos): void;
  /** Next or Back, as the keys and the buttons press them. True when the press did something (turned a page, stepped a procedure or a reading, moved to another beat or stop); false at the end of the talk. */
  move(m: Move): boolean;
  go(stop: number): void;
  setViewport(vp: Viewport): void;
  swapWallet(): void;
  /** The reader's dock of the data card (dock.auto = false): kept from slide to slide, put back when a talk starts. `dockShown`: the planner has the card away now (set with the plan). */
  docked: boolean;
  dockShown: boolean;
  setDocked(on?: boolean): void;
  setReadings(r: Readings): void;
  /** The readings emptied, as a new object even when they were empty (a talk's states are linked afresh: decks/hp/link.ts). */
  clearReadings(): void;
  /** The slide position written at once, with what goes with it (the snapshot tool's jump, and its guard that puts a stale move back). Never the talk's own move: that is `move`/`go`. */
  putPosition(p: Pick<UiState, 'pos' | 'dir' | 'wallet' | 'page' | 'pageCount'>): void;
  /** Called by the card layer once per layout change with the plan it laid out. */
  publishPlan(plan: Plan, stop?: number): void;
  /** The room the figure is about to have, told when a dock glide sets off, with the glide's length: the camera reframes on the card's clock (dockTo: layout() then reframe(ms)). */
  roomHint: { free: Rect; ms: number } | null;
  hintRoom(free: Rect, ms: number): void;
}

const emptyFree: Rect = { x: 0, y: 0, w: 0, h: 0 };
/** No card is up: what free play has (and a fresh page). */
export const noBoxes = (): Boxes => ({ words: null, data: null, strip: null, bars: [], free: emptyFree });
/** Everything the talk draws over the figure, as one list: the cards, the wallet strip, the presenter bar and the deck's title. The one place the labels, the Circuit's and the lobule's
 *  captions and the probes' labels read what to keep off (before 21 Nov each listed words, data and strip itself, so none kept clear of the bar or the title). */
export const talkRects = (b: Boxes): Rect[] => [b.words, b.data, b.strip, ...b.bars].filter((r): r is Rect => !!r && r.w > 0 && r.h > 0);
const sameRect = (a: Rect | null, b: Rect | null) => (a === b) || (!!a && !!b && a.x === b.x && a.y === b.y && a.w === b.w && a.h === b.h);

/** The talk put at a place in one write. Another deck comes with its stops; the room the last slide's cards left is not its own (`boxes.stop`), so its camera waits for its cards. */
const placeAt = (s: UiState, to: Place): Partial<UiState> => ({
  pos: to.pos, wallet: resetForSlide(s.wallet), page: 0, pageCount: 1, jump: false, figure: null,
  ...(to.deck === s.deck ? {} : {
    deck: to.deck, stops: to.stops, startAt: to.pos.stop, startSlide: null, nonce: s.nonce + 1, placed: s.nonce + 1, readings: {}, docked: false, dockShown: false, boxes: { ...s.boxes, stop: -1 } }),
});

export const useUi = create<UiState>((set, get) => ({
  deck: null,
  startAt: 0,
  startSlide: null,
  nonce: 0,
  // (Leaving a talk (deck null) takes its cards' boxes with it: they are what every label layer keeps its names off, and free play publishes none. Left behind, the last slide's words card went on walling
  //  off a side of the figure for good: after a talk the Circuit had no names left of the cards' place (Mohammad, 20 Nov: "no labels on circuit"), and the Anatomy's and the Lobule's kept off it too.)
  openDeck: (deck, at = 0, slideId = null) => set({
    deck, startAt: at, startSlide: slideId, nonce: get().nonce + 1, black: false, jump: false, docked: false, dockShown: false, aside: null,
    figure: null, ...(deck ? {} : { boxes: noBoxes(), roomHint: null }) }),
  aside: null,
  placed: -1,
  returned: null,
  openAside: (to, made) => {
    const { deck, stops, pos, aside } = get();
    if (!deck || get().figureKeeps()) return;
    set({ ...placeAt(get(), to), aside: { from: aside?.from ?? { deck, stops, pos }, made }, dir: 1 });
  },
  endAside: (stop) => {
    const { aside } = get();
    if (!aside || get().figureKeeps()) return;
    const { from } = aside, pos = stop === undefined ? { ...from.pos } : goto(from.stops, stop, { case: stop > from.pos.stop });
    set({ ...placeAt(get(), { ...from, pos }), aside: null, returned: stop === undefined ? pos : null, dir: -1 });
  },
  black: false,
  jump: false,
  setBlack: (on) => set({ black: on ?? !get().black }),
  setJump: (on) => set({ jump: on ?? !get().jump }),
  figure: null,
  figureGrow: 0,
  setFigureGrow: (figureGrow) => { if (get().figureGrow !== figureGrow) set({ figureGrow }); },
  setFigure: (figure) => { if (get().figure !== figure) set({ figure }); },
  figureKept: 0,
  // (the slide stays until figure mode is off, whoever asks to leave it: Mohammad, 30 Dec; the count lets the talk say so)
  figureKeeps: () => { if (!get().figure) return false; set({ figureKept: get().figureKept + 1 }); return true; },
  stops: [],
  pos: first(),
  dir: 1,
  vp: { w: 1280, h: 800, safe: { top: 0, right: 0, bottom: 0, left: 0 }, wordsTop: useSettings.getState().wordsTop },
  device: 'desktop',
  wallet: walletStart(),
  readings: {},
  boxes: noBoxes(),
  page: 0,
  pageCount: 1,
  setPageCount: (n) => { if (get().pageCount !== n) set({ pageCount: n }); },

  setStops: (stops, at = 0, open = (p) => p) => set({ stops, pos: at > 0 ? open(goto(stops, at)) : first(), wallet: walletStart(), page: 0, pageCount: 1, figure: null }),

  move: (m) => {
    const { stops, pos, wallet, page, pageCount, aside } = get();
    if (!stops.length) return false;
    // (in an aside Back is the way back to the slide the question was asked on; Next goes on through a talk's own slides, and leaves one made for the question)
    if (aside && (aside.made || m !== 'next')) { get().endAside(m === 'first' ? 0 : m === 'last' ? aside.from.stops.length - 1 : undefined); return true; }
    // a time-lapse still running its days: the first Next runs them to their end, the second moves on (V-SLIDE-10; ui/deck/lapse-next.ts)
    if (m === 'next' && lapseNext()) return true;
    // a split card turns its pages before the talk moves on
    const at = page === 'last' ? pageCount - 1 : Math.min(page, pageCount - 1);
    if (m === 'next' && at < pageCount - 1) { set({ page: at + 1 }); return true; }
    if (m === 'back' && at > 0) { set({ page: at - 1 }); return true; }
    // a slide whose procedure is guided by Next plays or takes back one step first (procNext; ui/deck/procs-link.ts)
    if ((m === 'next' || m === 'back') && procStep(m === 'next' ? 1 : -1)) return true;
    // a data card that takes its readings one Next at a time (the HVPG tracing) takes this one first (ui/talk/tool-step.ts)
    if ((m === 'next' || m === 'back') && toolStep(m === 'next' ? 1 : -1)) return true;
    const to = apply(stops, pos, m);
    if (samePos(to, pos)) return false;
    if (get().figureKeeps()) return false;
    const forward = to.stop > pos.stop || (to.stop === pos.stop && to.beat > pos.beat);
    set({ pos: to, dir: forward ? 1 : -1, wallet: resetForSlide(wallet), page: forward ? 0 : 'last', pageCount: 1 });
    return true;
  },

  go: (stop) => {
    const { stops, pos, wallet, aside } = get();
    if (!stops.length) return;
    if (aside) { get().endAside(stop); return; }   // (a number or the slide list means the talk's own slides)
    const to = goto(stops, stop, { case: stop > pos.stop });   // (a jump forward meets a slide's case card; a jump back does not)
    if (samePos(to, pos)) return;
    if (get().figureKeeps()) return;
    set({ pos: to, dir: to.stop >= pos.stop ? 1 : -1, wallet: resetForSlide(wallet), page: 0, pageCount: 1 });
  },

  setViewport: (vp) => {
    const cur = get().vp;
    const s = cur.safe, n = vp.safe;
    if (cur.w === vp.w && cur.h === vp.h && s.top === n.top && s.right === n.right && s.bottom === n.bottom && s.left === n.left) return;
    publishLayout(vp.w, vp.h);   // (the root's data-layout, before anything reads the new device)
    set({ vp: { ...vp, wordsTop: cur.wordsTop }, device: deviceClass(vp.w, vp.h) });
  },

  // (the key that swaps the cards brings a docked card back first; on a phone on its side there is no wallet: the key slides the card column, the instrument or the words to the middle)
  swapWallet: () => {
    const s = get();
    if (isSideways(s.vp.w, s.vp.h)) { if (s.boxes.data) set({ docked: !s.docked }); return; }   // (the card column slides: the key brings the other card to the middle)
    set(s.dockShown ? { docked: false } : { wallet: walletSwap(s.wallet) });
  },
  docked: false,
  dockShown: false,
  setDocked: (on) => set({ docked: on ?? !get().docked }),
  roomHint: null,
  hintRoom: (free, ms) => set({ roomHint: { free, ms } }),

  clearReadings: () => set({ readings: {} }),
  putPosition: (p) => set({ pos: p.pos, dir: p.dir, wallet: p.wallet, page: p.page, pageCount: p.pageCount }),
  setReadings: (r) => {
    // (the readings are ONE state's numbers: a set replaces the last. A key the new state lacks, the blocked-vein flag or a stent's flows, must not stay from the slide before:
    //  Sites 9 "Normal heart" printed "the HVPG is Not measurable" beside a healthy PPG of 4.1)
    const cur = get().readings;
    const keys = Object.keys(r);
    if (keys.length === Object.keys(cur).length && keys.every((k) => cur[k] === r[k])) return;
    set({ readings: { ...r } });
  },

  publishPlan: (plan, stop) => {
    const words = plan.cards.find((c) => c.slot === 'words')?.rect ?? null;
    const data = plan.cards.find((c) => c.slot === 'data')?.rect ?? null;
    const strip = plan.strip?.rect ?? null;
    // (the pill with its lens key on a wide screen: one box every writer of words on the figure keeps off, review 3 Dec P-04)
    const bars = [plan.pillKey ?? plan.bar?.rect].filter((r): r is Rect => !!r);
    const b = get().boxes;
    if (sameRect(b.words, words) && sameRect(b.data, data) && sameRect(b.strip, strip) && b.bars.length === bars.length
      && bars.every((r, i) => sameRect(b.bars[i]!, r)) && sameRect(b.free, plan.free) && b.stop === stop && get().dockShown === (plan.docked || plan.scrolled)) return;
    set({ boxes: { words, data, strip, bars, free: plan.free, stop }, dockShown: plan.docked || plan.scrolled });
  },
}));

// (the Settings choice travels with the screen, so every pure layout number sees it; a change brings a put-away card back, so the new places are seen)
useSettings.subscribe((s, was) => { if (s.wordsTop !== was.wordsTop) useUi.setState({ vp: { ...useUi.getState().vp, wordsTop: s.wordsTop }, docked: false }); });
