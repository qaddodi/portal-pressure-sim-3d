// A slide that compares with an earlier one keeps that slide's colors and framing, so the only thing that changes on the figure is the patient (his pick, 23 Dec 2026, mocks 1 and 2:
// docs/approved/earlier-reading.md). These are DATA ABOUT SLIDES, laid on when the deck loads (decks/overlay.ts); tests/comparison-holds.test.ts judges every comparison of every talk.
import type { CopiedDeck, CopiedSlide } from '../hp/types.ts';
import type { FrameFix } from './frames.ts';

type Cam = CopiedSlide['cam'];
/** What a slide wears in place of its own: its color lens, the stations it labels, and its camera (`was`: the copied one it replaces). */
export interface ComparisonHold { lens?: string; labels?: readonly string[]; cam?: { was: Cam; to: Cam; floor?: number } }

const HVPG = ['CONF', 'SIN_R', 'RHV'], PORTAL = ['CONF'], ROUTE = ['CONF', 'RHV', 'RA'], ALONG = 'route-stations', FUNDUS_LIVER: [number, number, number, number] = [344, 166, 1110, 690];
const drug = (was: Cam): ComparisonHold => ({ lens: 'pressure', labels: PORTAL, cam: { was, to: 'liver' } });
const lesion = (was: Cam): ComparisonHold => ({ lens: 'pressure', labels: ROUTE, cam: { was, to: ALONG, floor: 0.45 } });
const BOX: Cam = [380, 110, 930, 710];

export const COMPARISON_HOLDS: Readonly<Record<string, ComparisonHold>> = {
  // Treatment: one untreated patient, then each drug and the stent, in pressure colors over the liver (the flow stays on the card)
  'treatment/target': drug('route'), 'treatment/prop': drug(BOX), 'treatment/carv': { lens: 'pressure', labels: PORTAL },
  'treatment/carv-sin': { lens: 'pressure' }, 'treatment/oct': drug('portal'), 'treatment/terli': drug('portal'), 'treatment/vs': { labels: PORTAL },
  // Two lesions: the clot and the heart failure come and go on one frame, portal vein to right atrium
  'two-lesions/base': lesion('route'), 'two-lesions/clot': lesion('portal'), 'two-lesions/both': lesion('hepatic'), 'two-lesions/unclot': lesion('portal'), 'two-lesions/unsqueeze': lesion('hepatic'),
  'two-lesions/together': { lens: 'pressure' },
  'tips-candidacy/price': { lens: 'pressure', cam: { was: 'liver', to: 'fit' } },
  'tips-candidacy/heart': { cam: { was: 'route', to: ALONG, floor: 0.45 } }, 'tips-candidacy/heart-stent': { lens: 'pressure' },
  'same-gradient/flow': { lens: 'drop', labels: HVPG, cam: { was: 'portal', to: ALONG, floor: 0.45 } }, 'same-gradient/cost': { lens: 'drop' },
  'prehepatic/anticoag': { lens: 'pressure' }, 'prehepatic/cavernoma': { lens: 'pressure' }, 'prehepatic/pvt-anticoag': { lens: 'pressure' },
  'prehepatic/carv': { labels: ['CONF', 'SIN_R', 'RHV', 'IVCS'], cam: { was: 'portal', to: ALONG, floor: 0.45 } },
  // (a labeled station is kept in the room, so on a phone a comparison that dropped one stood nearer: these keep the station)
  'carvedilol/low': { labels: ['VAR'] }, 'carvedilol/mapbleed': { labels: ['VAR'] }, 'carvedilol/restart': { labels: ['VAR'] }, 'bleed-72h/slot': { labels: ['VAR', 'CONF'] },
  'pregnancy/before': { cam: { was: 'varices', to: 'fit' } }, 'pregnancy/inflow': { lens: 'pressure', labels: ['VAR', 'CONF'], cam: { was: 'portal', to: 'fit' } },
  'pregnancy/delivery': { cam: { was: 'varices', to: 'gej' } },
  'encephalopathy/srs': { lens: 'flow' }, 'encephalopathy/plug': { cam: { was: 'fit', to: ['splenic', 'portal'] } }, 'encephalopathy/embolize': { cam: { was: 'fit', to: ['splenic', 'portal'] } },
  'encephalopathy/narrow': { lens: 'firstpass' },
  'gastric-varices/classes': { cam: { was: 'fundus', to: FUNDUS_LIVER } }, 'gastric-varices/brto': { lens: 'pressure' },
  'gastric-varices/variants': { lens: 'pressure', cam: { was: 'fundus', to: FUNDUS_LIVER } }, 'gastric-varices/svt': { lens: 'pressure' },
  'two-inflows/clot': { cam: { was: 'portal', to: 'liver' } }, 'two-inflows/path-pvtgrid': { cam: { was: 'portal', to: 'liver' } }, 'two-inflows/switch': { cam: { was: 'portal', to: 'liver' } },
  'two-inflows/artery': { lens: 'origin' },
  // (the figure counted from the first ascites, the card from the diuretics)
  'recompensation/cure': { lens: 'pressure', cam: { was: 'liver', to: 'fit' } }, 'cause-treated/year1': { lens: 'pressure' },
  'budd-chiari/shunt': { lens: 'pressure' }, 'ascites/tips': { cam: { was: 'liver', to: 'fit' } },
  'ten-years/y2-hvpg': { cam: { was: undefined, to: 'liver' } }, 'ten-years/carv': { cam: { was: undefined, to: 'liver' } }, 'ten-years/he': { lens: 'pressure' },
  'landmark-trials/rifaximin': { lens: 'pressure' }, 'varices/predesci': { cam: { was: 'liver', to: 'fit' } },
  'variceal-bleed/before': { labels: ['VAR', 'AZY', 'CONF'] }, 'variceal-bleed/oct': { labels: ['VAR', 'AZY', 'CONF'], cam: { was: 'portal', to: 'varices' } },
  'bleed-72h/volume': { labels: ['VAR', 'CONF'], cam: { was: 'portal', to: 'varices' } },
  'spleen/splenectomy': { lens: 'pressure', cam: { was: 'splenic', to: ['splenic', 'portal'] } },
};

