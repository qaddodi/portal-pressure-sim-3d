// What the 3D app adds to a slide, in ONE place. The 3D files (src/decks/*/…copied.ts) hold a talk's own words and are edited directly
// (since 28 Nov 2026 no copy elsewhere is their master). What the 3D app adds to a slide sits here, keyed by "deck/slide", and is merged
// onto the slide's own fields when the deck loads (`withOverlay`, called by source.ts for every deck, whoever wrote it).
// A slide then carries its 3D additions as ordinary fields (`frame`, `also`, `scores`, `split`, `interact`), and nothing downstream looks a deck
// or a slide up by name: a deck you author yourself writes the same fields and gets the same behaviour.
// Word amendments (a line that disagrees with its own card) are the AMEND functions below, applied in the same pass.
//
// Rules held by tests/deck-overlay.test.ts: every key names a slide that exists; every field is one of OVERLAY_FIELDS; applying the overlay twice changes nothing; a deck that is loaded
// any other way has no overlay fields at all unless its author wrote them.
import type { CopiedDeck, CopiedSlide } from './hp/types.ts';
import { FRAME_FIXES, HOLD, resolvedCam, sameCam, type FrameFix } from './overlay/frames.ts';
import { amendComparisons } from './overlay/comparisons.ts';
import { SCORES, type SlideScores } from './overlay/scores.ts';
import type { SplitSlide } from './split-slides.ts';
import type { Interact } from './interact.ts';
import { INTERACT_DATA } from './overlay/questions.ts';
import { expandFactsIn } from '../clinical/expand.ts';
import { amendAscites } from './ag/ascites-amend.ts';
import { amendAlbumin } from './ag/albumin-amend.ts';
import { amendStain } from './lobule-stain.ts';
import { amendSliderDays } from './slider-days.ts';
import { amendNoteLabels } from './note-labels.ts';
import { SHORT_PHONE_PAGES, SHORT_PHONE_NEEDS, SHORT_PHONE_H, SHORT_PHONE_WORDS_FIRST, shortPhonePagesAt, uprightPhoneHeight } from './short-phone.ts';
import { SHORT_PHONE_PANELS, SHORT_PHONE_WINDOWS } from './short-phone.ts';
export { SHORT_PHONE_PAGES, SHORT_PHONE_NEEDS, SHORT_PHONE_H, SHORT_PHONE_WORDS_FIRST, shortPhonePagesAt };
import { amendControls } from './overlay/controls.ts';
import { amendLadder } from './overlay/ladder.ts';
import { amendInstruments, amendStentCurves } from './overlay/instruments.ts';
import { amendLobule } from './overlay/lobule.ts';
import { amendLimits } from './overlay/limits.ts';
import { amendSex } from './overlay/case-sex.ts';
import { expandTalksIn } from './talk-links.ts';
import { setBakedCut } from './hp/copied-of.ts';
import { screenClass, screenCutsAt, eachPagesAt, eachTool, toolPartsAt, isBare, type ToolPart } from './screen-cuts.ts';
import { pairOf, pairLine } from './overlay/pair-words.ts';

/** The 3D fields a slide may carry beyond the deck's own. */
export interface SlideOverlay {
  /** a second level tab beside the slide's `site` (a level id) */
  also?: string;
  /** the camera policy of a slide framed on its subject (overlay/frames.ts) */
  frame?: FrameFix;
  /** the liver-function card under the criteria */
  scores?: SlideScores;
  /** the split orbit: the healthy liver on the left, this slide's patient on the right */
  split?: SplitSlide;
  /** a question the room answers before the model reveals (decks/interact.ts) */
  interact?: Interact;
}
export const OVERLAY_FIELDS = ['also', 'frame', 'scores', 'split', 'interact'] as const satisfies readonly (keyof SlideOverlay)[];

/** Slides about two levels at once: the second level's tab beside the first (the deck names one level per slide). Prehepatic 13: carvedilol is the cirrhosis beta-blocker (Baveno VIII), so the
 *  sinusoidal pressure problem carries a prehepatic clot (owner, 25 Nov). */
const ALSO: Readonly<Record<string, string>> = { 'prehepatic/carv': 'pre' };

// The split orbit's slides (Mohammad took it off HVPG slides 7 and 11 on 24 Nov). Add a line `'deck/slide': { label, against }`, with `with: '<earlier slide id>'` for "then and now".
// Then and now (Mohammad, 3 Dec, "Meso-Rex and Cause treated"): the left figure is the talk's first slide's patient. The words are the slides' own (tests/split-then.test.ts reads them in the
// slides' titles): Meso-Rex 1 "Chronic PVT explains the child's variceal bleed", 8 "Months later spleen size decreases ..."; Cause treated 1 "... before treatment", 3 "Two years after cure, ...".
const SPLIT: Readonly<Record<string, SplitSlide>> = {
  'meso-rex/months': { against: 'Chronic PVT', againstNote: 'Before the bypass', label: 'Months later', labelNote: 'After the Rex bypass', with: 'child' },
  'cause-treated/year2': { against: 'Start carvedilol', againstNote: 'Before the virus is cured', label: 'Two years after cure', labelNote: 'After the cause was cured', with: 'before' },
};

