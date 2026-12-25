// The talk tells the labels two things: which parts of the figure the slide's words point at (its `terms` field), and which catheter
// reading the slide is at. Both follow the presenter's position; nothing else here reads a deck.
import { useUi } from '../../ui/ui-store.ts';
import { viewAt, lastSlideShot, lastCath, type Stop } from '../../ui/deck/presenter-machine.ts';
import type { CathState, Slide, SlideScene } from '../../decks/schema.ts';
// lint-ok layer-order: the slide's own record, as this file has always read it
import { copiedOf, copiedSlideOf } from '../../decks/hp/copied-of.ts';
import { figurePlan } from '../../ui/deck/figure-plan.ts';
// lint-ok scene-imports-ui: the talk tells the labels what its slide compares (this file is that link)
import { comparedStations } from '../../ui/deck/compared.ts';
import { stationsOfTerms } from './stations.ts';
import { useLabels } from './store.ts';
import { KEY_LENSES, STAIN_KEY, keyPlace, keyModel, keyNameShown } from './key.ts';
import { keyRise, keySizeOf, keyFormOf } from './key-dock.ts';
import type { Viewport } from '../../shared/layout/device.ts';
import { isSideways } from '../../shared/layout/card-rules.ts';
import { DEFAULT_LENS, type LensId } from '../lenses/model.ts';
import { shownLens } from '../lenses/in-view.ts';
import { dataKeys, type DataAt } from '../../ui/cards/keep.ts';
import { gatedSlide } from '../../ui/cards/proc-gate.ts';
import { criteriaHasCase } from '../../ui/charts/criteria/rows.ts';

export interface LabelsAt {
  named: Set<string>; shown: Set<string>;
  /** the stations a comparing slide names while their reading differs from the earlier slide's (ui/deck/compared.ts) */
  compared: Set<string>; tones: Record<string, string>; cath: CathState | null;
  /** the lens whose colour key the slide shows on the figure (null: none) */
  key: string | null;
  /** a centred panel stands over the figure: its names stand aside */
  panel?: boolean;
  /** the names the slide's own buttons carry, lower case (the key does not say them again, key.ts keyNameShown) */
  controls?: readonly string[];
  /** only these organ stations are named (`organ:` ids) while Organ names is on; null/absent: all */
  organOnly?: ReadonlySet<string> | null;
}
const NONE = (cath: CathState | null = null, key: string | null = null): LabelsAt => ({ named: new Set(), shown: new Set(), compared: new Set(), tones: {}, cath, key });

/** The colour key a slide shows on the figure (Mohammad, 26 Nov: "every slide that colours the figure", captures 36b7deac and 2274649a).
 *  The rule is the figure's, not the slide's controls: a figure on screen is always drawn in some lens, Pressure included (the default colours the vessels
 *  pink to blue on every patient), so its key shows on every slide that draws it, named after the lens the VIEW draws (lenses/in-view.ts shownLens: a lens a
 *  view cannot show falls back to Pressure, and so does the key). Only a slide with no figure behind its words has none: a title, a case card, a centred
 *  panel (table or chart), the quick check; and a lens with no key (Anatomy). The earlier rule (pressure only with lens buttons or a profile) let
 *  Encephalopathy 11, Albumin 3 and Budd-Chiari 2 wear pressure colours with no key. */
export function keyOfSlide(slide: Slide | null, lens: string | undefined, words: string, view?: SlideScene['view'], stained = false): string | null {
  if (!slide || words === 'case' || words === 'visual' || words === 'title' || words === 'check') return null;
  // (a slide that stains the lobule shows the stain's key where the lens key would stand: Mohammad, 17 Dec 2026, "consistent")
  if (stained) return STAIN_KEY;
  const asked = (lens ?? DEFAULT_LENS) as LensId;
  const drawn = view ? shownLens(view === 'body' ? 'anatomic' : view, asked) : asked;
  return KEY_LENSES.includes(drawn) ? drawn : null;
}

/** The key's lens at a stop: every slide whose figure a lens colours shows its key (Mohammad, 26 Nov: "every slide that colours the figure"; this replaces the
 *  22 Nov rule that a run of slides on one lens named it once, on the first). Null where no figure stands behind the words: a title, a table or chart panel,
 *  a case card, the quick check, or a lens with no key. */
