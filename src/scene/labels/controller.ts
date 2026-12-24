// The label controller: what is labelled now, where each dot stands on the canvas, when to solve and what to draw this frame.
// Everything it needs from outside comes in through `LabelDeps`, so node runs it with fakes (tests/labels-controller.test.ts) and the
// layer (LabelLayer.tsx) only feeds it the real camera and writes its answer to the DOM. Called once per frame in the clock's `tags` phase.
//
// Labels ride the picture ("labels part of the figure"). A hand on it (a tilt, a turn, a pan, a zoom) and the camera in flight (a slide's glide, a Fit) alike: each label keeps its place
// beside its vessel's own 3D point, re-projected every frame (its leader follows), and the names are placed again, only where they must change, once the picture has been still for FOLLOW_MS
// (Mohammad, 20 Nov: "the labels should know we're tilting and still call out the correct thing"; audit 4.4: every slide's camera move hid every label until 180 ms after it landed). A dot
// that jumps (a cut, a dive's far end) is not carried: everything fades and returns FADE.settleMs after the picture stops. A label that is wanted at another spot or with other words crosses
// over from the old picture to the new (fade.ts); a label that comes to stand under a card or past the edge fades out whole and back once clear (roomFade, ROOM_MS).
import { anyMoving } from '../any-moving.ts';
import { Vector3 } from 'three';
import { FADE, labelOpacity } from './alpha.ts';
import { boxKey } from './claim-store.ts';
import { COMPACT_W, ZOOM_IN, ZOOM_OUT, extraRoom, freeSet, keepExtras, type LabelLevel } from './free-set.ts';
import { NO_EXTRAS, reservedDelta, reservedNumber, type Extras } from './readings.ts';
import { LabelFader, smootherstep, lookKey, type Want } from './fade.ts';
import { type Box, leaderGeom } from './geometry.ts';
import { type Form, type Item, type SolveInput, STAY, boxOf } from './solver.ts';
import { solveUnits, withForms, keyUnit, namesQuantity } from './unit-rule.ts';
import { FigureSize, readingsLost } from './room-size.ts';
import { vesselBands, vesselHalfWidthPx, vesselLinesSteps } from './vessel-lines.ts';
import { STATIONS, ROUTE_STATIONS, type Station } from './stations.ts';
import { isStream, streamStations, type Stream } from './streams.ts';
import { NETWORK_BY_ID } from '../vessels/network.ts';
import { silhouettes, silhouettesSteps, onOtherOrgan, shareOnOther, spotOffsetsSteps, organBox, organPaperAt, type Silhouettes, type To2Screen } from './organ-screen.ts';
import { x3, y3 } from '../figure-frame.ts';
import { fmtPressure } from '../../ui/text/line.ts';
import { LS, boxSize, nameAbove, nameOverWas, nameRun, organRun, stationRuns, type Say } from './type.ts';
import { dockKey, type Dock } from './key-dock.ts';
import { setKeyRoom } from './probe-boxes.ts';
import { RoomFade, SolveJob, placementPass } from './ride.ts';
import { STENT_IDS, STENT_STATIONS, COMPACT_W as STENT_COMPACT, geoFrac, geoLines, geoSets, geoSize, encodeGeo, pointName, type StentView, type StentId } from './stent-labels.ts';
import { STENT_SITES } from '../../engine/hales/portal/topology.js';
import type { Rect, Viewport } from '../../shared/layout/device.ts';
import type { CathState, ReadingKey } from '../../decks/schema.ts';
import { HV_VALID_KEY } from '../../engine/hv-flag.ts';
import type { ProcCards } from './store.ts';
import { HandWatch, isCut, type HandView } from './hand-watch.ts';
import { coveredLook } from '../../boot/ready.ts';
import { notesNames, paperOrder, routeNotes } from './notes-names.ts';
import { CathShow, calloutsFor, calloutNeeds, shapeOf, BLOCKED_SAYS, NOT_ISOLATED_SAY, type CathFrame, type CathText, type CalloutKind } from './cath-show.ts';
import { clock } from '../../clock/frame.ts';

export interface LabelDeps {
  now(): number;
  /**
   * How long one frame may spend on placing the names (ms): a placement larger than that is carried over the next frames,
   * the names already standing keep their places meanwhile. Absent: placed in the frame that asked, whole (a node test).
   * The page gives ride.ts SOLVE_BUDGET_MS: on an iPhone one placement held a frame for 98 to 115 ms in the Lobule dive (3 Dec ?perf, "most in tags").
   * Read each frame: the page gives what is left of its frame's share (ride.ts LABELS_SHARE_MS, shared with the split orbit's twin).
   */
  solveBudgetMs?: number;
  /** The clock a placement's share is judged by (ride.ts SolveJob.run); absent: the clock's real time.
   *  A node test gives a counted one, so how a placement is sliced does not depend on the machine. */
  solveNow?: () => number;
  /** A scene point on the canvas now, CSS px. */
  project(p: Vector3, out: { x: number; y: number }): { x: number; y: number };
  cameraMoving(): boolean;
  /** The figure's free room (the camera frames the subject there); the key docks at its lower right. */
  free(): Box;
  /** The area labels may use: the canvas inside the safe areas, from the figure's top (ui/layout/figure-top.ts: the talk's top, or the top bar's foot in free play). */
  view(): Box;
  /** Cards, the strip, the key: boxes a label never stands under. */
  blockers(): Box[];
  /** Boxes the solve keeps clear of as well (the settled probe's footprint), asked only when a solve runs: a label already standing there is not faded out, it eases to its new place at the next rest. */
  claims?(): readonly Box[];
  /** The figure's own leaders (a step's, a mark's: figure-cards.ts), [x0, y0, x1, y1]: no name stands across one (the solver's `leads`). */
  leads?(): readonly (readonly [number, number, number, number])[];
  /** Text width in px (the pill's font); called at build time only, never per frame. */
  measure(text: string, size: number, weight: number, track?: number): number;
  /** The screen (CSS px, with its safe insets): label type sizes follow its short side, and the key docks by the screen's layout. */
  vp(): Viewport;
  /** The words' card, when one stands. */
  words(): Rect | null;
  /** How much wider the slide pill stands to the left now (a recording's Stop beside its gear), px, and (words on top) how low the key may stand. */
  barMore?(): number; keyFoot?(): number;
  /** Whether the blood in a vessel (a topology edge) runs backwards now: its station then carries the reversal mark. */
  reversed(edge: string): boolean;
  /** A station's pressure (mmHg) from the engine's newest frame, null when unknown. */
  pressure(node: string): number | null;
  /** The slide's headline readings (whvp, fhvp, hvpg…), the same numbers the cards print. */
  reading(key: ReadingKey | typeof HV_VALID_KEY): number | null;
  /** The catheter's tip and the point just ahead of it (the sinusoid side), scene points. Returns how far it has got: 0 not at its place yet,
   *  1 the tip is there (the free reading can stand), 2 the balloon is wedged (the wedged reading and the summary can stand). */
  cathere(tip: Vector3, ahead: Vector3, blocked?: boolean): 0 | 1 | 2;
  /** The body's labels stand aside while the figure is the Circuit (or on its way there): the map has its own captions (circuit/CircuitCaptions.tsx). */
  hidden?(): boolean;
  /** The Anatomy is the figure (the catheter and its reading cards live on the body: a hepatic vein is not in the Lobule, the Sinusoid or the Circuit). Absent: always. */
  anatomy?(): boolean;
  /** Whether the varices (VAR) or the fundal varices (GV) exist now, as the hasVarices answers it: no varices, no callout (a healthy patient's node is only the balance between
   *  the coronary vein and the azygos, and a "varices" label on it would mislead), and the fundus label comes in with its varices. Absent: the old behaviour (VAR always, GV never). */
  present?(id: 'VAR' | 'GV'): boolean;
  /** How tall the whole figure stands on the screen now, CSS px (the plate's top to its bottom). Absent: the figure is never too small for its names. */
  figureH?(): number;
  /** Whether a vessel (a network id) is drawn now (a collateral only once it is open; a shunt only while a procedure has put it in). Present: every drawn vessel's course is a line the names keep off; absent: the named vessels' only. */
  drawn?(v: { id: string; kind: string; feeder?: unknown }): boolean;
  /** The streams the First pass lens draws in a vessel now (streams.ts streamsOf). Absent: no stream names. */
  streams?(edge: string): readonly Stream[];
  /** What a station says beside its name (readings.ts: the unit, the change badge, the lens's own reading, an alert). Absent: the name and the pressure only. `P` is the station's pressure now. */
  extras?(node: string, P: number | null, flags: { selected: boolean; lit: boolean; presenting: boolean }): Extras;
  /** The camera's zoom over the shot's own framing (1 as framed; > 1.3 counts as zoomed in). Absent: 1. */
  zoom?(): number;
  /** The hand's view of the figure (zoom and pan): a frame in which it changed and no shot moves is the hand's, whose jumps are carried and never cut (hand-watch.ts). Absent: every jump is a cut. */
  hand?(): HandView;
  /** The Figure menu's label level (none, key, all). Absent: key. */
  level?(): LabelLevel;
  /** The Blood menu's Pressure values: off, a station's label is its name only. Absent: on. */
  chips?(): boolean;
  /** The stations either side of a narrowed vessel (the findings flag them). Absent: none. */
  stenosed?(): readonly string[];
  /** The TIPS and DIPS stents: where they stand drawn and settled, what a slide reads at their three Doppler points (stent-labels.ts). Absent: no stent labels. */
  stents?(): StentView | null;
}