/** The words, with the clinical facts filled in. */
const INTERACT: Readonly<Record<string, Interact>> = expandFactsIn(INTERACT_DATA);

const put = <K extends keyof SlideOverlay>(out: Record<string, SlideOverlay>, field: K, table: Readonly<Record<string, SlideOverlay[K]>>): void => {
  for (const [key, v] of Object.entries(table)) (out[key] ??= {})[field] = v;
};
/** Every 3D addition, by "deck/slide". */
export const OVERLAY: Readonly<Record<string, SlideOverlay>> = (() => {
  const out: Record<string, SlideOverlay> = {};
  put(out, 'also', ALSO); put(out, 'frame', FRAME_FIXES); put(out, 'scores', SCORES); put(out, 'split', SPLIT); put(out, 'interact', INTERACT);
  return out;
})();

/** Word amendments by deck: these make a slide agree with itself, anchored on its words (a test fails when an edit to the words moves an anchor). */
const AMEND: Readonly<Record<string, (c: CopiedDeck) => CopiedDeck>> = {
  ascites: amendAscites, albumin: amendAlbumin, stiffness: amendStain, sites: amendStain,
  'budd-chiari': (c) => amendNoteLabels(amendSliderDays(c)), 'tips-complete': amendNoteLabels,
};

/** The deck with the 3D additions merged onto its slides (a copy; the loaded module is never changed). A key that names a slide the deck does not have is an error, so a re-copy that drops
 *  or renames a slide cannot leave an addition pointing at nothing. */
export function withOverlay(cIn: CopiedDeck, cut = true): CopiedDeck {
  // (another talk named in the words, {talk:id}, is that talk's title from the menu: decks/talk-links.ts)
  const c0 = expandTalksIn(cIn);
  const c1 = AMEND[c0.id] ? AMEND[c0.id]!(c0) : c0;
  // (the controls' changes, for every deck: decks/overlay/controls.ts)
  // (and the pressure ladder in place of side-by-side station tiles: decks/overlay/ladder.ts; then a tiles-only card's instrument, by slide: decks/overlay/instruments.ts;
  // then the lobule strip on the slides that cross the lobule: lobule.ts; each case's sex on the slide that opens it: case-sex.ts; a comparison's colors and stations: comparisons.ts)
  const c = amendComparisons(amendSex(amendLimits(amendLobule(amendStentCurves(amendInstruments(amendLadder(amendControls(c1))))))));
  const mine = Object.entries(OVERLAY).filter(([k]) => k.startsWith(`${c.id}/`));
  if (!mine.length) return cut ? cutFor(c) : c;
  const ids = new Set(c.slides.map((s) => s.id));
  for (const [k] of mine) if (!ids.has(k.slice(c.id.length + 1))) throw new Error(`the 3D overlay has an entry for "${k}", and deck "${c.id}" has no such slide`);
  const by = new Map(mine.map(([k, v]) => [k.slice(c.id.length + 1), v] as const));
  // (and last, a slide whose words do not fit its card becomes more slides: overlay.ts)
  const laid = { ...c, slides: holdFrames(c.id, c.slides.map((s): CopiedSlide => (by.has(s.id) ? { ...s, ...by.get(s.id) } : s))) };
  return cut ? cutFor(laid) : laid;
}

/** The deck cut for this screen, and kept beside it at the cuts the build baked (every screen's, SPLIT_PAGES), whose file this screen reads (hp/copied-of.ts bakedCutOf). */
function cutFor(c: CopiedDeck): CopiedDeck {
  const table = splitPages(), shown = amendSplitPages(c, table);
  // (the cut the build baked is the table's own, with none of this screen's model cuts laid on: the build runs where no screen class is, so a card cut for this class would give this deck
  //  another signature than its file's, trustBaked would drop the file and the whole talk's charts would be worked out live, 17 Dec: Landmark trials on the notes' sheet)
  setBakedCut(table === SPLIT_PAGES ? shown : amendSplitPages(c, SPLIT_PAGES, new Set(), new Set(), new Map(), new Set(), new Set()));
  return shown;
}

/** A slide whose frame is HOLD takes the camera the slide before it shows, in order, so a run of held slides keeps one picture (camera audit item 17). It holds the camera as the slide before
 *  RESOLVES it (overlay/frames.ts resolvedCam: its own frame with its floor and its depth turn, or a summary table's whole figure) and that slide's view, so a HOLD after a turned slide stays turned
 *  and one after a lobule slide stays in the lobule (C-20, 3 Dec review: it copied the cam and the floor only). */