const holds = Object.entries(COMPARISON_HOLDS);
/** The cameras, as the frame table holds them (overlay/frames.ts FRAME_FIXES). */
export const HELD_FRAMES: Record<string, FrameFix> = Object.fromEntries(holds.flatMap(([k, h]) => (h.cam ? [[k, { was: h.cam.was, cam: h.cam.to, floor: h.cam.floor ?? 0 }]] : [])));

/** The deck with each held slide's color lens and stations in place of its own (a copy). A key that names no slide of its deck is an error, as in the overlay. */
export function amendComparisons(c: CopiedDeck): CopiedDeck {
  const mine = holds.filter(([k, h]) => k.startsWith(`${c.id}/`) && (h.lens || h.labels));
  if (!mine.length) return c;
  const by = new Map(mine.map(([k, h]) => [k.slice(c.id.length + 1), h] as const));
  for (const id of by.keys()) if (!c.slides.some((s) => s.id === id)) throw new Error(`a held comparison names "${c.id}/${id}", and there is no such slide`);
  return { ...c, slides: c.slides.map((s): CopiedSlide => {
    const h = by.get(s.id);
    return h ? { ...s, ...(h.lens ? { lens: h.lens } : {}), ...(h.labels ? { labels: [...h.labels] } : {}) } : s;
  }) };
}

const ASCITES = 'the ascites it shows lies outside the frame before', BANDS = 'the banding is seen close, at the esophagus', TEAR = 'the bleeding itself is the picture',
  STENT = 'the new stent is not in the frame before';
