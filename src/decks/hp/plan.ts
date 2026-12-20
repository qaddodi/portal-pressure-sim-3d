// A copied the original slide, planned for the 3D app: its camera shot, its view, its colour lens, the stations its words name, and what it needs from other batches.
// Nothing here is typed per slide: every field is derived from the original deck's own fields (src/decks/hp/data/*.copied.ts), so a deck changed in the original and copied
// again is planned again, and a slide that asks for something this file cannot place fails a test instead of being dropped.
import { TORSO_NAMES, type Shot } from '../../scene/camera/shots.ts';
import type { LobuleCam } from '../../scene/lobule/shots.ts';
import { DEFAULT_LENS, LENS_IDS, type LensId } from '../../scene/lenses/model.ts';
import { STATIONS, TERM_STATIONS } from '../../scene/labels/stations.ts';
import { RES_KEYS, type ResKey } from '../../scene/circuit/res-model.ts';
import { camPlan, slideCam, turnedShot, type CamPlan } from './cams.ts';
import { layersOf } from '../../ui/deck/procs-plan.ts';
import { keyStationsOf } from '../../ui/deck/figure-plan.ts';
import { needsOf, readiness, missingStations, missingTerms, type Readiness } from './hooks.ts';
import { stepOf, type Step } from './numbers.ts';
import type { CopiedDeck, CopiedSlide } from './types.ts';

export type FigureView = 'body' | 'lobule' | 'sinusoid' | 'circuit';

/** What the scene is asked to show for a slide. */
export interface SceneDirective {
  /** Where the camera goes (the scene fits it into the room the cards leave). */
  shot: Shot;
  /** The lobule or sinusoid camera name when the slide is in one of those views. */
  lobuleCam: LobuleCam | null;
  view: FigureView;
  lens: LensId;
  /** Stations the slide labels on the figure that the 3D labels know now. */
  labels: string[];
  /** Figure parts the slide's words point at (the original term targets: ra, ivc, lobule:sinusoid …), for the labels and the lobule's lit parts. */
  terms: string[];
  /** The slide draws the lobule under the trichrome stain (its `layers` name it): the dock's key is the stain's, not a lens's. */
  stained?: boolean;
  /** A Circuit slide: the part of the map it frames (circuit units), the resistors it draws (its `sites`) and whether it is about the caudate lobe (its lane shows). Null off the Circuit. */
  circuit: CircuitDirective | null;
}

export interface CircuitDirective {
  box: readonly [number, number, number, number];
  /** the original `kMax`: the slide's closest zoom, as a multiple of the whole map's fit (null: none) */
  kMax: number | null;
  resistors: ResKey[];
  caudate: boolean;
}

export interface SlidePlan {
  deck: string;
  id: string;
  index: number;
  cam: CamPlan;
  scene: SceneDirective;
  /** The model step this slide asks of the engine (an empty step: the slide before's patient). */
  step: Step;
  needs: string[];
  readiness: Readiness;
  /** Names the slide uses that the 3D figure cannot place yet (each is a hook of batch B6, with a test). */
  missing: { stations: string[]; terms: string[] };
}

const STATION_IDS = new Set(STATIONS.map((s) => s.id));

/** The lens a slide asks for: the original name (absent is Pressure). A name the 3D lenses do not have throws, so none is silently ignored. */
export function lensOf(name: string | null | undefined): LensId {
  if (!name) return DEFAULT_LENS;
  if (!(LENS_IDS as readonly string[]).includes(name)) throw new Error(`no colour lens "${name}"`);
  return name as LensId;
}

export const termList = (t: CopiedSlide['terms']): string[] => (!t ? [] : Array.isArray(t) ? [...t] : [...new Set(Object.values(t))]);

/** The resistors a slide draws on the map: its `sites` that are resistors ('rLiver', 'rColl', 'rGut'; the other sites are readings or the split marker). */
export function resistorsOf(s: CopiedSlide): ResKey[] {
  const sites = Array.isArray(s.sites) ? (s.sites as unknown[]) : [];
  return RES_KEYS.filter((k) => sites.includes(k));
}
/** A slide about the caudate lobe (the original: its terms or a mark name it) draws the caudate's own lane in the Circuit. */
export function caudateOf(s: CopiedSlide): boolean {
  const named = (x: unknown): boolean => x === 'caudate' || x === 'caudateLobe' || x === 'caudate-lobe';
  const terms = Array.isArray(s.terms) ? s.terms : s.terms && typeof s.terms === 'object' ? Object.values(s.terms) : [];
  if (terms.some(named)) return true;
  const marks = ([] as unknown[]).concat((s.marks ?? s.mark ?? []) as unknown[]);
  return marks.some((m) => !!m && typeof m === 'object' && named((m as { organ?: unknown }).organ));
}

