// The camera policy the 3D app lays over a slide's copied 2D `cam` (framing rules F1, F5, S6 and S12, docs/approved/framing-rules.md): a slide whose copied camera is a whole region but whose
// subject is a small part of it is framed on that part. These are DATA ABOUT SLIDES, so they sit with the other 3D additions to a slide (src/decks/overlay.ts merges each entry onto its slide
// as the slide's own `frame` field); the camera code (hp/cams.ts) reads `slide.frame` and nothing else, and no deck is looked up by name anywhere.
import type { CopiedSlide } from '../hp/types.ts';

/** The camera name that means "the route, framed to the stations the slide labels" (hp/cams.ts routeBox). */
export const ROUTE_TO_STATIONS = 'route-stations';
/** The camera name that means "keep the slide before's frame" (camera audit item 17, 3 Dec): a card-subject slide between two on the same subject holds the figure still instead of
 *  zooming out and back. Resolved when the deck loads (overlay.ts withOverlay), so Next, Back and a jump all land on the same picture. */
export const HOLD = 'hold';

/** FRAMING RULE F1 (Mohammad, 25 Nov, docs/approved/framing-rules.md): a slide whose copied 2D camera is a whole region but whose subject is a small part of it is framed on that part. Each entry names the slide, the 2D camera it
 *  replaces (so a re-copy that moves the camera is noticed: tests/camera-framing-rules.test.ts), the frame that replaces it, and the context floor (half extent, scene units: no tighter than this, F5). The 2D deck is never edited. */
export interface FrameFix {
  was: string; cam: CopiedSlide['cam']; floor: number; turn?: FrameTurn;
  /** The frame leaves out the station of the slide's key reading (hp/plan.ts slideShot keeps it by default): where taking it in crowds the slide's names past what their leaders can clear. */
  keyOut?: true;
}
/** A depth turn (Mohammad, 3 Dec, camera audit Q2, "Gastric varices 2 and 6 only"): the camera turned about the slide's subject, degrees (yaw: positive turns the figure to the left on
 *  screen, the camera swinging to the viewer's right; pitch: positive looks from a little above), and framed on the turned subject's own middle so it is not drawn smaller (hp/cams.ts turnedShot). */
export interface FrameTurn { yaw: number; pitch: number }
/** The camera a slide asks for, resolved: its own `frame` (when the copied camera is still the one it replaces), else a talk's summary table with no camera of its own shows the whole figure
 *  (S12; Mohammad, 3 Dec, "sure whole figure"), else its copied camera. One rule, read by the camera (hp/cams.ts slideCam) and by a HOLD that keeps the picture of the slide before (overlay.ts
  *  holdFrames, C-20). */
export function resolvedCam(s: Pick<CopiedSlide, 'cam' | 'frame'> & { visual?: unknown }): { cam: CopiedSlide['cam']; floor: number; turn?: FrameTurn } {
  const f = s.frame;
  if (f && s.cam === f.was) return { cam: f.cam, floor: f.floor, ...(f.turn ? { turn: f.turn } : {}) };
  if (s.cam == null && s.visual === 'table') return { cam: 'fit', floor: 0 };
  return { cam: s.cam, floor: 0 };
}
export const CONTEXT_FLOOR = 0.45;
/** The hepatic veins and the caudate lobe, as a plate box: the Outflow talk's `hepatic` frame (410 to 800 by 40 to 340, half 0.65 x 0.50) moved 0.17 units down, so the caudate (placed y 0.60 to 0.98, no name a camera can point at) stands whole with 0.08 of air
 *  and the hepatic veins' mouths (to y 1.23) stay in. Same size as `hepatic`, so the two talks frame the veins alike (F10). */
const HV_CAUDATE: [number, number, number, number] = [410, 100, 800, 400];
const LPV_STENT: CopiedSlide['cam'] = { on: ['lpv', 'TIPS'] };
/** Outflow 6's way back from the heart: the right atrium (2D y 127) down to the portal confluence (y 462), framed to the cava's and the hepatic veins' width (x 430 to 850) so the nine names it
 *  asks have the room's whole height (the route's own width, 380 to 900, left the middle hepatic vein's name no spot but across the cava on a 390 px phone). */