/** The names stand aside while the figure is smaller than this (hysteresis: they come back above `FIG_BACK`). The names keep one size (text never shrinks to fit), so on a figure this small they would be
 *  larger than the parts they name and lie over each other: a phone with the Tests sheet up leaves the figure 130 px (Phone play-test, 20 Nov: "16.6" over "Right sinusoids"). The stations a slide
 *  names, the vessel picked and a reading the slide asks for stay. */
/** A dot that moves farther than this in one frame was cut (a new shot, a dive), not carried by a hand: its names leave. */
export const FOLLOW_JUMP = 60;
/** How long the picture must be still, after a hand on it, before the names are placed again. */
export const FOLLOW_MS = FADE.followMs;
/** A step long enough to finish any fade or crossing at once: what the labels take while the loading cover is up (nothing behind it is seen easing). */
export const COVERED_DT = 1e6;
/** A dot that moves more than this in a frame (px) is still moving: the picture is at rest only when its dots have stopped. A projection of a still picture repeats to the last bit, so this is above float
 *  noise and below any motion: a glide that slows as a flick does (the speed falling by a factor each frame) spent hundreds of ms under the old 0.01 px a frame while it still turned, was taken for rest,
 *  and the free re-solve then moved names whose spots were legal mid-glide (the replay's "flick with momentum": the left gastric vein, the right sinusoids, the lower IVC). */
export const REST_PX = 1e-6;
export const FIG_MIN_H = 200;
export const FIG_BACK = 230;

export interface LabelState {
  /** Stations the slide's words light (bright, never dropped); when empty nothing is dimmed. */
  named: ReadonlySet<string>;
  /** Stations the slide asks to have shown besides the figure's own names (never dropped, dim nothing). */
  shown: ReadonlySet<string>;
  compared?: ReadonlySet<string>;   // (stations a comparing slide names only while their reading differs from the earlier slide's: ui/deck/compared.ts)
  /** The colour token each lit station's words take. */
  tones: Readonly<Record<string, string>>;
  /** The picked vessel's edge ID (free play), or null. */
  picked: string | null;
  cath: CathState | null;
  organNames: boolean;
  /** only these organ stations are named while `organNames` is on (null/absent: all); an organ the slide names (`shown`) is named anyway */
  organOnly?: ReadonlySet<string> | null;
  /** a procedure asks the figure's names to stand aside while it works */
  quiet: boolean;
  /** a centred panel stands over the figure: the names stand aside */
  panel?: boolean;
  /** a procedure's own reading cards (the EUS-PPG's) in place of the catheter's */
  proc: ProcCards | null;
  /** The lens whose colour key the slide shows on the figure (names.ts LENS_KEY), or null for none. */
  key: string | null;
  /** A talk is on: the figure names exactly what the slide names (`named` and `shown`, and the one picked), nothing else; free play names its own set (free-set.ts). */
  presenting: boolean;
  /** The figure wears the First pass lens on a slide: its blood is named on it (streams.ts). */
  streams?: boolean;
}

/** What a leader crossing a vessel costs the solver, per line (solver `leaderLineCost`; the Circuit's captions pass theirs): a name's leader over the figure's vessels points at nothing useful. */
const LEADER_LINE_COST = 9;
export const NO_STATE: LabelState = { named: new Set(), shown: new Set(), tones: {}, picked: null, cath: null, organNames: false, quiet: false, proc: null, key: null, presenting: false };

export type Kind = 'station' | 'key';

export interface Draw {
  id: string;
  kind: Kind;
  alpha: number;
  /** The box's top-left corner on the canvas, and its size. */
  x: number; y: number; w: number; h: number;
  /** Which of the item's forms is drawn (an index into the station's forms: they are the full name, the abbreviation when it has one, and the number alone). */
  form: number;
  /** The words of that form (empty for the number alone): the layer writes these, never a name it guesses from the form's index (a station with no abbreviation has its number alone at index 1, which was drawn as its full name over its number: "P16.6nusoids", "IV4.9"). */
  word: string;
  /** The station's reading, formatted. */
  value: string;
  /** The reading in mmHg rounded once from its raw value, signed as `value` is ("+8", "−3"), where the reading is a pressure, a drop or a change in mmHg: the printed notes print it whole
   *  from here, never by rounding the formatted tenth again (9.46 printed 9 in the words and 10 on the figure, 14 Dec 2026). Absent for any other reading. */
  whole?: string;
  /** its change badge's number rounded once from the raw value, signed, for the printed notes (LabelLayer notesTags) */
  deltaWhole?: string;
  /** The colour token the slide's words give this station (null: its own ink). */
  tone: string | null;
  /** Where the station's ring stands on its vessel (station only; every station has one). */
  dot: { x: number; y: number } | null;
  /** Where the named point stands on the screen, always (null only for the key): the dot's place whether or not a ring is drawn there. A name beside its vessel has no ring and no leader (plan 21), so `dot` is null while the point is still where the name points; anything that asks "where is this label's point" reads this. */
  anchor: { x: number; y: number } | null;
  /** The vessel's drawn half width at the named point (px; a station's own, 0 for an organ or the key): what the solver takes off a label's gap before it asks whether a leader is needed (solver.ts LEAD_ON). */
  vw?: number;
  /** The station's blood runs backwards now (the reversal mark shows after its reading). */
  rev: boolean;
  /** The unit after the reading, the change badge ("+7.9") and its direction, an alert ("no flow"), and words standing in for the number ("microcirculation"): readings.ts. */
  unit: string; delta: string; up: boolean; alert: string; note: string;
  /** A stent point's number colour (the velocity lens's, toward the text) and whether the Doppler samples it (named in bold); the stent's own label (a few lines: its `word` is encodeGeo's). */
  tint?: string; gate?: boolean; geo?: boolean; /** written at the laptop's size on a lecture-room screen */ plain?: boolean;
  /** The label is its name alone, with no reading (an organ, the hepatic artery, a stent's own label, every name while the numbers are off): its name is the lead and wears the full ink. */
  bare?: boolean;
  /** This picture's share of the label's opacity (1 standing still; while the label crosses to a new spot or new words, the new picture's smootherstep share and the old picture's rest). */
  mix: number;
  /** The old picture a label is leaving (drawn as its own element, fading out where it stood): its dot is not drawn, the ring is the label's. */
  ghost?: boolean;
  /** The ring's own opacity (the label's, whatever picture is crossing). */
  ringAlpha: number;
  /** The key's dock (its wrap width and least height; key only). */
  dock?: Dock | null;
  /** Padding round the words inside the box px. */
  pad: { x: number; y: number };
  /** Leader from the dot to the box (station only; when the label stands away from its vessel). */
  leader: { x: number; y: number; len: number; angle: number } | null;
}

interface Meta {
  id: string;
  kind: 'station';
  station: Station;
  forms: Form[];
  vwUnits: number;
  /** The station's blood runs backwards: its words carry the reversal mark. */
  rev?: boolean;
  /** What it says beside its name, as the layout reserves it (widest numbers), and the key of those words (a new key is new words, crossed over). */
  say: Say;
  vkey: string;
  /** The live extras now (the number in place of the pressure, the badge's text, the alert, the note). */
  ex: Extras;
  /** Shown whole beside its vessel or not at all. */
  optional?: boolean;
  /** One of the extra stations (shown zoomed in, only where room is free). */
  extra?: boolean;
  /** Never left out for want of room (the patient's flagged stations; at the All level every one). */
  must?: boolean;
  /** One of a stent's own labels (stent-labels.ts), and the importance it takes now. */
  stent?: boolean;
  pri?: number;
}

/** What a placed label says (kept with its placement: the picture it leaves is drawn as it was). */
/** How the picture moved this frame (LabelController.trackDots, carried on by trackCatheter). */
interface Motion { moved: boolean; following: boolean; drifting: boolean; byHand: boolean }
/** Whether the labels hold, rest or are behind the loading cover (LabelController.pace). */
interface Pace { covered: boolean; hold: boolean; resting: boolean }
/** A label as it was placed. Its look (the slide's tone, whether it wears a velocity tint, the Doppler gate, `plain`: at the laptop's size) is in the fader's key: a new one crosses over. */
interface Snap { word: string; unit: string; delta: boolean; alert: string; note: string; rev: boolean; bare: boolean; tone: string | null; tinted: boolean; gate: boolean; plain: boolean }
export const GHOST = '~old';
/** The words after a station's name as the layout reserves them: the widest number the lens ever sets, the unit, the badge (at its widest), the alert, or a note in place of the number. */
function sayOf(ex: Extras): Say {
  if (ex.note) return { note: ex.note };
  const say: Say = {};
  if (ex.number != null) say.value = ex.number === '—' ? '—' : reservedNumber(ex.lens, ex.number);
  if (ex.unit) say.unit = ex.unit;
  if (ex.was) say.was = ex.was; else if (ex.delta) say.delta = reservedDelta(ex.lens, ex.delta);
  if (ex.alert) say.alert = ex.alert;
  return say;
}

const PATH_SAMPLES = 20;