function holdFrames(deck: string, slides: CopiedSlide[]): CopiedSlide[] {
  const out: CopiedSlide[] = [];
  for (const s of slides) {
    const f = s.frame;
    if (f?.cam === HOLD && sameCam(s.cam, f.was)) {
      const p = out[out.length - 1];
      if (!p) throw new Error(`the 3D overlay holds "${deck}/${s.id}" on the slide before it, and it is the first slide`);
      const r = resolvedCam(p);
      out.push({ ...s, ...((p.view ?? null) !== (s.view ?? null) ? { view: p.view ?? null } : {}), frame: { was: f.was, cam: r.cam, floor: r.floor, ...(r.turn ? { turn: r.turn } : {}) } });
    } else out.push(s);
  }
  return out;
}

// ---- a slide cut into several (was overlay.ts; kept in this file so the boot entry gains no file, tests/boot-entry.test.ts) -----------------------------------------
// A slide whose words do not fit its card is cut into more slides, never into pages (Mohammad, 28 Nov: no "1 of 2", no card that changes size on a turn; "make it a whole new slide with a new
// card"). The copied deck stays as it is; this is laid on when the deck loads (decks/overlay.ts withOverlay, last), by "deck/slide": the slide becomes `n` slides in a row, the first keeping
// its id and the others `<id>-2`, `<id>-3`. They stand on the same figure and keep the same instrument card (the card layer keeps a data card whose instrument is the same, ui/cards/keep.ts).
//
// The words are shared out by whole sentences, evenly, earlier slides taking the extra one: exactly what the page turn showed (ui/cards/pages.ts), so no word is added, dropped or reworded.
// What a page showed where, the slide shows where:
//   first slide   the patient (preset, params, action, days, relax, ramp, sameAs), the time-lapse, a procedure and its words ahead of the result, the equation, the case and the question
//   last slide    the foot of the card: caveat, cite, the buttons (compare, what-if) with each button's words for this slide, the level rail, the causes, the two guidelines side by side
//   every slide   the figure, the cards' instruments and tiles, the title, the notes
// A summary table (a `visual` slide) keeps its words on every slide and shares out its ROWS: `table.window` is the rows a slide shows
// (the columns, heads and every row's numbers stay the whole table's).

/** How many slides a slide becomes, by "deck/slide" (the number of pages it paged into on the screens the walk measured, 28 Nov: iPhone 390x844, iPad 1180x820, Mac 1440x900).
 *  tips-candidacy/heart (3 Dec): its case and words filled an iPhone's card and left the route's veins 7.2 px (framing rule S6, tests/camera-framing-rules.test.ts), as treatment/prop did. */
export const SPLIT_PAGES: Readonly<Record<string, number>> = {
  'carvedilol/ascites': 2, 'day/breath': 2, 'gastric-varices/brto': 2, 'gastric-varices/summary': 2,
  'landmark-trials/predesci-arms': 2, 'landmark-trials/transfusion-arms': 2, 'landmark-trials/summary': 2,
  'masld/bmi': 2, 'prehepatic/carv': 2, 'stiffness/ssm': 2, 'tips-candidacy/heart': 2, 'tips-doppler/waist': 2, 'treatment/prop': 2, 'treatment/terli': 2,
  // (summary tables still past their card at Mac size after the units moved under the heads, the no-GPU walk of 5 Dec; Gastric varices is cut in two,
  // cirrhosis and splenic vein thrombosis: tests/table-parts.test.ts)
  'prehepatic/summary': 2, 'carvedilol/summary': 2, 'cause-treated/summary': 2, 'variceal-bleed/summary': 2, 'same-gradient/summary': 2,
};

/** What a table slide carries that the words-alone slide of a "words, then table" cut leaves out. */
const TABLE_KEYS = ['visual', 'cols', 'asc', 'rowHead', 'of', 'vs', 'window'] as const;