const PULSE_ROUTE: [number, number, number, number] = [430, 127, 850, 462];
export const FRAME_FIXES: Record<string, FrameFix> = {
  // Budd-Chiari: the hepatic veins and the caudate lobe (the liver frame was the whole liver; 0.86 x 0.60 half against 0.45 floor, 1.3 times closer on a Mac)
  'budd-chiari/dx': { was: 'liver', cam: HV_CAUDATE, floor: CONTEXT_FLOOR },
  'budd-chiari/cause': { was: 'liver', cam: HV_CAUDATE, floor: CONTEXT_FLOOR },
  'budd-chiari/ladder': { was: 'liver', cam: HV_CAUDATE, floor: CONTEXT_FLOOR },
  'budd-chiari/anticoag': { was: 'liver', cam: HV_CAUDATE, floor: CONTEXT_FLOOR },
  'budd-chiari/agent': { was: 'liver', cam: HV_CAUDATE, floor: CONTEXT_FLOOR },
  'budd-chiari/response': { was: 'liver', cam: HV_CAUDATE, floor: CONTEXT_FLOOR },
  'budd-chiari/hcc': { was: 'liver', cam: HV_CAUDATE, floor: CONTEXT_FLOOR },
  // the left portal vein and the stent: the slides read flow in the intrahepatic portal branches and at the stent
  'doppler/a5': { was: 'liver', cam: LPV_STENT, floor: 0.55 },
  'tips-doppler/left': { was: 'liver', cam: LPV_STENT, floor: 0.55 },
  'tips-doppler/warn': { was: 'liver', cam: LPV_STENT, floor: 0.55 },
};
/** FRAMING RULE F5: the declared close-ups, the only slides allowed a frame under the context floor (its longer half under CONTEXT_FLOOR) or a vein wider than a sixth of the room's short side. Mohammad, 25 Nov: "do it" to keeping all four, and to say if the baseline should pull back.
 *  A slide not listed that falls under either limit fails tests/camera-framing-rules.test.ts; a slide listed that no longer needs it fails the same test. (The nearest distance, NEAR 2.8, already stops the very smallest boxes at a vein 105 px wide on a Mac, 98 px on a phone.) */
export const CLOSE_UPS: readonly string[] = ['tips-doppler/jet', 'varices/burst'];
// Whole-figure overviews are for orientation (framing rule S12; Mohammad, 25 Nov): a slide that names parts of the body is framed on them.
const VARICES_SPLEEN: [number, number, number, number] = [540, -20, 1120, 580];   // the `varices` and `spleen` regions together
const FUNDUS_LIVER: [number, number, number, number] = [344, 166, 1110, 690];     // the `fundus` and `liver` regions together (the varices and the stent that treats them)
Object.assign(FRAME_FIXES, {
  'ncph/patient': { was: 'fit', cam: VARICES_SPLEEN, floor: 0 },
  'ncph/relation': { was: 'fit', cam: VARICES_SPLEEN, floor: 0 },
  'gastric-varices/tips': { was: 'fit', cam: FUNDUS_LIVER, floor: 0 },
  'tipping/injury': { was: 'fit', cam: 'liver', floor: 0 },
  // Sites 2 names four stations (the confluence, the sinusoids, the hepatic vein, the atrium) and now carries the ladder: framed whole they stand in a 243 px band on a phone and their names cross
  'sites/overview': { was: 'fit', cam: ROUTE_TO_STATIONS, floor: CONTEXT_FLOOR },
  // Outflow 6 (pulse): the slide teaches the right atrium's pressure carried back through the cava, the hepatic veins and the sinusoids to the portal vein (its glow runs heart to portal vein),
  // and it names every station on that way. The portal frame left the atrium, the upper IVC, the three hepatic veins and the left sinusoids under the cards on a phone (4 Dec, bug hunt M6,
  // six names never drawn). Framed as the route to its stations, portal vein to atrium, as the other route slides are (S6): every name it asks stands, phone and Mac.
  'outflow/pulse': { was: 'portal', cam: PULSE_ROUTE, floor: CONTEXT_FLOOR },
} satisfies Record<string, FrameFix>);
const ROUTE_SLIDES = ['circulation/ladder', 'circulation/define', 'circulation/path-ladder', 'circulation/relation', 'doppler/a4', 'hvpg/where', 'masld/under', 'masld/parts', 'prehepatic/gradients', 'same-gradient/ref', 'same-gradient/up', 'same-gradient/cost', 'sites/healthy', 'tips-candidacy/heart-stent', 'two-lesions/together', 'two-lesions/measure'];
for (const k of ROUTE_SLIDES) FRAME_FIXES[k] = { was: 'route', cam: ROUTE_TO_STATIONS, floor: CONTEXT_FLOOR };
FRAME_FIXES['doppler/meal'] = { was: 'gut', cam: [360, 360, 1070, 900], floor: CONTEXT_FLOOR };
/** FRAMING RULE S6 (a whole route): the views that name a route from the gut to the heart and cannot draw its veins 8 px wide in the room a phone's cards leave, because the named route is longer than that room (circulation/series: gut veins to the right atrium, 2.9 units, 5.8 px).
 *  (treatment/prop was the second until 28 Nov: its words, which the owner's ruling C2 made one sentence longer, filled the card on a phone
 *  and left the veins 7.3 px; the slide is now cut into two slides, decks/overlay.ts, each with half the words, so the exemption is gone.)
 *  Nothing named is cropped for it; the test fails if one no longer needs the exemption. (varices/umbilical's recap of two routes was the other; Mohammad dropped that view, 25 Nov: scripts/source-edits.mjs VARICES_REVIEW.) */