export class LabelController {
  private state: LabelState = NO_STATE;
  private readonly fader = new LabelFader();
  /** When a dot last moved at all (a slow drag included). */
  private lastDrift = -1e9;
  /** A solve was made while the picture still moved (the labels kept their spots): one more is owed once it has come to rest. */
  private settleSolve = false;
  private wants = new Map<string, Want>();
  private metas = new Map<string, Meta>();
  private readonly formCache = new Map<string, Form[]>();
  private anchors = new Map<string, { x: number; y: number }>();
  private lastMove = -1e9;
  private lastFollow = -1e9;
  private dirty = true;
  private solvedPass = 0;
  private sig = '';
  /** What the reading cards were last solved for while the picture was still sliding (see tick): the cards ride their points, so they never wait for a rest the slide would not give. */
  private cardSig = '';
  private last = -1;
  private readonly tmp = new Vector3();
  private readonly tmp2 = new Vector3();
  private readonly cTip = new Vector3();
  private readonly show = new CathShow();
  /** A cut's frozen picture (Mohammad's audit, 21 Nov: names moved 700 to 1,300 px in one frame while half faded): the names and cards that fade out because a dot jumped stay where they stood
   *  (the dots' places before the cut) until they are gone and the picture has been still; only then do they ride the new picture again, placed afresh. Fade and move are tied. */
  private cutAnchors: Map<string, { x: number; y: number }> | null = null;
  private cutCard: { tip: [number, number] | null; ahead: [number, number] | null } | null = null;
  private readonly hand = new HandWatch();
  private cTipPx: [number, number] | null = null;
  private cAheadPx: [number, number] | null = null;
  private cGot: 0 | 1 | 2 = 0;
  /** Which of the catheter's cards could stand last frame (calloutNeeds): a change of `got` is a cut only for the cards it takes away. */
  private cAvail = new Map<CalloutKind, boolean>();
  /** When the tip's words at a blocked vein came in (BLOCKED_SAYS): -1 while they are not on the figure. */
  private blockedAt = -1;
  private blockSay: string = BLOCKED_SAYS.first;
  private readonly cAhead = new Vector3();
  private readonly at = new Vector3();
  private readonly at2 = new Vector3();
  private readonly pt = { x: 0, y: 0 };
  private readonly pt2 = { x: 0, y: 0 };
  private readonly pa = { x: 0, y: 0 };
  private firstTick = true;
  private keySize: { w: number; h: number } | null = null;
  /** The room each drawn label has now (0 under a card or past the edge, 1 clear), eased over FADE.roomMs. */
  private readonly room = new RoomFade();
  /** Each station ring's presence (0..1): a ring stands on its vessel only while a leader runs from it to the words; a name beside its vessel names it by standing there and needs no dot (plan 21), so
   *  the ring eases out over FADE.outMs when its leader goes and back when it returns (never switched off). */
  private readonly ringK = new Map<string, number>();
  /** each station's drawn half width at its dot (px), as the solver was given it: the figure's size makes it, so a sweep can count a label's gap from the vessel's edge */
  private readonly halfWidths = new Map<string, number>();
  /** The boxes of the names drawn so far this frame (see step 4 of tick). */
  private readonly taken: Box[] = [];
  /** The last change badge each station showed: the one a badge that has just gone is crossed out with, and what the layer writes while the box still has its room. */
  private readonly lastDelta = new Map<string, { text: string; up: boolean; raw?: number }>();
  private zoomedNow = false;
  /** The dock the key stands at now (its wrap width and minimum height go to the element). */
  dock: Dock | null = null;
  readonly out: Draw[] = [];
  /** Items the last solve could not place at all (a test asserts none in the slice's framings). */
  dropped: string[] = [];
  /** What the last solve of the names was given (a test asks the solver again with one name less, to see that the names left out are the lowest ranked that could be). */
  solvedFrom: SolveInput | null = null;
  hiddenIds: string[] = [];
  /** Optional names (shown only where they fit) the last solve left out. */
  skipped: string[] = [];
  /** The names whose leader crosses a vessel (a slide-named name's last resort; UI review 4 Dec, B-06). */
  crossed: string[] = [];

  private readonly deps: LabelDeps;
  constructor(deps: LabelDeps) { this.deps = deps; }

  private readonly sized = new FigureSize();   // (the names' one size on a lecture-room screen)
  private vp(): Viewport & { plain?: boolean } { return this.sized.of(this.deps.vp()); }
  setState(s: LabelState): void { this.state = s; this.dirty = true; if (this.sized.to(s.named, s.shown, s.key)) this.formCache.clear(); }
  markDirty(): void { this.dirty = true; }
  /** The key's size as drawn (its element reports it). Its form is the screen's (key-dock.ts keyFormOf), never the place's, so this never feeds back into where it stands. */
  setKeySize(w: number, h: number): void {
    if (w <= 0) { if (this.keySize) { this.keySize = null; this.dirty = true; } return; }
    if (this.keySize && Math.abs(this.keySize.w - w) < 0.5 && Math.abs(this.keySize.h - h) < 0.5) return;
    this.keySize = { w, h }; this.dirty = true;
  }
  /** Where the key stands (key-dock.ts: beside the slide pill, joined to it), or null when it has no words or no size yet. */
  keyDock(): Dock | null {
    if (!this.state.key || !this.keySize) return null;
    return dockKey({ vp: this.deps.vp(), size: this.keySize, more: this.deps.barMore?.() ?? 0, foot: this.deps.keyFoot?.() });
  }
  keyBox(): Box | null { return this.keyDock()?.box ?? null; }
  /** Fonts or sizes changed: forms are measured again. */
  invalidateForms(): void { this.formCache.clear(); this.dirty = true; }

  /** The extra stations' ids the last frame kept (zoomed in: those with 80 px free round their dot). */
  extrasKept: string[] = [];

  /** What is labelled now, in drawing order. A talk names exactly what the slide names; free play names the set the Key, All and None levels name (free-set.ts). */
  active(): Meta[] {
    const st = this.state;
    const list: Meta[] = [];
    // Under the HVPG catheter the figure's names are hidden: "the HVPG catheter's readings stand alone, so it hides them" (stage.js setCatheter, `cath-on`; a
    // treatment keeps them). They fade out as the catheter comes in and back as it goes.
    if ((st.cath || st.quiet) && !notesNames.on) return list;
    if (st.panel) return list;
    const d = this.deps;
    const picked = st.picked ? STATIONS.find((s) => s.vessel === st.picked)?.id ?? null : null;
    const gate = (s: Station): boolean | null => ((s.id === 'VAR' || s.id === 'GV') && d.present ? d.present(s.id) : null);
    let free: ReturnType<typeof freeSet> | null = null;
    if (!st.presenting) {
      const vp = d.vp();
      const zoom = d.zoom?.() ?? 1;
      this.zoomedNow = zoom > (this.zoomedNow ? ZOOM_OUT : ZOOM_IN);
      free = freeSet({
        level: d.level?.() ?? 'key', zoomed: this.zoomedNow, compact: vp.w < COMPACT_W,
        hasVar: d.present ? d.present('VAR') : true, hasGv: d.present ? d.present('GV') : false,
        ra: d.pressure('RA'), reversed: (id) => { const s = STATIONS.find((x) => x.id === id); return !!s?.vessel && d.reversed(s.vessel); },
        stenosed: d.stenosed?.() ?? [], picked,
      });
    }
    for (const s of STATIONS) {
      if (s.kind === 'organ') { if ((st.organNames && (!st.organOnly || st.organOnly.has(s.id))) || (st.presenting && st.shown.has(s.id))) list.push(this.metaOf(s)); continue; }
      const gated = gate(s);
      if (st.presenting) {
        // a slide names exactly the stations it talks about (store.presentLabels = the slide's `labels` and the stations its words light), the varices gated as before
        const onPaper = routeNotes(st.cath) && notesNames.route.includes(s.id);
        const asked = st.named.has(s.id) || st.shown.has(s.id) || s.id === picked || onPaper;
        if ((!asked && !st.compared?.has(s.id)) || (gated === false && s.id !== picked)) continue;
        const word = routeNotes(st.cath) ? notesNames.rename[s.id] : undefined, m = this.metaOf(word ? { ...s, name: word } : s);
        if (asked) list.push(m); else if (m.say.was) list.push({ ...m, forms: m.forms.filter((f) => f.was) });   // (there for the comparison alone)
        continue;
      }
      if (!free!.show.has(s.id) && !free!.extra.includes(s.id)) continue;
      if (gated === false && s.id !== picked) continue;
      const m = this.metaOf(s);
      if (free!.minor.has(s.id)) m.optional = true;
      if (free!.must.has(s.id)) m.must = true;
      if (free!.extra.includes(s.id)) m.extra = true;
      list.push(m);
    }
    // at the All level each collateral route and surgical shunt the figure draws is named as the Circuit captions its lane (stations.ts ROUTE_STATIONS; 4 Dec bug hunt M2), last to stand
    // (and at every level, a route whose blood has turned back: the Direction lens colours it reversed, so its name stands with the mark, as a flagged station's does: M10)
    if (!st.presenting && d.drawn) {
      const all = (d.level?.() ?? 'key') === 'all';
      for (const s of ROUTE_STATIONS) {
        const v = NETWORK_BY_ID.get(s.vessel!);
        if (!v || !d.drawn(v)) continue;
        const back = d.level?.() !== 'none' && d.reversed(s.vessel!);
        if (!all && !back) continue;
        const m = this.metaOf(s);
        if (!back) m.optional = true;
        list.push(m);
      }
    }
    // a First pass slide names the blood in its vessels, where the slide does not name the vessel itself
    if (st.presenting && st.streams && d.streams) {
      const has = (id: string) => st.named.has(id) || st.shown.has(id);
      const drawn = (edge: string) => { const v = NETWORK_BY_ID.get(edge); return !!v && (d.drawn?.(v) ?? true); };
      for (const s of streamStations(has, drawn, (e) => d.streams!(e))) list.push(this.metaOf(s));
    }
    // a TIPS or DIPS stent that is drawn and settled has its own label, and where a slide reads it at its three Doppler points, three more
    const sv = d.stents?.() ?? null;
    if (sv) {
      for (const sid of STENT_IDS) {
        const ready = sv.ready(sid);
        if (!ready) continue;
        const seg = sv.sampled(sid), all = sv.all(sid);
        geoFrac[sid] = seg ? (STENT_SITES as Record<string, number>)[seg] ?? 0.5 : 0.5;   // (while the Doppler samples this stent, its label points at the third the gate reads)
        for (const s of STENT_STATIONS) {
          if (s.stent!.sid !== sid) continue;
          if (s.stent!.pt !== 'geo' && !all) continue;
          const m = this.stentMeta(s, sv, all);
          if (m) list.push(m);
        }
      }
    }
    // an organ's name is not said twice: where a station's reading names the same structure ("Right atrium 3.5"), the organ's own name ("RIGHT ATRIUM") is left out
    const said = new Set(list.filter((m) => m.station.kind !== 'organ').map((m) => m.station.name.toLowerCase()));
    return this.keepIfSmall(list.filter((m) => m.station.kind !== 'organ' || !said.has(m.station.name.toLowerCase())));
  }