/** The titles of those later parts (the table's own title, then the rows the part holds). */
export const SHORT_PHONE_TITLES: Readonly<Record<string, string>> = {
  'albumin/summary-2': 'What albumin changes: terlipressin and three infusions',
  'treatment/summary-2': 'Effect of each treatment on the gradient: octreotide, terlipressin and TIPS',
  'where-resistance/ladders-2': 'Six levels of resistance: the other three cases',
  'tips-candidacy/summary-2': 'The indication, liver, heart and brain decide: ascites and the heart',
  'same-gradient/summary-2': 'One HVPG: high inflow',
  'same-gradient/summary-3': 'One HVPG: a splenorenal shunt',
  'ncph/path-psvdscore-2': 'When is PSVD only possible, not definite?',
  'pregnancy/scope-2': 'What does the varix look like on propranolol?',
  'varices/primary-2': 'When is band ligation used instead of a beta-blocker?',
  'ascites/walls-2': 'Why is congestive ascites protein-rich?',
  'ascites/walls-3': 'Why does cirrhosis keep the ascites protein-poor?',
  'treatment/lad-2': 'Where does the pressure fall with terlipressin, octreotide and a TIPS?',
  'cause-treated/allpatients': 'Who still has CSPH?',
  'cause-treated/allpatients-2': 'Who sits on the CSPH line?',
  // (Gastric varices' summary on a short phone: the words first under the table's own title, then the four table parts under the tall screen's titles)
  'gastric-varices/summary': 'Gastric varices: each treatment against its own starting point',
  'gastric-varices/summary-2': 'Gastric varices: before treatment, and a TIPS',
  'gastric-varices/summary-3': 'Gastric varices: when a TIPS is not an option',
  'gastric-varices/summary-4': 'Splenic vein thrombosis: coils with cyanoacrylate',
  'gastric-varices/summary-5': 'Splenic vein thrombosis: treating the cause',
};
/** The data card of each part of a slide cut for a short phone, where the card cannot stand whole on both: Varices 8's two trials read across become one trial a slide (the same card the single
 *  trial slides use). By "deck/slide", the tool of part 1, part 2 ...; a slide with no entry keeps the card on every part. */
export const SHORT_PHONE_TOOLS: Readonly<Record<string, readonly { kind: string; id: string }[]>> = {
  'varices/primary': [{ kind: 'trial', id: 'tripathi' }, { kind: 'trial', id: 'shah' }],
};
/** The table of cuts for this screen: the table above, on an upright phone the extra ones its height asks for, and the ones the model decided for this class of screen (screen-cuts.ts),
 *  each slide cut into the most slides any of them asks. */
export const splitPages = (): Readonly<Record<string, number>> => {
  const extra = shortPhonePagesAt(uprightPhoneHeight()), model = screenCutsAt(screenClass());
  if (!Object.keys(extra).length && !Object.keys(model).length) return SPLIT_PAGES;
  const out: Record<string, number> = { ...SPLIT_PAGES, ...extra };
  for (const [k, c] of Object.entries(model)) if (c.n > 1) out[k] = Math.max(out[k] ?? 1, c.n);
  return out;
};
/** The slides whose compare buttons stand on the last of their slides only on this screen (every part's buttons would leave it too tall beside its card: screen-cuts.ts `buttonsLast`). */
export const buttonsLastPages = (table: Readonly<Record<string, number>> = splitPages()): ReadonlySet<string> =>
  new Set(Object.entries(screenCutsAt(screenClass())).filter(([k, c]) => c.buttonsLast && table[k] === c.n).map(([k]) => k));
/** The slides whose data card stands on the first of their slides only on this screen (a card that plays with the first words stays on the part that plays it: screen-cuts.ts `cardFirst`). */
export const cardFirstPages = (table: Readonly<Record<string, number>> = splitPages()): ReadonlySet<string> =>
  new Set(Object.entries(screenCutsAt(screenClass())).filter(([k, c]) => c.cardFirst && table[k] === c.n).map(([k]) => k));
/** The slides whose data card stands on the last of their slides only on this screen (the words first: screen-cuts.ts `cardLast`), where the model's cut is the one laid on. */
export const cardLastPages = (table: Readonly<Record<string, number>> = splitPages()): ReadonlySet<string> =>
  new Set(Object.entries(screenCutsAt(screenClass())).filter(([k, c]) => c.cardLast && table[k] === c.n).map(([k]) => k));

/** The cards of each part where this screen's cut names them (screen-cuts.ts `tools`), where the model's cut is the one laid on. */
export const toolPartsOf = (table: Readonly<Record<string, number>> = splitPages()): ReadonlyMap<string, readonly ToolPart[]> =>
  new Map([...toolPartsAt(screenClass())].filter(([k, t]) => table[k] === t.length));

/** The slides whose card is cut into its own items on this screen (screen-cuts.ts `each`), where the model's cut is the one laid on. */
export const eachPages = (table: Readonly<Record<string, number>> = splitPages()): ReadonlySet<string> =>
  new Set([...eachPagesAt(screenClass())].filter((k) => table[k] === screenCutsAt(screenClass())[k]?.n));

/** The title of a part where it differs from the slide it was cut from, by "deck/part id" (owner, 3 Dec 2026, C6: a part that says something else says it under its own title).
 *  Every later part has one (tests/split-titles.test.ts): a part's words are the next sentences of the slide, so the slide's title fits at most one of them. A first part has one where the slide's
 *  title names what only the later part says.
 *  Kidney's terlipressin slide is not split any more: its second sentence is the first slide's caveat. */