/** Whether a slide's mark names an organ that a phone's torso frame (shots.ts TORSO_NAMES) leaves out. */
export function marksNameOffTorso(s: CopiedSlide): boolean {
  const marks = ([] as unknown[]).concat((s.marks ?? s.mark ?? []) as unknown[]);
  return marks.some((m) => {
    const o = m && typeof m === 'object' ? (m as { organ?: unknown }).organ : null;
    return typeof o === 'string' && !TORSO_NAMES.includes(o === 'kidney' ? 'kidney-l' : o);
  });
}

/** A slide's camera and the shot it lands on: the one pipeline every slide frame goes through (its own `frame` fix or HOLD, the stations it labels, its floor, its depth turn). The time-lapse's push
 *  end (lapse-cam.ts) goes through it too, so a push is framed by the same rules as a slide and compared with the shot the slide really shows (C-05). */
export function slideShot(s: CopiedSlide, camOver?: CopiedSlide['cam']): { cam: CamPlan; shot: Shot; labels: string[] } {
  // (a Circuit slide with a `zone` and no `cam` frames that zone's region: the original presenter's zoneCam)
  const labels = (s.labels ?? []).filter((id) => STATION_IDS.has(id));
  const own = camOver !== undefined ? { cam: camOver, floor: 0 } : slideCam(s);   // (a slide whose region is far wider than its subject carries a `frame`: overlay/frames.ts)
  const turn = camOver !== undefined ? undefined : slideCam(s).turn;
  // (F3: the frame takes in the stations of the slide's key readings as well as its `labels`, as the figure names them: 4 Dec bug hunt M6, a key reading's portal vein
  //  stood under the data card on Budd-Chiari 4 on a phone, so it was never drawn)
  const kept = [...new Set([...labels, ...(s.frame?.keyOut ? [] : keyStationsOf(s))])];
  const cam = camPlan(s.cam == null && s.view === 'circuit' && !s.visual && typeof s.zone === 'string' && camOver === undefined ? s.zone : own.cam, s.view, kept, own.floor);
  const fit = camPlan("fit");
  const shot0: Shot = cam.kind === "circuit" ? (fit as Extract<CamPlan, { kind: "body" }>).shot : cam.shot;
  // (a depth turn, overlay/frames.ts FrameTurn: the camera turned about the slide's subject and framed on it)
  let shot = turn && cam.kind === 'body' ? turnedShot(shot0, own.cam, turn) : shot0;
  // (a phone's whole-figure frame holds the torso organs only (shots.ts torsoHalf); a slide whose mark names an organ outside them (the belly's water, the heart,
  //  the colon) is framed on the whole figure, or its mark's point stands under the lower card: 5 Dec nightly, Ascites 3, Landmark trials 13 and Tips complete 2 on the iPhones)
  if (shot.halfNarrow && marksNameOffTorso(s)) { shot = { ...shot }; delete shot.halfNarrow; }   // (the Circuit view is batch B7's: until it lands the figure stays on the body)
  return { cam, shot, labels };
}

export function planSlide(deck: string, s: CopiedSlide, index: number): SlidePlan {
  const { cam, shot, labels } = slideShot(s);
  const view: FigureView = cam.kind === 'circuit' ? 'circuit' : cam.kind === 'lobule' ? (cam.name === 'sinusoid' ? 'sinusoid' : 'lobule') : 'body';
  const scene: SceneDirective = {
    shot, lobuleCam: cam.kind === 'lobule' ? cam.name : null, view,
    lens: lensOf(s.lens), labels, terms: termList(s.terms),
    stained: layersOf(s).includes('trichrome'),
    circuit: cam.kind === 'circuit' ? { box: cam.box, kMax: typeof s.kMax === 'number' ? s.kMax : null, resistors: resistorsOf(s), caudate: caudateOf(s) } : null,
  };
  return { deck, id: s.id, index, cam, scene, step: stepOf(s), needs: needsOf(s), readiness: readiness(s), missing: { stations: missingStations(s), terms: missingTerms(s) } };
}

export function planDeck(d: CopiedDeck): SlidePlan[] { return d.slides.map((s, i) => planSlide(d.id, s, i)); }