  private tiny = false;
  /** While the figure is too small for its names only the ones that were asked for stand (see FIG_MIN_H). */
  private keepIfSmall(list: Meta[]): Meta[] {
    const h = this.deps.figureH?.();
    if (h !== undefined && Number.isFinite(h)) this.tiny = h < (this.tiny ? FIG_BACK : FIG_MIN_H);
    if (!this.tiny) return list;
    const st = this.state;
    return list.filter((m) => m.station.kind !== 'organ' && (st.named.has(m.station.id) || st.shown.has(m.station.id) || (!!st.picked && m.station.vessel === st.picked)));
  }

  /** Whether a station's label carries a number (the hepatic artery's is its name only: its pressure sits off the venous scale and says little). */
  private hasNumber = (s: Station): boolean => (s.stent ? s.stent.pt !== 'geo' : !!s.node && s.id !== 'HA' && (this.deps.chips?.() ?? true));

  /** A stent's label (geomItem / velItem). Its stent: one label, a line each for the diameter, the waist and the end stenosis, shortened by whole lines. A point: its name and velocity, one form. */
  private stentMeta(s: Station, v: StentView, all: boolean): Meta | null {
    const { sid, pt } = s.stent!, d = this.deps, vp = this.vp(), padX = LS.PAD.x, padY = LS.PAD.y;
    if (pt === 'geo') {
      const sets = geoSets(geoLines(sid, v.facts(sid as StentId)));
      const words = sets.map((ls) => encodeGeo(ls));
      const key = `geo|${words[0]}|${vp.w}x${vp.h}`;
      let forms = this.formCache.get(key);
      if (!forms) {
        forms = sets.map((ls, i) => { const b = geoSize(ls, vp, d.measure); return { text: words[i]!, w: Math.ceil((b.w + padX * 2) * 100) / 100, h: Math.ceil((b.h + padY * 2) * 100) / 100 }; });
        this.formCache.set(key, forms);
      }
      return { id: s.id, kind: 'station', station: s, forms, vwUnits: 0, rev: false, say: {}, vkey: words[0]!, ex: NO_EXTRAS, stent: true, pri: all ? 7 : 9 };
    }
    const r = v.read(sid as StentId, pt as 'proximal' | 'mid' | 'distal');
    if (!r) return null;
    const name = pointName(sid, pt as 'proximal' | 'mid' | 'distal', vp.w < STENT_COMPACT);
    const say: Say = { value: '000', unit: 'cm/s' };
    const key = `pt|${s.id}|${name}|${vp.w}x${vp.h}`;
    let forms = this.formCache.get(key);
    if (!forms) {
      const b = boxSize(stationRuns(name, true, false, '000', say), vp, d.measure);
      forms = [{ text: name, w: Math.ceil(b.w * 100) / 100, h: Math.ceil(b.h * 100) / 100 }];
      this.formCache.set(key, forms);
    }
    const ex: Extras = { ...NO_EXTRAS, lens: 'velocity', number: r.number, unit: r.none ? '' : 'cm/s', tint: r.tint, gate: v.sampled(sid as StentId) === pt };
    return { id: s.id, kind: 'station', station: s, forms, vwUnits: 0, rev: false, say, vkey: name, ex, stent: true, pri: 8 };
  }

  private metaOf(s: Station): Meta {
    const rev = !!s.vessel && s.kind !== 'organ' && this.deps.reversed(s.vessel);
    if (s.kind === 'organ' || !this.hasNumber(s)) return { id: s.id, kind: 'station', station: s, forms: this.stationForms(s, rev, '', {}), vwUnits: 0, rev, say: {}, vkey: '', ex: NO_EXTRAS };
    const st = this.state, d = this.deps;
    const P = d.pressure(s.node!);
    const ex = d.extras ? d.extras(s.node!, P, { selected: !!st.picked && s.vessel === st.picked, lit: !!st.tones[s.id], presenting: st.presenting }) : NO_EXTRAS;
    const say = sayOf(ex);
    const vkey = `${say.was ?? ''}|${say.value ?? ''}|${say.unit ?? ''}|${say.delta ?? ''}|${say.alert ?? ''}|${say.note ?? ''}`;
    return { id: s.id, kind: 'station', station: s, forms: this.stationForms(s, rev, vkey, say), vwUnits: 0, rev, say, vkey, ex };
  }
  /** The forms a station can take, widest first (the full name and reading, the short name and reading). `say` is what follows the name (the unit, the badge, the alert: laid out at the widest). */
  stationForms(s: Station, reversed = false, vkey = '', say: Say = {}): Form[] {
    const key = s.id + (reversed ? '|r' : '') + '|' + vkey + '|' + s.name;
    const c = this.formCache.get(key);
    if (c) return c;
    const d = this.deps, vp = this.vp(), forms: Form[] = [];
    const form = (text: string, runs: ReturnType<typeof stationRuns>, organ = false): Form => { const b = boxSize(runs, vp, d.measure, organ); return { text, w: Math.ceil(b.w * 100) / 100, h: Math.ceil(b.h * 100) / 100 }; };
    if (s.kind === 'organ') forms.push(form(s.name.toUpperCase(), [organRun(s.name)], true));
    else {
      // (the name over its earlier reading, in full, then short, then the short name on one line with both; with no room for any, the new reading alone)
      const has = this.hasNumber(s), names = [...new Set([s.name, s.abbr || s.name])], was = has ? say.was : undefined, short = names.at(-1)!;
      const compared = (sy: Say): Form[] => {
        const w0 = `${was!.replace(/\d/g, '0')} to`, runs = (n: string) => stationRuns(n, true, reversed, '00.0', sy);   // (tabular digits: every digit is as wide as a 0)
        const f = form('', runs(w0)), h = Math.ceil((f.h + nameAbove(2, vp)) * 100) / 100, wide = (n: string) => Math.max(f.w, form(n, [nameRun(n)]).w);
        return [...names.map((n): Form => ({ ...f, text: nameOverWas(n, was!), w: wide(n), h, was: true })), { ...form(`${short} ${was} to`, runs(`${short} ${w0}`)), was: true }];
      };
      if (was) forms.push(...compared(say));
      for (const n of names) forms.push(form(n, stationRuns(n, has, reversed, '00.0', say)));
      // (never the number alone: a bare reading says nothing, "5.0" floating in the liver. A name with no room as its short form is left out; Mohammad's play-test, 20 Nov)
      // (the shortenItem: where a label has no room, the unit and the badge go first and the number stays: "Azygos 6.7". Forms here are wider first, so the same steps follow each other.)
      if (has && (say.unit || say.delta || say.alert) && !say.note && !namesQuantity(say.unit ?? '')) {
        const bare: Say = { value: say.value };
        if (was) forms.push(...compared(bare).map((f) => ({ ...f, bare: true })));
        for (const n of names) forms.push({ ...form(n, stationRuns(n, has, reversed, '00.0', bare)), bare: true });
      }
    }
    this.formCache.set(key, forms);
    return forms;
  }

  private anchorOf(m: Meta, u: number, out: Vector3): Vector3 | null {
    const p = m.station.at(u, out), f = m.station.frameAt;
    if (!p || !f) return p;
    // (a name on its organ, the atrium's on the heart, with that organ off the picture stands on the node the frame keeps)
    const a = this.deps.project(p, this.pa), v = this.deps.view();
    const off = a.x < v.x0 || a.x > v.x1 || a.y < v.y0 || a.y > v.y1;
    if (Number.isFinite(a.x) && Number.isFinite(a.y) && off) return out.set(f[0], f[1], f[2]);
    return p;
  }

  /** Advance one frame (the clock's `tags` phase). Returns true while labels still need frames (fading, crossing, or waiting to come back). */
  tick(): boolean {
    if (placementPass && this.solvedPass !== placementPass) {
      this.solvedPass = placementPass;
      this.dirty = true;
    }
    const d = this.deps, now = d.now();
    const dt = this.last < 0 ? 16 : Math.min(clock.hitchCap(100), now - this.last);
    this.last = now;
    const all = d.hidden?.() ? [] : this.active();
    const mo = this.trackDots(all);
    const metas = this.keptExtras(all, mo);
    const next = new Map<string, Meta>();
    for (const m of metas) next.set(m.id, m);
    this.dropUnwanted(next);
    this.trackCatheter(mo);
    const pace = this.pace(now, mo);
    const { view, cathNow, procNow } = this.solveAtRest(now, metas, next, pace);
    const busy = this.stepFades(dt, next, pace, !!(cathNow || procNow));
    const roomBusy = this.drawOut(next, view, pace.hold, dt);
    return busy || pace.hold || this.dirty || this.solveJob !== null || roomBusy || (this.blockedAt >= 0 && now - this.blockedAt < BLOCKED_SAYS.afterMs + 50);
  }