export const SPLIT_TITLES: Readonly<Record<string, string>> = {
  'carvedilol/ascites-2': 'When to reduce or stop carvedilol',
  'day/breath-2': 'Breathing moves the portal pressure, not the HVPG',
  'gastric-varices/brto-2': 'What do we watch for after BRTO?',
  'gastric-varices/summary': 'Gastric varices in cirrhosis: glue, a TIPS or BRTO',
  'gastric-varices/summary-2': 'Splenic vein thrombosis: coils with glue, then splenectomy',
  'landmark-trials/predesci-arms': 'What does propranolol do to his HVPG?',
  'landmark-trials/transfusion-arms': 'What do two more units do to his portal pressure?',
  'landmark-trials/summary': 'What propranolol and transfusion moved, and what trials counted',
  'landmark-trials/summary-2': 'What a covered TIPS moved, and what each trial counted',
  'masld/bmi': 'Where do her liver stiffness and platelets stand?',
  'prehepatic/carv-2': 'Choose the anticoagulant by liver function',
  'prehepatic/summary': 'PVT raises the PPG and not the HVPG: occlusion and cavernoma',
  'prehepatic/summary-2': 'PVT raises the PPG and not the HVPG: in cirrhosis',
  'carvedilol/summary': 'One drug, from CSPH to a bleed',
  'carvedilol/summary-2': 'One drug, from the bleed to recompensation',
  'cause-treated/summary-2': 'Treating the cause: weight loss and abstinence',
  'variceal-bleed/summary': 'Vital signs and portal pressure: rupture to the transfusion',
  'variceal-bleed/summary-2': 'Vital signs and portal pressure: banding, TIPS and the rebleed',
  'same-gradient/summary': 'One HVPG: sinusoidal and MASLD cirrhosis',
  'same-gradient/summary-2': 'One HVPG: high inflow and a splenorenal shunt',
  'stiffness/ssm-2': 'Spleen stiffness can rule CSPH in or spare an endoscopy',
  'tips-candidacy/heart-2': 'Congestion, not only the sinusoids, drives his ascites',
  'tips-doppler/waist-2': 'A short waist restricts flow at one point',
  'treatment/prop-2': 'How a response is judged',
  'treatment/terli': 'Terlipressin in HRS-AKI',
  'treatment/terli-2': 'Terlipressin in a variceal bleed',
};

/** What a later part shows on the figure that the part before it does not, by "deck/part id"
 *  (capture 94f3447 S18; no slide needs one since Variceal bleed's second algorithm part came out, 23 Dec).
 *  Only fields the figure reads (FIELD_HOME 'figure'); a part's figure differs from the one
 *  before it wherever this table says so (tests/split-figures.test.ts). */
export const SPLIT_OWN: Readonly<Record<string, Readonly<Record<string, unknown>>>> = {};

/** How many slides a talk has more than the deck: every slide that became several adds the rest (the menu's count). */
export const splitExtra = (deckId: string, table: Readonly<Record<string, number>> = splitPages()): number =>
  Object.entries(table).reduce((a, [k, n]) => a + (k.startsWith(`${deckId}/`) ? n - 1 : 0), 0);

/** The slide a later part stands on: `brto-2` is a part of `brto` (null for a slide that is not a later part). */
export const partBaseOf = (deckId: string, id: string): string | null => {
  const base = id.replace(/-\d+$/, '');
  return base !== id && splitPages()[`${deckId}/${base}`] != null ? base : null;
};

/** The id of slide `i` (0-based) of a slide that became several. */
export const partId = (id: string, i: number): string => (i === 0 ? id : `${id}-${i + 1}`);

export const FIRST = [
  'eq', 'eqLegend', 'vignette', 'caseQ', 'question', 'interact', 'preset', 'presetDays', 'params', 'action',
  'days', 'relax', 'sameAs', 'ramp', 'lapse', 'procedure', 'lineAhead',
] as const;
// (the question for the room is asked once, on the last part, after all the slide's words: a part never asks what its own words have not reached; 3 Dec review X1, D16.7)
// (the compare buttons stand on every part, each part with its share of each button's words: his pick of 17 Dec, "Cut each button's words too"; partWords)
const LAST = ['caveat', 'cite', 'controls', 'whatIf', 'sides', 'rail', 'causes', 'causesHead', 'ask', 'ruler'] as const;

type Loose = Record<string, any>;
const clone = <T,>(v: T): T => JSON.parse(JSON.stringify(v)) as T;
const share = (text: string, n: number, i: number): string => pageOf(sentences(text), n, i).join(' ');

/** Do a cut slide's compare buttons stand on every part? Only a row where every button that changes the model has words of its own (or names a slide whose words it takes): a button that
 *  speaks the slide's own words would stand beside a share that names another treatment (tests/compare-words-name-own.test.ts). Any other row stands on the last part, as before. */