export const WIDE_ROUTES: readonly string[] = [
  'circulation/series',
  // (15 Dec, 9019a51d3, N2: the right atrium's dot stands on the heart's front face, 0.11 units above where it stood on the cava's end, so the two views that label the atrium beside the cava
  //  frame 0.05 units taller: choose-treatment/a5 beat 1 draws its veins 7.9 px and tips-candidacy/heart-2 7.3 px on an iPhone.
  //  Declared, not reframed, until Mohammad picks: accept it, or reframe the two slides.)
  'choose-treatment/a5#1', 'tips-candidacy/heart-2',
];
// Camera pass on the core talks (Mohammad, 30 Nov, "Top picks and good picks"; docs/approved/framing-rules.md): each frame was rendered beside today's before it was chosen.
const TIPS_ONLY: CopiedSlide['cam'] = { on: ['TIPS'] };
Object.assign(FRAME_FIXES, {
  'carvedilol/tips': { was: 'liver', cam: TIPS_ONLY, floor: 0.55 },
  'varices/collat': { was: 'gej', cam: 'fit', floor: 0 },
  'varices/nograd': { was: 'varices', cam: ROUTE_TO_STATIONS, floor: CONTEXT_FLOOR },
  'stiffness/heart': { was: 'liver', cam: 'route', floor: CONTEXT_FLOOR },
  'carvedilol/scope': { was: 'liver', cam: 'varices', floor: CONTEXT_FLOOR },
  'next-bleed/bands': { was: 'varices', cam: 'gej', floor: CONTEXT_FLOOR },
  'next-bleed/slough': { was: 'varices', cam: 'gej', floor: CONTEXT_FLOOR },
  // 1 Dec 2026, the freeze lifted: the same rule (a slide on the stent is framed on the stent) on the slides of the other talks that read the stent, and on the core's jet-2
  'tips-doppler/narrow': { was: 'liver', cam: TIPS_ONLY, floor: 0.55 },
  'tips-doppler/fix': { was: 'liver', cam: TIPS_ONLY, floor: 0.55 },
  'tips-doppler/relation': { was: 'liver', cam: TIPS_ONLY, floor: 0.55 },
  'encephalopathy/narrow': { was: 'liver', cam: TIPS_ONLY, floor: 0.55 },
} satisfies Record<string, FrameFix>);
// Camera audit (3 Dec 2026, Mohammad: "Do all except projector ... 4. sure whole figure"; /mnt/project-files/reviews/2026-12-03-camera/RECS.md, items by number). Teaching changes: none.
Object.assign(FRAME_FIXES, {
  // 1: Budd-Chiari 1, 6 and 7 on the same hepatic-veins-and-caudate frame as 2 to 5 and 9 to 11 (F10: same subject, same frame; the drift of 0.17 down and back is gone)
  'budd-chiari/bcs': { was: 'hepatic', cam: HV_CAUDATE, floor: CONTEXT_FLOOR },
  'budd-chiari/stent': { was: 'hepatic', cam: HV_CAUDATE, floor: CONTEXT_FLOOR },
  // 2 and 8: the words name the spleen; the portal frame held 29 % of it (Encephalopathy 5's frame, the splenic and portal regions together)
  'circulation/inflow': { was: 'portal', cam: ['splenic', 'portal'], floor: 0 },
  'meso-rex/months': { was: 'portal', cam: ['splenic', 'portal'], floor: 0 },
  // 3: Doppler 8, absent hepatic vein flow (Budd-Chiari), on the Budd-Chiari talk's frame of the same lesion (F10)
  'doppler/a3': { was: 'liver', cam: HV_CAUDATE, floor: CONTEXT_FLOOR },
  // 7: Landmark trials 10, 11, 12 and 15: the trial card is the subject; the figure holds the whole figure of the slide before instead of zooming in and out under each card
  'landmark-trials/earlytips': { was: 'liver', cam: HOLD, floor: 0 },
  'landmark-trials/lvtips': { was: 'liver', cam: HOLD, floor: 0 },
  'landmark-trials/monescillo': { was: 'liver', cam: HOLD, floor: 0 },
  'landmark-trials/rifaximin': { was: 'liver', cam: HOLD, floor: 0 },
  // 9: NCPH 9 names the spleen stiffness and the varices: slide 1's frame (varices and spleen)
  'ncph/path-psvdscope': { was: 'liver', cam: VARICES_SPLEEN, floor: 0 },
  // 10: Ten years 11, rebleeding despite carvedilol and banding, stays on the varices of slides 8 to 10; the TIPS slide after it makes the move to the liver
  'ten-years/rebleed': { was: 'liver', cam: HOLD, floor: 0 },
  // 11: TIPS complete 19 (reduce the stent) holds the stent close-up of 16 to 18 and 20 to 21
  'tips-complete/he': { was: 'liver', cam: HOLD, floor: 0 },
  // 12 and 14 (D3): the stent rule (30 Nov, 1 Dec) on the two stent slides it missed
  'tips-complete/diameter': { was: 'liver', cam: TIPS_ONLY, floor: 0.55 },
  'tips-doppler/alias': { was: 'liver', cam: TIPS_ONLY, floor: 0.55 },
  // 13: TIPS complete 6 and 8, card-subject slides, hold the whole figure of 5 and 7
  'tips-complete/workup': { was: 'liver', cam: HOLD, floor: 0 },
} satisfies Record<string, FrameFix>);
// Depth turn (Mohammad, 3 Dec: camera audit Q2, mocks /mnt/project-files/camera-depth-mocks-3dec/, his pick "Gastric varices 2 and 6 only"): the gastrorenal shunt runs behind the stomach to the left
// renal vein; turned 26 degrees and 8 up, framed on the shunt and the renal vein (C5, LRV), it stands apart from the varix loop and reaches the kidney: the BRTO route. Face on everywhere else.
const SHUNT_TURN: FrameTurn = { yaw: 26, pitch: 8 };
Object.assign(FRAME_FIXES, {
  'gastric-varices/shunt': { was: 'fundus', cam: { on: ['C5', 'LRV', 'stomach'] }, floor: 0, turn: SHUNT_TURN },
  'gastric-varices/brto': { was: 'fundus', cam: { on: ['C5', 'LRV', 'stomach'] }, floor: 0, turn: SHUNT_TURN },
} satisfies Record<string, FrameFix>);