  /** 1. Where the dots are this frame, and how the picture moved (a cut, a hand, a glide or a drift). */
  private trackDots(all: Meta[]): Motion {
    const d = this.deps;
    // 1. where the dots are. A dot that jumped (a cut, a dive's far end) hides everything until the picture is still; a dot that moved by a little (a hand on the picture, the camera in flight) is carried:
    // every label keeps its place beside it, re-projected each frame.
    let moved = this.firstTick, cutDot = false;
    const byHand = this.hand.step(d.hand?.(), d.cameraMoving());   // (a pinch, a pan, the wheel: continuous, however far a dot goes in one frame)
    let drifting = false;
    let following = d.cameraMoving();   // (a slide's glide carries the labels exactly as a hand does: they ride it and are placed again where it lands)
    this.firstTick = false;
    const anchors = new Map<string, { x: number; y: number }>();
    for (const m of all) {
      const p = this.anchorOf(m, m.station.u0, this.at);
      if (!p) continue;
      const a = d.project(p, { x: 0, y: 0 });
      if (!Number.isFinite(a.x) || !Number.isFinite(a.y)) continue;   // (a dot behind the camera or at its plane has no place on the screen: it is not placed, never placed at a number that is not one)
      anchors.set(m.id, a);
      const was = this.anchors.get(m.id);
      if (!was) this.dirty = true;   // (a station that comes in is placed when the picture is still; the others are not cut by it)
      else if (isCut(Math.hypot(was.x - a.x, was.y - a.y), FOLLOW_JUMP, byHand)) { moved = true; cutDot = true; }   // (a dot that jumped is a cut, not a hand: the names leave and return)
      else if (Math.abs(was.x - a.x) > 0.35 || Math.abs(was.y - a.y) > 0.35) following = true;
      if (was && (Math.abs(was.x - a.x) > REST_PX || Math.abs(was.y - a.y) > REST_PX)) drifting = true;   // (a slow drag moves a dot by less than 0.35 px a frame and never counts as following: still not at rest)
    }
    if (cutDot && !this.cutAnchors) this.cutAnchors = this.anchors;   // (the places the dots stood at before the cut: the fading names keep them)
    this.anchors = anchors;
    return { moved, following, drifting, byHand };
  }

  /** Zoomed in, the extra stations that have room round their dot. */
  private keptExtras(all: Meta[], mo: Motion): Meta[] {
    const d = this.deps, anchors = this.anchors, { byHand, following } = mo;
    // zoomed in, the other stations stand where 80 px round their dot is free of every other (they appear as the zoom makes room)
    let metas = all;
    if (all.some((m) => m.extra)) {
      const compact = d.vp().w < COMPACT_W, base = all.filter((m) => !m.extra).map((m) => m.id);
      const kept = new Set(keepExtras(all.filter((m) => m.extra).map((m) => m.id), anchors, base, extraRoom(compact)));
      // (while a hand turns or the camera glides, an extra name that stood keeps standing: the room round its dot is judged again once the picture is still, never mid-turn, where the
      //  iliac vein's name faded as the azygos' dot came near, 4 Dec)
      if (byHand || following) for (const id of this.extrasKept) if (all.some((m) => m.extra && m.id === id)) kept.add(id);
      this.extrasKept = [...kept];
      metas = all.filter((m) => !m.extra || kept.has(m.id));
    } else this.extrasKept = [];
    return metas;
  }

  /** The labels no longer asked for go at once; the key goes with the slide that showed it. */
  private dropUnwanted(next: ReadonlyMap<string, Meta>): void {
    // a label that is no longer asked for goes at once (it fades out where it stands); the ones that come in wait for the picture to be still
    for (const id of this.wants.keys()) if (id !== 'key' && !next.has(id)) { this.wants.delete(id); this.dirty = true; }
    // The key belongs to the slide that shows it: when the slide has none (state.key null) it is no longer asked for and eases out where it stands, with the slide's own fade. It was the one
    // want that loop skipped and nothing else removed, so the lens key of one slide stayed on the figure, over everything, across every slide after it (Mohammad, 22 Nov: "the lens legend sticks around").
    if (!this.state.key && this.wants.delete('key')) this.dirty = true;
  }

  /** The catheter's two points move with the picture too: a jump is a cut, a slide is carried. */
  private trackCatheter(mo: Motion): void {
    const d = this.deps, byHand = mo.byHand;
    const pr = this.state.proc, got = pr ? (pr.points(this.cTip, this.cAhead) ? 2 : 0) : d.cathere(this.cTip, this.cAhead, this.state.cath === 'blocked');
    const tipPx = got ? d.project(this.cTip, { x: 0, y: 0 }) : null, aheadPx = got ? d.project(this.cAhead, { x: 0, y: 0 }) : null;
    const nowTip: [number, number] | null = tipPx ? [tipPx.x, tipPx.y] : null, nowAhead: [number, number] | null = aheadPx ? [aheadPx.x, aheadPx.y] : null;
    // The same two rules as for every dot above: a point that jumped (a cut: it appeared, vanished or leapt) hides the cards until the picture is still; a point that moved by a little (a tilt, the
    // camera following the tip, the scope bending) is CARRIED: the cards ride it (`show.ride`, below) and are placed again at rest. This was `moved` for any 0.35 px, so a tilt or a follow made every
    // card fade out and come back, over and over (Mohammad, 20 Nov: the FHVP, WHVP, HVPG and EUS-PPG callouts "keep flashing in and out of existence").
    const cutPt = (a: [number, number] | null, b: [number, number] | null) => (a === null) !== (b === null) || (!!a && !!b && isCut(Math.hypot(a[0] - b[0], a[1] - b[1]), FOLLOW_JUMP, byHand));
    const slidPt = (a: [number, number] | null, b: [number, number] | null) => !!a && !!b && (Math.abs(a[0] - b[0]) > 0.35 || Math.abs(a[1] - b[1]) > 0.35);
    // Only a point a card points to can cut. The point ahead of the tip belongs to the WHVP and the stack; the FHVP's tag and a blocked vein's words stand at the tip alone. The route's ahead point leaps by
    // 150 px when the tip crosses into the next part of the route (the end of the part it is in, layer.ts aheadAt), and that leap was a "cut" that faded the tip's own tag out and back for as long as the
    // catheter moved (Mohammad, 23 Nov: "Occluded and No reading flicker as the catheter moves"; the live replay in tests/blocked-tag-steady.test.ts).
    const kindsNow = pr ? pr.kinds : calloutsFor(this.state.cath), usesAhead = kindsNow.some((k) => k !== 'f');
    // How far the catheter has come (`got`) changes as the balloon goes up and down, and that was a cut for every card on show: the FHVP, which stays where it was taken while the balloon seals (Next) or lets down (Back), faded
    // out and came back 270 ms later, a flicker of a card that never moved. Only a card the change takes away, or the first one to come, is a cut; a card that comes with it (the WHVP when the balloon is up) is an arrival of its own.
    const avail = new Map<CalloutKind, boolean>(kindsNow.map((k) => [k, got >= calloutNeeds(k)]));
    let reach = false;
    for (const [k, on] of avail) { const was = this.cAvail.get(k); if (was !== undefined && was !== on && (!on || k === 'f')) reach = true; }
    this.cAvail = avail;
    if (cutPt(nowTip, this.cTipPx) || (usesAhead && cutPt(nowAhead, this.cAheadPx)) || reach) { mo.moved = true; if (!this.cutCard) this.cutCard = { tip: this.cTipPx, ahead: this.cAheadPx }; }
    else if (slidPt(nowTip, this.cTipPx) || (usesAhead && slidPt(nowAhead, this.cAheadPx))) mo.following = true;
    this.cTipPx = nowTip; this.cAheadPx = nowAhead; this.cGot = got;
  }

  /** How long the picture has been still: whether labels hold, rest, or are behind the loading cover. */
  private pace(now: number, mo: Motion): Pace {
    const { moved, following, drifting } = mo;
    // A picture that moved places its labels again once it is still: the solve judges screen positions (cards, other labels, the vessels' lines), and none of them is in the signature below. Without
    // this a solve made while the camera stood somewhere else (the dive's far end, where every dot is off the screen and nothing can be placed) was kept for ever after the camera came back, and every
    // name stayed gone until a card happened to change (Mac play-test, 19 Nov: sinusoid back to Anatomy, 10+ seconds with no names).
    if (moved) { this.lastMove = now; this.dirty = true; }
    // a hand on the picture, or the camera in flight: the labels ride their dots (drawn below from the dots' own 3D points), and are solved again once it is still
    if (following) { this.lastFollow = now; this.dirty = true; }
    if (following || drifting) this.lastDrift = now;
    // (behind the loading cover nobody sees a fade or a settle: the labels are solved and fully in at once, so the cover lifts on the first frames instead of waiting out easings
    // meant for a visible picture; Mac warm start, 26 Nov: 1.1 s between the first draw and the lift)
    const covered = coveredLook();
    const hold = !covered && now - this.lastMove < FADE.settleMs;
    const resting = covered || now - this.lastFollow >= FOLLOW_MS;
    // a catheter against a blocked vein says "Occluded" at its tip, then, once its pushes have failed, "No reading" (cath-show.ts BLOCKED_SAYS): counted from when the words are first up
    if (this.state.cath !== 'blocked' || this.state.proc) this.blockedAt = -1;
    else if (this.cGot >= 1 && !hold && this.blockedAt < 0) this.blockedAt = now;
    this.blockSay = this.blockedAt >= 0 && now - this.blockedAt >= BLOCKED_SAYS.afterMs ? BLOCKED_SAYS.then : BLOCKED_SAYS.first;
    return { covered, hold, resting };
  }