export function buttonsOnEveryPart(s: { compare?: unknown }, apart = false): boolean {
  const opts = Array.isArray(s.compare) ? (s.compare as Loose[]) : [];
  const says = (o: Loose) => typeof o?.line === 'string' || (apart && typeof o?.slide === 'string');
  return opts.some(says) && opts.every((o) => o?.own || o?.lens || o?.gate || o?.tool || typeof o?.line === 'string' || typeof o?.slide === 'string');
}

/** Part `i` of `n` of a button's words: its sentences shared out as the slide's are, each part with at least one (a button with fewer sentences than the slide has parts says its
 *  nearest one again rather than leave a part with none of its words). */
function partShare(text: string, n: number, i: number): string {
  const all = sentences(text);
  if (all.length >= n) return pageOf(all, n, i).join(' ');
  return all[Math.min(all.length - 1, Math.floor((i * all.length) / n))] ?? text;
}
/** One compare button's words on part `i` of `n`: its own words, or the words of the slide it names, by that part's share (the slide's own button keeps the slide's words, already shared). */
function partWords(o: Loose, ref: (id: string) => CopiedSlide | undefined, n: number, i: number): Loose {
  if (o.own) return o;
  const from = typeof o.line === 'string' ? o.line : typeof o.slide === 'string' ? ref(o.slide)?.line : undefined;
  return typeof from === 'string' ? { ...o, line: partShare(from, n, i) } : o;
}