export function keyAtStop(stops: Stop[], i: number, beat = 0): string | null {
  const s = stops[i];
  if (!s || s.kind !== 'slide') return null;
  const v = viewAt(stops, { stop: i, beat }, lastSlideShot(stops));
  return keyOfSlide(v.slide, v.scene?.lens, v.words, v.scene?.view, v.scene?.stained === true);
}
/** The slide's own key lens at a stop and beat, in whichever place it stands (a case card's slide asks at its second beat: the first has no figure behind it). */
const ownKeyAt = (stops: Stop[], i: number): string | null => {
  const s = stops[i];
  return s && s.kind === 'slide' ? keyAtStop(stops, i, s.slide.vignette || s.slide.question ? 1 : 0) : null;
};
/** Whether a slide has lens buttons (a button that puts a lens on the figure). */
const hasLensButtons = (stops: Stop[], i: number): boolean => {
  const s = stops[i];
  return !!s && s.kind === 'slide' && !!s.slide.controls?.compare?.opts.some((o) => o.how === 'lens' || o.how === 'stain');
};

export interface KeyIn {
  /** the lens the slide itself draws (keyAtStop), null for none */
  own: string | null;
  /** the slide has lens buttons */
  buttons: boolean;
  /** the lens a lens button put on the figure, null until one is pressed (it is dropped with every move of the talk) */
  pressed: string | null;
  /** the data card (the ladder kind, which holds the key's row) stands at this stop */
  cardStands: boolean;
}
/** WHERE the one colour key of a lens stands, decided in one place (Mohammad, 28 Nov, Lobule 3, "two lens legends appear"): the lens the figure wears is the pressed one, else the slide's own.
 *  A stream lens (Origin, First pass) is the first row of the data card when that card stands; every other lens, and a stream lens with no data card to hold it, is the dock's pill on the figure.
 *  Exactly one of the two is ever set: a key is never drawn twice and never nowhere, in whatever order the buttons were pressed.
 *  Root cause of the double: pickCompare wrote the pressed lens to the dock's key whatever its place, so Origin pressed again stood in the card (cardKeyFollows) AND in the dock. */
export function keyHomes(i: KeyIn): { card: string | null; dock: string | null } {
  const lens = i.buttons && i.pressed !== null ? (KEY_LENSES.includes(i.pressed) || i.pressed === STAIN_KEY ? i.pressed : null) : i.own;
  if (!lens) return { card: null, dock: null };
  return keyPlace(lens) === 'card' && i.cardStands ? { card: lens, dock: null } : { card: null, dock: lens };
}
/** Whether a data card is one that can hold a lens key as its first row (capture 94f3447, S16: Encephalopathy 4 and 5 carried
 *  "Raw · Clear · HA · Sys" over the West Haven grades and the precipitants, lists of words that read nothing the colours say).
 *  A criteria card with no live row and no note on the case is a plain list: the key stands where a key with no card to hold it
 *  stands, on the figure's own pill. Every other card keeps it. */
export function cardHoldsKey(slide: Slide | null | undefined, copied?: { tool?: unknown } | null): boolean {
  const tool = (copied?.tool ?? slide?.tool) as { kind?: string; rows?: unknown } | null | undefined;
  return !(tool?.kind === 'criteria' && !criteriaHasCase(tool));
}
/** Whether the data card at a stop can be the home of a stream lens's key: it is the ladder kind and a card that holds a key
 *  (the callers add their own wait for a procedure's graph, proc-gate.ts). The ONE answer the dock, the card and the labels read. */
export function keyCardStands(stops: Stop[], deckId: string | undefined, at: DataAt | null | undefined): boolean {
  const from = at ? stops[at.from] : undefined, slide = from && from.kind === 'slide' ? from.slide : null;
  return !!at && at.kind === 'ladder' && cardHoldsKey(slide, slide ? copiedSlideOf(deckId, slide) : null);
}
/** The lens whose key is the first row of the data card at a stop (null: none). `cardStands`: the data card at this stop is the ladder kind. */
export function cardKeyAt(stops: Stop[], i: number, pressed: string | null = null, cardStands = true): string | null {
  return keyHomes({ own: ownKeyAt(stops, i), buttons: hasLensButtons(stops, i), pressed, cardStands }).card;
}
/** Every lens whose key can stand beside the slide pill at a stop: the slide's own at each beat, and each lens its buttons can put on the figure (a stream lens stands in its
 *  data card where that card stands, keyHomes). */