  /** 2. Solve once the picture is still and something changed (the labelled set, a card, the view, the words). */
  private solveAtRest(now: number, metas: Meta[], next: ReadonlyMap<string, Meta>, { hold, resting }: Pace): { view: Box; cathNow: LabelState['cath'] | null; procNow: LabelState['proc'] | null } {
    const d = this.deps;
    // the set of labelled things changed: solve again (its key is built only when a rest compares it: 19 Dec review C-6, no long strings in a moving frame)
    const setSig = (): string => { let k = ''; for (const m of metas) k += m.id + (m.rev ? '~' : '') + ':' + m.vkey + (m.optional ? '?' : '') + ','; return k; };
    const view = d.view(), claims = d.claims?.() ?? [], blockers = [...d.blockers(), ...claims];
    this.dock = this.keyDock();
    const keyBox = this.dock?.box ?? null;
    setKeyRoom(keyBox);   // (the Doppler probe keeps off the key as it keeps off a card)
    if (keyBox) blockers.push(keyBox);
    // a card stands only where what it points at exists: in the Anatomy. In another view it eases out (the cards' own 240 ms) instead of being clamped to the screen's edge
    const here = d.anatomy ? d.anatomy() : true;
    const cathNow = here ? this.state.cath : null, procNow = here ? this.state.proc : null;
    const cathSig = (here ? '' : 'away|') + (this.state.cath || this.state.proc ? `${this.state.proc?.sig ?? ''}|${this.cGot}|${this.cTipPx ? Math.round(this.cTipPx[0]) + ',' + Math.round(this.cTipPx[1]) : '-'}|${this.cAheadPx ? Math.round(this.cAheadPx[0]) + ',' + Math.round(this.cAheadPx[1]) : '-'}` : '');
    const sigNow = (): string => cathSig + '|' + shapeOf(this.cathText()) + '|' + (keyBox ? boxKey(keyBox) : '-') + '|' + setSig() + '|' + boxKey(view) + '|' + blockers.map(boxKey).join(';')
      + '|' + (d.leads?.() ?? []).map((l) => l.map(Math.round).join(',')).join(';')
      + '|' + [...this.state.named].sort().join(',') + [...this.state.shown].sort().join(',') + this.state.cath + (this.state.proc?.sig ?? '');
    // A new card (or a new view or card box) comes in while the points slide (a tilt, a follow, the scope bending), which never rests: the reading cards ride their points (`show.ride`), so they are placed
    // now, without the names, which keep waiting for the picture to be still. Without this a card that came while anything slid waited for ever and never appeared (EUS-PPG's PV and HV, 21 Nov).
    // No reading cards are wanted (the slide went, the run ended, the view left the body): they ease out NOW. Waiting for a rest to say so left the old ones wanted
    // for as long as the camera glides, and they came back at their last screen place, frozen while the anatomy moved (25 Nov, the zoom from the EUS-PPG slide to the next).
    // Pure and cheap: nothing is placed.
    if (!cathNow && !procNow && this.show.wanting) this.show.clear();
    if (!hold && !resting && (cathNow || procNow)) {
      const cs = `${this.state.proc?.sig ?? ''}|${this.state.cath ?? ''}|${here ? 1 : 0}|${this.cGot}|${shapeOf(this.cathText())}|${keyBox ? boxKey(keyBox) : '-'}|${boxKey(view)}|${blockers.map(boxKey).join(';')}`;
      if (cs !== this.cardSig) {
        this.cardSig = cs;
        this.show.solve({ vp: d.vp(), cath: cathNow, measure: d.measure, band: this.cathBand(view), blockers, bands: cathNow || procNow ? vesselBands((p, o) => d.project(p, o), d.drawn) : [], tip: this.cTipPx, ahead: this.cAheadPx, got: this.cGot, text: this.cathText(), ...(procNow ? { kinds: procNow.kinds, kickers: procNow.kickers, tones: procNow.tones, ...(procNow.mid ? { mid: true } : {}) } : {}) });
      }
    }
    const sig = !hold && resting ? sigNow() : this.sig;
    if (!hold && resting && (this.dirty || sig !== this.sig || (this.settleSolve && now - this.lastDrift >= FOLLOW_MS))) {
      // (Plan 27b) A label keeps the spot it stands at while the picture is still moving, as long as that spot is legal; the free re-solve is made once it has come to rest, with the tuned STAY.
      const still = now - this.lastDrift >= FOLLOW_MS;
      this.sig = sig; this.dirty = false; this.settleSolve = !still;
      for (const [id, m] of next) this.metas.set(id, m);
      // the catheter's cards stand first (cath.ts: the placing, clear of the cards and the key); the stations keep clear of them
      this.show.solve({ vp: d.vp(), cath: cathNow, measure: d.measure, band: this.cathBand(view), blockers, bands: cathNow || procNow ? vesselBands((p, o) => d.project(p, o), d.drawn) : [], tip: this.cTipPx, ahead: this.cAheadPx, got: this.cGot, text: this.cathText(), ...(procNow ? { kinds: procNow.kinds, kickers: procNow.kickers, tones: procNow.tones, ...(procNow.mid ? { mid: true } : {}) } : {}) });
      // (a placement is a job: it runs on in the next frames when it does not fit this frame's share (deps.solveBudgetMs); a newer one replaces one still running)
      // (the probe's footprint is a room the names keep out of but a sampled vessel's name reaches into, as a ring's do (solver `encircled`);
      //  as a plain wall it dropped "Left portal vein" on the iPhone, TIPS Doppler 8, capture 94f3447 item 8)
      this.solveJob = new SolveJob(this.solveSteps(metas, view, [...blockers.filter((b) => !claims.includes(b)), ...this.show.boxes], still ? STAY : Infinity, keyBox, claims));
    }
    if (this.solveJob) {
      const t0 = d.now(), job = this.solveJob;
      if (job.run(d.solveBudgetMs ?? Infinity, d.solveNow) !== null) this.solveJob = null;
      this.solveMs = d.now() - t0; this.solveStepMs = job.worstStep;
    } else { this.solveMs = 0; this.solveStepMs = 0; }
    for (const [id, m] of next) this.metas.set(id, m);   // (the words the label says now; the place it was solved at is in the fader)
    return { view, cathNow, procNow };
  }

  /** 3. Fades (the catheter's cards have their own: the timings). Returns true while one moves. */
  private stepFades(dt: number, next: ReadonlyMap<string, Meta>, { covered, hold }: Pace, cathOn: boolean): boolean {
    this.show.setText(this.cathText(), hold || !cathOn);   // (frozen on the outgoing slide's numbers while the cards fade: the next patient's do not belong on them)
    if (!hold) this.cutCard = null;   // (still again: the cards ride the picture as it is now)
    this.show.ride(this.cutCard ? this.cutCard.tip : this.cTipPx, this.cutCard ? this.cutCard.ahead : this.cAheadPx);
    const fadeDt = covered ? COVERED_DT : dt;
    this.refreshLooks(next);
    return anyMoving(this.fader.step(fadeDt, this.wants, hold), this.show.step(fadeDt, hold));   // (both step every frame: `||` froze the catheter cards while a label faded)
  }