/** The deck with its slides cut where SPLIT_PAGES says (a copy; the loaded module is never changed). A key that names a slide the deck does not have is an error. */
export function amendSplitPages(
  c: CopiedDeck, table: Readonly<Record<string, number>> = splitPages(), cardLast: ReadonlySet<string> = cardLastPages(table), each: ReadonlySet<string> = eachPages(table),
  toolParts: ReadonlyMap<string, readonly ToolPart[]> = toolPartsOf(table), cardFirst: ReadonlySet<string> = cardFirstPages(table),
  buttonsLast: ReadonlySet<string> = buttonsLastPages(table),
): CopiedDeck {
  const mine = Object.entries(table).filter(([k]) => k.startsWith(`${c.id}/`));
  if (!mine.length) return c;
  const ids = new Set(c.slides.map((s) => s.id));
  for (const [k] of mine) if (!ids.has(k.slice(c.id.length + 1))) throw new Error(`the split table has an entry for "${k}", and deck "${c.id}" has no such slide`);
  const by = new Map(mine.map(([k, n]) => [k.slice(c.id.length + 1), n] as const));
  // (laying it on twice changes nothing: a slide whose second part is already there is left as it is)
  for (const [id] of [...by]) if (ids.has(partId(id, 1))) by.delete(id);
  const ref = (id: string) => c.slides.find((s) => s.id === id);
  const slides: CopiedSlide[] = [];
  for (const s of c.slides) {
    const n = by.get(s.id);
    if (!n || n < 2) { slides.push(s); continue; }
    const rows = s.visual === 'table' && Array.isArray((s as Loose).of) ? ((s as Loose).of as unknown[]).length : 0;
    const wordsFirst = !!rows && ((SHORT_PHONE_WORDS_FIRST.has(`${c.id}/${s.id}`) && SHORT_PHONE_PAGES[`${c.id}/${s.id}`] === n) || cardLast.has(`${c.id}/${s.id}`));
    for (let i = 0; i < n; i++) {
      const p = clone(s) as Loose;
      p.id = partId(s.id, i);
      // (a short phone's cut of the slide has its own titles; a slide cut the same way on every screen has the tall table's)
      const own = (SHORT_PHONE_PAGES[`${c.id}/${s.id}`] === n ? SHORT_PHONE_TITLES[`${c.id}/${p.id}`] : undefined) ?? SPLIT_TITLES[`${c.id}/${p.id}`];
      if (own) p.title = own;
      Object.assign(p, SPLIT_OWN[`${c.id}/${p.id}`] ?? {});
      // (a slide cut for a short phone whose card is one thing per part: each part its own, as the table above says)
      const ownTool = SHORT_PHONE_PAGES[`${c.id}/${s.id}`] === n ? SHORT_PHONE_TOOLS[`${c.id}/${s.id}`]?.[i] : undefined;
      // (and which drawing of the chart it shows: a cut walls slide, one panel a part)
      const panel = SHORT_PHONE_PAGES[`${c.id}/${s.id}`] === n ? SHORT_PHONE_PANELS[`${c.id}/${s.id}`]?.[i] : undefined;
      if (panel) p.panel = panel;
      const win = SHORT_PHONE_PAGES[`${c.id}/${s.id}`] === n && s.visual !== 'table' ? SHORT_PHONE_WINDOWS[`${c.id}/${s.id}`]?.[i] : undefined;
      if (win) p.window = [...win];
      // (or the model's cut for this screen: the card's own items one a part, two trials read across become one trial a slide: screen-cuts.ts `each`)
      const parts = toolParts.get(`${c.id}/${s.id}`), partTool = parts?.length === n ? parts[i] : undefined;
      const eachOwn = !ownTool && !partTool && each.has(`${c.id}/${s.id}`) ? eachTool((s as Loose).tool, i) : null;
      // (a part's own card from the cut: the slide's tool with that trial, and the rows it draws)
      if (partTool && partTool.kind !== 'card') p.tool = { ...((s as Loose).tool as object), ...partTool, ...('only' in partTool && partTool.only ? {} : { only: undefined }) };
      if (p.tool && partTool && 'bare' in partTool) delete p.tool.bare;
      else if (ownTool ?? eachOwn) p.tool = { ...(ownTool ?? eachOwn)! };
      if (p.tool && 'ids' in p.tool && partTool && partTool.kind === 'trial') delete p.tool.ids;
      // (a card that stands whole on a part of its own: the caveat and the source stay under the words, the card's part has its title and buttons, the words of each button on the parts before it)
      const apart = parts?.length === n && cardLast.has(`${c.id}/${s.id}`) && isBare(parts[n - 1]!);
      const sayAt = parts ? Math.max(0, parts.findLastIndex((x) => !isBare(x))) : n - 1;
      const pair = pairOf(`${c.id}/${s.id}`, parts, n);
      const everyPart = !buttonsLast.has(`${c.id}/${s.id}`) && buttonsOnEveryPart(s as Loose, apart);
      for (const k of FIRST) if (i > 0) delete p[k];
      // (the words first, the data card with the last of them: an earlier part shows no data card, and holds none over from the slide before it, ui/cards/keep.ts; it keeps the card's
      //  fields, so its patient's step is the slide's own, hp/numbers.ts stepOf)
      if (i < n - 1 && cardLast.has(`${c.id}/${s.id}`) && !(partTool && partTool.kind !== 'card')) p.cardLater = true;
      // (a card that plays with the first words stands on the first part only: the later parts, words alone, show none)
      if (i > 0 && cardFirst.has(`${c.id}/${s.id}`)) p.cardLater = true;
      // (the procedure's graph is drawn from the procedure it follows: a later part names it in `follows`, where it is read to draw, and not in `procedure`, where it would play again)
      if (i > 0 && typeof (s as Loose).procedure === 'string') p.follows = (s as Loose).procedure;
      for (const k of LAST) if (i !== ((apart || pair) && (k === 'caveat' || k === 'cite') ? sayAt : n - 1) && (i < n - 1 || apart || (pair && sayAt < n - 1))) delete p[k];
      if (i < n - 1 && !everyPart) { delete p.compare; delete p.compareNoun; }
      if (rows) {
        // (a summary table: the words stand on every slide, the rows are shared out, each part with the rows its own read against: partRowsOf)
        if (wordsFirst) {
          // ("words, then table", a short phone: the first slide is the words alone; the table is cut as on a tall screen over the slides after it, each its table and its own title)
          if (i === 0) for (const k of TABLE_KEYS) delete p[k];
          else { delete p.line; p.window = tableCuts(rowRefs((s as Loose).of as RowLike[], (s as Loose).vs), n - 1)[i - 1] ?? [rows, rows]; }
        } else p.window = tableCuts(rowRefs((s as Loose).of as RowLike[], (s as Loose).vs), n)[i] ?? [rows, rows];
      } else {
        // (a part that only carries the rest of its card, cut at a row, has no sentence of its own: the words are shared over the parts before it)
        const lead = parts?.length === n ? [...Array(n).keys()].filter((j) => !isBare(parts[j]!)) : null;
        const whole = !!win && typeof s.line === 'string' && sentences(s.line).length < n;   // (a chart cut by rows with too few sentences keeps its words on every part)
        if (typeof s.line === 'string') p.line = whole ? s.line : pair ? pairLine(pair, parts!, i, sentences(s.line)) : share(s.line, lead?.length ?? n, lead?.indexOf(i) ?? i);
        if (typeof s.line === 'string' && lead && !pair && !lead.includes(i)) p.line = '';
        // (the words ahead of a procedure's result stand on the slide that plays it, shared out the same way: ui/deck/step-words.ts)
        if (typeof s.lineAhead === 'string' && i === 0) p.lineAhead = share(s.lineAhead, n, 0);
        // (every part's buttons say that part's share of their words, over the parts that have words, none on a part that carries the card alone)
        const at = lead ? lead.indexOf(i) : i, of = lead ? lead.length : n;
        const buttonWords = (o: Loose) => (at < 0 && !o.own ? { ...o, line: '' } : partWords(o, ref, of, Math.max(0, at)));
        if (Array.isArray(p.compare) && everyPart) p.compare = p.compare.map((o: Loose) => (o && typeof o === 'object' ? buttonWords(o) : o));
        if (Array.isArray(p.responseLines)) p.responseLines = p.responseLines.map((l: unknown) => (typeof l === 'string' ? partShare(l, n, i) : l));
        if (i === n - 1 && p.controls?.compare?.opts) p.controls.compare.opts = p.controls.compare.opts.map(buttonWords);
      }
      slides.push(p as CopiedSlide);
    }
  }
  return { ...c, slides };
}