export function dockLensesAt(stops: Stop[], i: number, cardStands: boolean): string[] {
  const s = stops[i];
  if (!s || s.kind !== 'slide') return [];
  const own = Array.from({ length: Math.max(1, s.beats) }, (_, b) => keyAtStop(stops, i, b));
  const opts = s.slide.controls?.compare?.opts ?? [];
  const pressed = [
    ...opts.filter((o) => o.how === 'lens').map((o) => (o.own && !KEY_LENSES.includes(o.lens ?? '') ? own[0] : o.lens ?? null)),
    // (a stain button puts the stain's key where the lens key stood: the slide's own lens key again on the unstained one)
    ...opts.filter((o) => o.how === 'stain').map((o) => (o.stain === 'trichrome' ? STAIN_KEY : own[0] ?? null)),
  ];
  const docks = [
    ...own.map((l) => keyHomes({ own: l, buttons: false, pressed: null, cardStands }).dock),
    ...pressed.map((l) => (l ? keyHomes({ own: null, buttons: true, pressed: l, cardStands }).dock : null)),
  ];
  return [...new Set(docks.filter((l): l is string => !!l))];
}
/** How much taller the words card stands at a stop so the key beside its pill never covers its words (key-dock.ts keyRise), px: the most any key the slide can show asks
 *  for. Decided before the card shows, so it never grows while it stands. */
export function keyRiseAt(stops: Stop[], i: number, vp: Viewport, cardStands: boolean): number {
  const s = stops[i];
  if (!s || s.kind !== 'slide') return 0;
  const controls = controlNamesOf(s.slide);
  return Math.max(0, ...dockLensesAt(stops, i, cardStands).map((l) => { const m = keyModel(l, 'light')!; return keyRise(m, vp, keyNameShown(m.name, controls)); }));
}
/** How far left of the slide pill the lens key reaches at a stop on a wide screen (Mac, iPad on its side), px: the widest key the slide can show, at any beat or by any of its buttons
 *  (key-dock.ts keySizeOf, the one-line form). The planner blocks the pill and this reach as one box, so the camera frames the figure clear of the key from the slide's first frame
 *  (review 3 Dec P-04: the key stood inside the Mac's free room, over the figure's foot). 0 where the key stands in the words card (a phone, an upright iPad) or on the pill (a sideways phone). */
export function keyReachAt(stops: Stop[], i: number, vp: Viewport, cardStands: boolean): number {
  const s = stops[i];
  if (!s || s.kind !== 'slide' || keyFormOf(vp) !== 'line') return 0;
  const controls = controlNamesOf(s.slide);
  return Math.max(0, ...dockLensesAt(stops, i, cardStands).map((l) => { const m = keyModel(l, 'light')!; return keySizeOf(m, vp, keyNameShown(m.name, controls)).w; }));
}
/** How large the lens key stands on a sideways phone's pill at a stop (right-aligned on the pill, joined to its top: key-dock.ts dockKey 'on-pill'), px: the largest key the slide can show,
 *  at any beat or by any of its buttons. The planner blocks it with the pill as one box, so nothing written on the figure stands under it (4 Dec UI review, L-03: the key over a sideways
 *  pill was in no keep-out box). Null where the key does not stand on the pill. */
export function keyOnPillAt(stops: Stop[], i: number, vp: Viewport, cardStands: boolean): { w: number; h: number } | null {
  const s = stops[i];
  if (!s || s.kind !== 'slide' || !isSideways(vp.w, vp.h)) return null;
  const controls = controlNamesOf(s.slide);
  const sizes = dockLensesAt(stops, i, cardStands).map((l) => { const m = keyModel(l, 'light')!; return keySizeOf(m, vp, keyNameShown(m.name, controls)); });
  return sizes.length ? { w: Math.max(...sizes.map((z) => z.w)), h: Math.max(...sizes.map((z) => z.h)) } : null;
}
/** A lens button was pressed: the lens goes to the one place its key stands (the labels' `pressed`, and the dock's key where the dock is its place). */
export function pressLens(lens: string): void {
  const { stops, pos, deck } = useUi.getState();
  const data = deck ? dataKeys(deck, stops)[pos.stop] : null;
  useLabels.getState().set({ pressed: lens, key: keyHomes({ own: null, buttons: true, pressed: lens, cardStands: keyCardStands(stops, deck?.id, data) }).dock });
}

export { copiedSlideOf };

/** What the labels show at a position: the stations the slide names, and the catheter state. The case card (a beat before the slide) names
 *  nothing and shows no reading: nothing has been measured yet. The quick check keeps the result on the figure. A copied slide names what its
 *  own fields name (figure-plan.ts: the stations its `labels` and the words of its line point at, in the colours of its targets). */