const HEAD = 'on a phone the slide before steps back to the head, which it marks';
const TRIAL = 'the trial slide colors what the treatment changed, and its labels print that change', HIS = 'framed on the stent by his own pick (30 Nov, 1 Dec)';
/** The comparisons that do change their colors (`lens`) or their framing (`cam`), each with its reason. One that no longer needs its place here fails the test. */
export const COMPARISON_MOVES: Readonly<Record<string, { lens?: string; cam?: string }>> = {
  'budd-chiari/anticoag': { cam: 'on a phone it steps back a little to hold the portal vein, whose pressure is the slide' }, 'budd-chiari/shunt': { cam: STENT },
  'budd-chiari/response': { cam: 'the talk goes back to the hepatic veins and the caudate' }, 'budd-chiari/hcc': { cam: 'the talk goes back to the hepatic veins and the caudate' },
  'carvedilol/ascites': { cam: ASCITES }, 'carvedilol/ascites-2': { cam: ASCITES }, 'carvedilol/evl': { cam: BANDS }, 'carvedilol/tips': { cam: HIS },
  'day/fluid': { cam: 'saline raises the inferior vena cava too, and the cava lies outside the frame before' },
  'doppler/meal': { cam: 'the meal arrives by the gut veins, outside the frame before' },
  'encephalopathy/collat': { cam: 'the collaterals run outside the liver' }, 'encephalopathy/narrow': { cam: HIS },
  'gastric-varices/bleed': { lens: 'the slide before teaches where the shunt runs, by its flow', cam: 'the slide before turns the figure to show the shunt (3 Dec)' },
  'gastric-varices/brto': { cam: 'turned to show the shunt being closed, his pick (3 Dec)' }, 'gastric-varices/brto-2': { cam: 'turned to show the shunt being closed, his pick (3 Dec)' },
  'landmark-trials/predesci-test': { cam: 'the catheter is read in the hepatic vein' },
  'landmark-trials/predesci-arms': { lens: TRIAL }, 'landmark-trials/predesci-arms-2': { lens: TRIAL }, 'landmark-trials/transfusion-arms': { lens: TRIAL },
  'landmark-trials/transfusion-arms-2': { lens: TRIAL },
  'landmark-trials/earlytips': { lens: TRIAL }, 'landmark-trials/covered-arms': { lens: TRIAL, cam: HEAD }, 'landmark-trials/rifaximin': { cam: HEAD },
  'meso-rex/bypass': { lens: 'whose blood reaches the liver is the lesson', cam: 'the graft runs outside the frame before' },
  'meso-rex/flows': { lens: 'whose blood reaches the liver is the lesson', cam: 'the graft runs outside the frame before' },
  'meso-rex/months': { lens: 'back to the pressure colors the talk began with', cam: 'the spleen has shrunk, and it lies outside the frame before' },
  'next-bleed/bands': { cam: BANDS }, 'next-bleed/slough': { cam: BANDS },
  'prehepatic/gradients': { cam: 'the two gradients are read along the whole route to the heart' }, 'prehepatic/pvt-anticoag': { cam: 'the clot dissolving is seen at the portal vein' },
  'recompensation/ascites': { cam: ASCITES }, 'ten-years/ascites': { cam: ASCITES }, 'ten-years/bleed': { cam: TEAR }, 'ten-years/tips': { cam: STENT },
  'same-gradient/shunt': { lens: 'the portal blood runs backward, which only the direction colors show', cam: 'the shunt lies outside the frame before' },
  'spleen/splenectomy': { cam: 'the spleen the frame before was built on is gone' }, 'spleen/infection': { cam: 'the whole patient, with no spleen' },
  'tips-doppler/narrow': { cam: HIS }, 'two-inflows/clot': { lens: 'its own buttons are Pressure and Oxygen' },
  'two-inflows/switch': { lens: 'the same patient as the clot slides before it, in their colors' },
  'two-lesions/varices': { cam: 'the varices lie outside the route' },
  'varices/predesci': { lens: 'the slide before shows the collaterals by their flow, and this one a fall in pressure' },
  'variceal-bleed/tear': { cam: TEAR }, 'variceal-bleed/minutes': { cam: TEAR }, 'variceal-bleed/blood': { cam: TEAR }, 'variceal-bleed/donts': { cam: TEAR }, 'variceal-bleed/band': { cam: BANDS },
  'variceal-bleed/tips': { cam: STENT }, 'variceal-bleed/rebleed': { cam: TEAR }, 'variceal-bleed/failure': { cam: TEAR },
  'variceal-bleed/bridge': { cam: 'the balloon stands in the esophagus and stomach' },
  'variceal-bleed/rescue': { cam: STENT },
  'bleed-72h/volume': { cam: 'from the tear to the portal pressure' }, 'bleed-72h/rebleed': { cam: TEAR }, 'bleed-72h/salvage': { cam: STENT },
};