  /** 4. What to draw: each shown label at its spot, following its dot. Returns true while a label eases for room or ring. */
  private drawOut(next: ReadonlyMap<string, Meta>, view: Box, hold: boolean, dt: number): boolean {
    const d = this.deps;
    if (!hold) this.cutAnchors = null;   // (the names are gone by the time hold ends, FADE.settleMs >= outMs: they come back riding their dots, whether or not the picture is still. Held until `resting` they stood at the old places while the camera still moved)
    const frozen = this.cutAnchors;
    this.out.length = 0;
    const roomBlk = [...d.blockers()];
    // The names drawn so far this frame (highest rank first) stand in the way of the next: a name carried over another (a spleen that grows under STOMACH, a camera that moves one dot more than its neighbour) fades out whole
    // and back once clear, as it does for a card. The solver keeps them apart at rest; this keeps them apart on the screen.
    const nWalls = roomBlk.length;
    this.taken.length = 0;
    let roomBusy = false;
    // (while the printed notes take their pictures, the organs' silhouettes as the camera sees them now: organPaperAt)
    let paperSil: Silhouettes | null = null;
    const paperTo: To2Screen = (x, y, z) => { const p = d.project(this.tmp2.set(x3(x), y3(y), z), { x: 0, y: 0 }); return [p.x, p.y]; };
    for (const [id, s] of paperOrder(this.fader.frame, (k) => (this.metas.get(k) ?? next.get(k))?.station.kind === 'organ')) {
      if (s.alpha <= 0) continue;
      if (id === 'key') {
        this.out.push({ id, kind: 'key', alpha: s.alpha, mix: 1, ringAlpha: s.alpha, x: s.p.dx, y: s.p.dy, w: s.p.w, h: s.p.h, form: 0, word: '', value: '', tone: null, dot: null, anchor: null, rev: false, unit: '', delta: '', up: false, alert: '', note: '', pad: { x: 0, y: 0 }, leader: null, dock: this.dock });
        continue;
      }
      const m = this.metas.get(id) ?? next.get(id);
      if (!m) continue;
      const au = s.from ? s.from.p.au + (s.p.au - s.from.p.au) * s.mix : s.p.au;
      const p = this.anchorOf(m, s.p.au, this.at);
      const pr = s.from ? this.anchorOf(m, au, this.at2) : p;
      if (!p || !pr) continue;
      const fz = frozen?.get(id), a = fz ?? d.project(p, this.pt);
      const ax = a.x, ay = a.y;
      const ring = s.from && !fz ? d.project(pr, this.pt2) : a;
      // (on paper an organ's caption stands on its own organ's middle, its anchor there, or is left out where an organ in front covers that point (design lead, 15 Dec 2026:
      // KIDNEY printed on the left gastric vein, RIGHT ATRIUM on the IVC); the screen keeps the placed positions: organ-screen.ts organPaperAt)
      const onPaper = notesNames.on && m.station.kind === 'organ' && !!m.station.atPlane ? organPaperAt(m.station.name, paperSil ??= silhouettes(paperTo)) : null;
      if (onPaper?.hidden) continue;
      const box = onPaper ? { x0: onPaper.x - s.p.w / 2, y0: onPaper.y - s.p.h / 2, x1: onPaper.x + s.p.w / 2, y1: onPaper.y + s.p.h / 2 } : boxOf(s.p, ax, ay);
      // a label that comes to stand under a card or past the edge (carried by the camera, or a card sliding in) fades out whole and back once clear: never seen cut
      roomBlk.length = nWalls;
      for (const t of this.taken) roomBlk.push(t);
      const ra = this.room.of(id, box, view, roomBlk, dt);
      if (ra > 0) this.taken.push(box);
      if (ra > 0 && ra < 1) roomBusy = true;
      if (ra <= 0) continue;   // (invisible: nothing to draw, the layer hides it)
      const dim = this.state.named.size > 0 && !this.isNamed(m) && !isStream(id) ? s.dim : 0;
      const organ = m.station.kind === 'organ';
      const pad = organ ? { x: LS.ORGAN.padX, y: LS.ORGAN.padY } : { x: LS.PAD.x, y: LS.PAD.y };
      const leader = s.p.leader && !organ ? leaderGeom(ax, ay, { x0: box.x0 + pad.x, y0: box.y0 + pad.y, x1: box.x1 - pad.x, y1: box.y1 - pad.y }) : null;
      const wantRing = !!leader, was = this.ringK.get(id) ?? (wantRing ? 1 : 0);
      const rk = Math.min(1, Math.max(0, was + (wantRing ? dt : -dt) / FADE.outMs));
      this.ringK.set(id, rk);
      if (rk !== (wantRing ? 1 : 0)) roomBusy = true;
      const ringed = !organ && rk > 0;
      const alpha = labelOpacity(smootherstep(s.alpha * ra), dim);   // (the fade runs linear in time on the clock; it is drawn on the one in-out curve, so a label leaves and arrives softly at both ends: a dive's exit included)
      const snap = s.snap as Snap | undefined;
      const form = m.forms[s.p.form];
      const say = this.live(m, snap);
      this.out.push({
        id, kind: m.kind, alpha, mix: s.mix, ringAlpha: alpha * rk, x: box.x0, y: box.y0, w: s.p.w, h: s.p.h, form: s.p.form, word: snap?.word ?? form?.text ?? '',
        value: this.valueOf(m), whole: this.wholeOf(m),
        tone: snap ? snap.tone : this.state.tones[m.station.id] ?? null, dot: ringed ? { x: ring.x, y: ring.y } : null, anchor: onPaper ? { x: onPaper.x, y: onPaper.y } : { x: ring.x, y: ring.y },
        vw: organ ? 0 : this.halfWidths.get(id) ?? 0, rev: snap ? snap.rev : !!m.rev, pad, ...say, bare: m.station.kind === 'organ' || !this.hasNumber(m.station),
        leader,
      });
      if (s.from) {
        // the picture the label is leaving: its own box about its own dot, fading out as the new one fades in
        const f = s.from, fs = f.snap as Snap | undefined;
        const fp = this.anchorOf(m, f.p.au, this.tmp);
        if (fp) {
          const fa = d.project(fp, this.pt2), fbox = boxOf(f.p, fa.x, fa.y), fform = m.forms[f.p.form];
          this.out.push({
            id: id + GHOST, kind: m.kind, alpha, mix: s.oldMix, ringAlpha: 0, ghost: true, x: fbox.x0, y: fbox.y0, w: f.p.w, h: f.p.h, form: f.p.form, word: fs?.word ?? fform?.text ?? '',
            value: this.valueOf(m), whole: this.wholeOf(m),
            tone: fs ? fs.tone : this.state.tones[m.station.id] ?? null, dot: null, anchor: { x: fa.x, y: fa.y }, rev: fs ? fs.rev : !!m.rev, pad, ...this.live(m, fs),
            leader: f.p.leader && !organ ? leaderGeom(fa.x, fa.y, { x0: fbox.x0 + pad.x, y0: fbox.y0 + pad.y, x1: fbox.x1 - pad.x, y1: fbox.y1 - pad.y }) : null,
          });
        }
      }
    }
    this.room.prune(this.fader.frame);
    for (const id of this.ringK.keys()) if (!this.fader.frame.has(id)) this.ringK.delete(id);
    return roomBusy;
  }

  /** What a label says beside its name, drawn: the words it had when it was placed (its box is that wide), the number and the badge's text from now. A form that has let the unit, badge and alert go says none of them. */
  private live(m: Meta, snap: Snap | undefined): Pick<Draw, 'unit' | 'delta' | 'deltaWhole' | 'up' | 'alert' | 'note' | 'tint' | 'gate' | 'geo' | 'plain'> {
    const sx = { tint: !snap || snap.tinted ? m.ex.tint ?? '' : '', gate: snap ? snap.gate : !!m.ex.gate, geo: m.station.stent?.pt === 'geo', plain: !!snap?.plain };
    if (snap?.bare) return { unit: '', delta: '', up: false, alert: '', note: '', ...sx };
    // (a stent point with no flow says "No flow" and no unit)
    const unit = m.stent && !m.ex.unit ? '' : snap ? snap.unit : m.say.unit ?? '', alert = snap ? snap.alert : m.say.alert ?? '', note = snap ? snap.note : m.say.note ?? '';
    const hasDelta = snap ? snap.delta : !!m.say.delta;
    let delta = '', up = false, raw: number | undefined;
    if (hasDelta) {
      if (m.ex.delta) { this.lastDelta.set(m.id, { text: m.ex.delta, up: m.ex.up, ...(m.ex.deltaRaw != null ? { raw: m.ex.deltaRaw } : {}) }); delta = m.ex.delta; up = m.ex.up; raw = m.ex.deltaRaw; }
      else { const l = this.lastDelta.get(m.id); if (l) { delta = l.text; up = l.up; raw = l.raw; } }
    }
    const deltaWhole = delta ? signedWhole(raw) : undefined;
    return { unit, delta, up, alert, note, ...sx, ...(deltaWhole ? { deltaWhole } : {}) };
  }

  /** What a label wears now besides its words (the fader crosses over a change of it). */
  private lookOf(m: Meta): Pick<Snap, 'tone' | 'tinted' | 'gate'> { return { tone: this.state.tones[m.station.id] ?? null, tinted: !!m.ex.tint, gate: !!m.ex.gate }; }

  /** The look each wanted label wears now, every frame (the tone, tint and gate change without a new placement): a changed one gets a new picture, and the fader crosses from the old. */
  private refreshLooks(next: ReadonlyMap<string, Meta>): void {
    for (const [id, w] of this.wants) {
      const m = next.get(id) ?? this.metas.get(id), was = w.snap as Snap | undefined;
      if (!m || !was) continue;
      const now = this.lookOf(m);
      if (now.tone !== was.tone || now.tinted !== was.tinted || now.gate !== was.gate) w.snap = { ...was, ...now };
      const ws = w.snap as Snap; w.look = lookKey(ws.tone, ws.tinted, ws.gate, ws.plain);
    }
  }

  private isNamed(m: Meta): boolean {
    const st = this.state;
    if (st.named.has(m.station.id)) return true;
    return !!m.say.was || (!!st.picked && m.station.vessel === st.picked);
  }

  /** The reading whole, from its raw value (Draw.whole). */
  private wholeOf(m: Meta): string | undefined {
    if (!this.hasNumber(m.station)) return undefined;
    const raw = m.ex.number != null ? m.ex.raw : m.station.node ? this.deps.pressure(m.station.node) : undefined;
    if (raw == null || !Number.isFinite(raw)) return undefined;
    return m.ex.lens === 'delta' ? signedWhole(raw) : String(Math.round(raw));
  }
  private valueOf(m: Meta): string {
    if (!this.hasNumber(m.station)) return '';
    if (m.ex.number != null) return m.ex.number;
    const d = this.deps;
    return m.station.node ? fmtPressure(d.pressure(m.station.node), null, false) : '';
  }