export function labelsAt(stops: Stop[], pos: { stop: number; beat: number }, deckId?: string, data?: readonly (DataAt | null)[]): LabelsAt {
  if (!stops.length) return NONE();
  const s = stops[pos.stop];
  if (s.kind === 'check') return { ...NONE(lastCath(stops) ?? null), panel: true };
  const v = viewAt(stops, pos, lastSlideShot(stops));
  if (!v.slide || v.words === 'case') return { ...NONE(), panel: v.words === 'title' };
  const k = keyAtStop(stops, pos.stop, pos.beat), panel = v.words === 'visual';
  // (a stream lens's key stands in its data card when one stands there, else here: keyHomes. `data` is the talk's data cards (keep.ts); without it the card is taken to stand)
  const holds = data ? keyCardStands(stops, deckId, data[pos.stop]) : cardHoldsKey(v.slide, copiedSlideOf(deckId, v.slide));
  const key = keyHomes({ own: k, buttons: false, pressed: null, cardStands: holds && !gatedSlide(v.slide, copiedSlideOf(deckId, v.slide)) }).dock;
  const copied = copiedSlideOf(deckId, v.slide), controls = controlNamesOf(v.slide);
  if (copied) {
    const p = figurePlan(copied);
    // (an organ the slide outlines is named whatever the Organ names switch says, as a station it names is whatever the Labels setting says: 4 Dec bug hunt M7, Mohammad's rule of 24 Nov)
    const organs = p.organs.map((o) => `organ:${o.id.split('-')[0]}`);
    const organOnly = copied.organNames ? new Set(copied.organNames.map((o) => `organ:${o}`)) : null;
    const compared = new Set(comparedStations(copied, (deckId ? copiedOf(deckId) : null)?.slides.indexOf(copied) ?? 0));
    return { named: new Set(Object.keys(p.tones)), shown: new Set([...p.labels, ...organs]), compared, tones: p.tones, cath: v.cath, key, panel, controls, organOnly };
  }
  return { ...NONE(v.cath, key), named: namedBy(v.slide), panel, controls };
}

/** The names a slide's compare buttons carry, lower case (their short forms too). */
export const controlNamesOf = (slide: Slide): string[] => (slide.controls?.compare?.opts ?? []).flatMap((o) => [o.label, o.short ?? '']).map((t) => t.trim().toLowerCase()).filter(Boolean);

/** The stations a slide names: those its words point at, and the ones a ported slide asks to label outright. */
export const namedBy = (slide: Slide): Set<string> => new Set([...stationsOfTerms(Object.values(slide.terms ?? {})), ...(slide.scene?.labels ?? [])]);

const sameSet = (a: ReadonlySet<string>, b: ReadonlySet<string>) => a.size === b.size && [...b].every((x) => a.has(x));
type Names = ReadonlySet<string> | null | undefined;
const sameOnly = (a: Names, b: Names) => (!a && !b) || (!!a && !!b && sameSet(a, b));
const sameNames = (a: readonly string[], b: readonly string[]) => a.length === b.length && a.every((x, i) => x === b[i]);
const sameTones = (a: Readonly<Record<string, string>>, b: Readonly<Record<string, string>>) => { const k = Object.keys(b); return k.length === Object.keys(a).length && k.every((x) => a[x] === b[x]); };

export function linkLabelsToDeck(): () => void {
  let owns = false;   // (the key the talk set is the talk's to take back; one the address asked for is not)
  const sync = () => {
    const { stops, pos, deck } = useUi.getState();
    // no talk, no names asked for and no catheter: the slide a talk left on (its store is kept until the next talk opens) must not hold the figure's labels back
    const next = deck ? labelsAt(stops, pos, deck.id, dataKeys(deck, stops)) : NONE();
    const cur = useLabels.getState();
    const keyed = deck ? true : owns;   // (no talk: the key is left as it is unless a talk had set it)
    const sameKey = !keyed || cur.key === next.key;
    const same = (cur.pressed === null || !keyed) && cur.presenting === !!deck
      && cur.cath === next.cath && sameSet(cur.named, next.named) && sameSet(cur.shown, next.shown) && sameSet(cur.compared, next.compared) && sameTones(cur.tones, next.tones) && sameKey
      && cur.panel === !!next.panel && sameNames(cur.controls, next.controls ?? []) && sameOnly(cur.organOnly, next.organOnly);
    if (!same) {
      const { key, ...rest } = next, own = { controls: next.controls ?? [], panel: !!next.panel, presenting: !!deck, organOnly: next.organOnly ?? null };
      cur.set({ ...(keyed ? { ...rest, key, pressed: null } : rest), ...own });
    }
    owns = !!deck;
  };
  sync();
  return useUi.subscribe((s, p) => { if (s.pos !== p.pos || s.stops !== p.stops || s.deck !== p.deck) sync(); });
}