/** Sentences of a line's markup: a full stop, ? or ! then a capital, a { or a [ starts the next one. */
export function sentences(line: string): string[] {
  return line.split(/(?<=[.!?])\s+(?=[A-Z{\[])/).map((s) => s.trim()).filter(Boolean);
}

/** Where page `page` (0-based) of `n` pages starts and ends in a list of `len` whole items: shared out evenly, earlier pages taking the extra one. */
export function pageSpan(len: number, n: number, page: number): { from: number; to: number } {
  const pages = Math.max(1, Math.min(n, len));
  const per = Math.floor(len / pages), extra = len % pages;
  const from = page * per + Math.min(page, extra);
  return { from, to: from + per + (page < extra ? 1 : 0) };
}

/** Page `page` (0-based) of `n` pages: the sentences (or a table's rows) shared out evenly, earlier pages taking the extra one. */
export function pageOf<T>(list: readonly T[], n: number, page: number): T[] {
  const { from, to } = pageSpan(list.length, n, page);
  return list.slice(from, to);
}

// ---- a summary table cut into parts: every part shows the rows its arrows read against (root-cause audit, 5 Dec 2026) ----------------------------------------------
// A part of a table cut by rows printed "vs before the bleed" or arrows read against a first row that stood on another slide (Gastric varices' coils and splenectomy read
// against a splenic vein thrombosis two slides back). One rule for every table: a part shows its own rows and, above them in table order, every row they read against
// (and the rows those read against), so no arrow is ever read against a row that is not on the screen. The cut itself is chosen so the tallest part is as short as it can be.

/** A row of a table as the deck writes it: a slide id, or a row of its own. */
type RowLike = string | { id?: string; key?: string; vs?: string; ref?: boolean };

/** The row each row of a table reads its arrows against (an index into `of`), or null: a reference row, the first row of a table read against its first row, a row of a
 *  table read against a normal liver, or a row read against a slide the table does not list. The same rule as the table's own (ui/talk/table-model.ts: isRef, refOfRow). */
export function rowRefs(of: readonly RowLike[], vs?: string): (number | null)[] {
  const sp = of.map((o) => (typeof o === 'string' ? { id: o } : o));
  const rel = vs === 'first' || sp.some((r) => r.vs);
  return sp.map((r, n) => {
    if (!rel || r.ref) return null;
    if (r.vs) {
      const j = sp.findIndex((x) => x.key === r.vs || (!!x.id && x.id === r.vs));
      return j >= 0 && j !== n ? j : null;
    }
    return n === 0 ? null : 0;
  });
}

/** The rows a part shows, by index into `of`: its own share [from, to) and every row they read against, in table order. */
export function partRowsOf(refs: readonly (number | null)[], win: readonly [number, number]): number[] {
  const want = new Set<number>();
  for (let i = win[0]; i < win[1]; i++) want.add(i);
  for (let grew = true; grew;) {
    grew = false;
    for (const i of [...want]) { const r = refs[i]; if (r != null && !want.has(r)) { want.add(r); grew = true; } }
  }
  return [...want].sort((a, b) => a - b);
}

/** Where a table of `refs.length` rows is cut into `n` parts, as [from, to) each: the cut whose tallest part (its rows and the rows they read against) is shortest, then the one that
 *  repeats the fewest rows, then the most even (in rows shown, then in its own rows); earlier parts take the extra row, as pageSpan does. */
export function tableCuts(refs: readonly (number | null)[], n: number): Array<[number, number]> {
  const len = refs.length, parts = Math.max(1, Math.min(n, len));
  let best: Array<[number, number]> = [], score: number[] = [];
  const walk = (from: number, left: number, acc: Array<[number, number]>): void => {
    if (left === 1) {
      const cut = [...acc, [from, len] as [number, number]];
      const shown = cut.map((w) => partRowsOf(refs, w).length);
      // (tallest part, rows shown twice, the spread of the parts, the spread of their own rows, then earlier parts larger: the first cut found keeps a tie, tried largest first part first)
      const s = [Math.max(...shown), shown.reduce((a, b) => a + b, 0) - len, shown.reduce((a, b) => a + b * b, 0), cut.reduce((a, [f, t]) => a + (t - f) ** 2, 0)];
      const k = s.findIndex((v, j) => v !== score[j]);
      if (!score.length || (k >= 0 && s[k]! < score[k]!)) { best = cut; score = s; }
      return;
    }
    for (let to = len - (left - 1); to > from; to--) walk(to, left - 1, [...acc, [from, to]]);
  };
  walk(0, parts, []);
  return best;
}