  /** What the last tick spent in the placement's steps, and the longest single step of the job it ran (ms): ?perf's "solve" and "solve step" laps. */
  solveMs = 0; solveStepMs = 0;
  /** The placement in progress (tick), or null. */
  private solveJob: SolveJob<true> | null = null;
  /** Whether a placement is still being worked out over frames (the layer keeps asking for frames meanwhile). */
  get solving(): boolean { return this.solveJob !== null; }
  /** The names' placement, in steps a frame's share can end at (the solver's own, solver.ts solveSteps):
   *  the wants are replaced only when it is done, so the names standing keep their places meanwhile. */
  private *solveSteps(metas: Meta[], view: Box, blockers: Box[], stay: number, keyBox: Box | null, encircled: readonly Box[] = []): Generator<void, true, void> {
    const d = this.deps;
    const items: Item[] = [];
    const lines: [number, number, number, number][] = [];
    const named = this.state.named;
    // the organs' silhouettes on the screen now (only when an organ is named: the figure's names, Figure > Labels)
    let sil: Silhouettes | null = null;
    const to: To2Screen = (x, y, z) => { const p = d.project(this.tmp2.set(x3(x), y3(y), z), { x: 0, y: 0 }); return [p.x, p.y]; };
    for (const m of metas) {
      // (a step ends after each name's setup: a station's path, an organ's silhouettes and spots were all made before the first yield, one 56 to 87 ms step)
      yield;
      const a = this.anchors.get(m.id);
      if (!a) continue;
      const path: [number, number][] = [];
      let vw = 3;
      if (m.station.slides) {
        for (let i = 0; i < PATH_SAMPLES; i++) { const q = m.station.at(i / (PATH_SAMPLES - 1), this.tmp); const r = d.project(q, { x: 0, y: 0 }); path.push([r.x, r.y]); }
        for (let i = 1; i < path.length; i++) lines.push([path[i - 1][0], path[i - 1][1], path[i][0], path[i][1]]);
        vw = vesselHalfWidthPx(m.station, d.project, this.tmp, this.tmp2);
      }
      this.halfWidths.set(m.id, vw);
      const picked = this.state.picked && m.station.vessel === this.state.picked;
      const isNamed = named.has(m.station.id);
      const organ = m.station.kind === 'organ' && !!m.station.atPlane;
      if (organ && !sil) { yield; sil = yield* silhouettesSteps(to); yield; }
      const s0 = sil;
      // (an organ's other spots: worked out once per name, a column of the search a step, then projected)
      const spots = organ && s0 ? yield* spotOffsetsSteps(m.station.name, m.station.atPlane!, to) : null;
      // (a name nobody asked for never stands on a vessel, `offVessels`; a stent's labels stand with the stent a procedure put in, as the reader's own choice, and keep the old rule)
      items.push({
        id: m.id, ax: a.x, ay: a.y, au: m.station.u0, path: path.length ? path : undefined, ...(m.station.rests ? { rests: m.station.rests } : {}), ...(m.station.kind !== 'organ' ? { pad: LS.PAD } : {}), forms: m.optional ? m.forms.slice(0, 1) : m.forms,
        pri: picked ? 300 : isNamed ? 100 + (m.pri ?? m.station.pri) : m.optional ? 1 : m.pri ?? m.station.pri, must: !!picked || isNamed || !!m.must || this.state.shown.has(m.station.id), ...(m.optional ? { optional: true } : {}), ...(!m.stent && !picked && !isNamed && !this.state.shown.has(m.station.id) ? { offVessels: true } : {}), dirs: m.station.dirs, region: m.station.kind === 'organ', vw,
        ...(organ && s0 && spots ? { spots, onOther: (b: Box) => onOtherOrgan(m.station.name, s0, b), otherShare: (b: Box) => shareOnOther(m.station.name, s0, b) } : {}),
      });
      // (an organ's name steps beside its organ when its vessels cross every spot on it, before it gives way: organ-screen.ts organBox)
      const bx = organ && s0 ? organBox(m.station.name, s0) : null;
      if (bx) items[items.length - 1]!.beside = bx;
    }
    // every vessel the figure draws is a line a name keeps off (the named ones' courses above, the rest here). With no name to place (the Lobule and the Sinusoid hide the figure's names)
    // there is nothing to keep off them: projecting every course was a 23 to 31 ms step on the phone there (?perf at 2cbdb6c9, frames 1752, 2008, 2396)
    if (d.drawn && items.length) {
      lines.length = 0;
      for (const l of yield* vesselLinesSteps((p, o) => d.project(p, o), d.drawn)) lines.push(l);
    }
    // (?capwhy: for each label that stands on a leader, how many of its near spots each rule threw out and who stood in the way, to find what pushed it away)
    const why = typeof location !== 'undefined' && /[?&]capwhy\b/.test(location.search) ? new Map<string, Record<string, number>>() : undefined;
    if (!placementPass) for (const it of items) {
      const st = this.fader.frame.get(it.id);
      if (st && st.alpha > 0 && st.ref.form >= 0) it.was = { form: st.ref.form, dx: st.ref.dx, dy: st.ref.dy, au: st.ref.au };
    }
    const leads = (this.deps.leads?.() ?? []).map((l) => [l[0], l[1], l[2], l[3]] as [number, number, number, number]);
    const input: SolveInput = { items, view, blockers, lines, stay, leaderLineCost: LEADER_LINE_COST, leads, ...(encircled.length ? { encircled } : {}), ...(why ? { why } : {}) };
    yield;
    const unit = keyUnit(this.state.key), slide = this.sized.slide, says = new Map(metas.map((m) => [m.id, m] as const));
    let got = yield* solveUnits(input, new Map(metas.map((m) => [m.id, m.forms] as const)), unit);
    // (a lecture-room screen: a number lost to the larger words is asked for again at the laptop's size; room-size.ts)
    const lost = readingsLost(got, says);
    if (this.sized.worth(lost, d.vp())) {
      this.sized.plain(true); this.formCache.clear();
      const small = new Map(this.active().map((m) => [m.id, m.forms] as const)), again = yield* solveUnits(withForms(input, small), small, unit);
      if (this.sized.slide === slide && readingsLost(again, says) < lost) got = again; else { this.sized.plain(false, lost); this.formCache.clear(); }
    }
    const res = got.res; this.solvedFrom = got.input;
    if (why) for (const p of res.placed) if (p.leader) console.info('[anatomy-labels]', p.id, 'form', p.form, 'dx,dy', Math.round(p.dx), Math.round(p.dy), 'near spots lost to', JSON.stringify(why.get(p.id) ?? {}));
    this.dropped = res.dropped; this.hiddenIds = res.hidden;
    const wants = new Map<string, Want>();
    this.skipped = res.skipped; this.crossed = res.crossed;
    // (a placement's `form` indexes the forms of the items it was solved from: the unit rule solves again with only
    //  the bare or only the whole forms, so the index is read there, never in the meta's full list)
    const solved = new Map(this.solvedFrom?.items.map((it) => [it.id, it.forms] as const));
    for (const p of res.placed) {
      const m = this.metas.get(p.id);
      const dim = !!m && named.size > 0 && !this.isNamed(m) && !isStream(p.id);
      const f = (solved.get(p.id) ?? m?.forms)?.[p.form];
      const say = m?.say ?? {}, plain = !!this.vp().plain, word = f?.text ?? '';
      const snap: Snap | undefined = m && { word, unit: say.unit ?? '', delta: !!say.delta, alert: say.alert ?? '', note: say.note ?? '', rev: !!m.rev, bare: !!f?.bare, plain, ...this.lookOf(m) };
      wants.set(p.id, { p, dim, key: m ? `${p.form}|${m.vkey}|${m.rev ? 1 : 0}` : '', look: m ? lookKey(snap!.tone, snap!.tinted, snap!.gate, snap!.plain) : '', snap });
    }
    this.wants = wants;
    if (keyBox) this.wants.set('key', { p: { id: 'key', form: 0, dx: keyBox.x0, dy: keyBox.y0, w: keyBox.x1 - keyBox.x0, h: keyBox.y1 - keyBox.y0, leader: false, au: 0.5 }, dim: false });
    return true;
  }

  /** The room the catheter's cards use: the figure's free room (between the cards the screen carries), inside the view (the `lim` and `top`: the
   *  free band's edges, which also say whether the stack is tight). */
  private cathBand(view: Box): Box {
    const f = this.deps.free();
    const b = { x0: Math.max(f.x0, view.x0), y0: Math.max(f.y0, view.y0), x1: Math.min(f.x1, view.x1), y1: Math.min(f.y1, view.y1) };
    return b.x1 - b.x0 > 40 && b.y1 - b.y0 > 40 ? b : view;
  }
  /** The readings as the cards print them now: the free and wedged pressures, and the HVPG they give. */
  cathText(): CathText {
    if (this.state.proc) return this.state.proc.text;
    if (this.state.cath === 'blocked') return { f: '', w: '', h: '', hv: null, say: this.blockSay };
    // (the engine says the wedge is not isolated, hvpgValid 0, while the balloon stands wedged: the tip says so in words and no pressure is printed)
    if (this.state.cath === 'wedge' && this.deps.reading(HV_VALID_KEY) === 0) return { f: '', w: '', h: '', hv: null, say: NOT_ISOLATED_SAY };
    const r = this.deps.reading.bind(this.deps), f = (v: number | null) => fmtPressure(v, null, false);
    return { f: f(r('fhvp')), w: f(r('whvp')), h: f(r('hvpg')), hv: r('hvpg') };
  }
  /** The catheter's cards this frame (cath-show.ts): written by the layer as transform and opacity. */
  get cath(): CathFrame { return this.show.frame; }
  /** The boxes the catheter's cards take (a test judges them against the cards and the view). */
  cathBoxes(): Box[] { return this.show.boxes; }
  /** The cards themselves (no pointer's run). */
  cathCards(): Box[] { return this.show.cards; }
}

export { calloutsFor };
export type { CalloutKind };

/** A change rounded once from its raw value to a whole number, signed as the label signs it ("+3", "\u22122"), "0" for none; undefined where there is no raw value. */
export function signedWhole(raw: number | undefined): string | undefined {
  if (raw == null || !Number.isFinite(raw)) return undefined;
  const r = Math.round(raw);
  return r === 0 ? '0' : `${r > 0 ? '+' : '\u2212'}${Math.abs(r)}`;
}
