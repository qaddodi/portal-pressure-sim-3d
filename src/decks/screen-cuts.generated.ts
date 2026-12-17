// Made by scripts/gen-screen-cuts.mjs from tests/fixtures/screen-cut-inputs.json: never edit by hand (screen-cuts.ts says what it is).
import type { ScreenClass, ScreenCut, ToolPart } from './screen-cuts.ts';

const P1: readonly ToolPart[] = [
  {kind: 'trial', id: 'answer', only: 'who'},
  {kind: 'trial', id: 'answer', only: 'result'},
  {kind: 'trial', id: 'attire', only: 'who'},
  {kind: 'trial', id: 'attire', only: 'result'},
];
const P2: readonly ToolPart[] = [
  {kind: 'trial', id: 'sharma', only: 'who'},
  {kind: 'trial', id: 'sharma', only: 'result'},
  {kind: 'trial', id: 'bass', only: 'who'},
  {kind: 'trial', id: 'bass', only: 'result'},
];
const P3: readonly ToolPart[] = [
  {kind: 'trial', id: 'covered', only: 'who'},
  {kind: 'trial', id: 'covered', only: 'result'},
];
const P4: readonly ToolPart[] = [
  {kind: 'trial', id: 'earlytips', only: 'who'},
  {kind: 'trial', id: 'earlytips', only: 'result'},
];
const P5: readonly ToolPart[] = [
  {kind: 'trial', id: 'earlytips'},
  {kind: 'trial', id: 'lvtips'},
];
const P6: readonly ToolPart[] = [
  {kind: 'trial', id: 'monescillo'},
  {kind: 'trial', id: 'earlytips'},
];
const P7: readonly ToolPart[] = [
  {kind: 'trial', id: 'predesci', only: 'who'},
  {kind: 'trial', id: 'predesci', only: 'result'},
];
const P8: readonly ToolPart[] = [
  {kind: 'trial', id: 'rifaximin', only: 'who'},
  {kind: 'trial', id: 'rifaximin', only: 'result'},
];
const P9: readonly ToolPart[] = [
  {kind: 'trial', id: 'earlytips'},
  {kind: 'trial', id: 'gavaprosec'},
];
const P10: readonly ToolPart[] = [
  {kind: 'trial', id: 'tripathi'},
  {kind: 'trial', id: 'shah'},
];
const P11: readonly ToolPart[] = [
  {kind: 'trial', id: 'answer'},
  {kind: 'trial', id: 'attire', only: 'who'},
  {kind: 'trial', id: 'attire', only: 'result'},
];
const P12: readonly ToolPart[] = [
  {kind: 'trial', id: 'transfusion', only: 'who'},
  {kind: 'trial', id: 'transfusion', only: 'result'},
];
const P13: readonly ToolPart[] = [
  {kind: 'trial', id: 'answer'},
  {kind: 'trial', id: 'attire'},
];

export const CUTS: Readonly<Partial<Record<ScreenClass, Readonly<Record<string, ScreenCut>>>>> = {
  'phone-short': {
    'albumin/trials': { n: 4, tools: P1 },
    'ascites/complications': { n: 2 },
    'ascites/frailty': { n: 2 },
    'ascites/lymph': { n: 2 },
    'ascites/path-hold': { n: 2 },
    'ascites/relation': { n: 2 },
    'ascites/saag': { n: 2 },
    'ascites/tips': { n: 2 },
    'carvedilol/restart': { n: 2 },
    'carvedilol/start': { n: 2 },
    'carvedilol/stop': { n: 2 },
    'cause-treated/path-stopcarv': { n: 2 },
    'cause-treated/year2': { n: 2 },
    'choose-treatment/a4-grid': { n: 2 },
    'encephalopathy/prevent': { n: 4, tools: P2 },
    'first-tap/summary': { n: 2 },
    'gastric-varices/bleed': { n: 3 },
    'hyperdynamic/dilate': { n: 2 },
    'hyperdynamic/resist': { n: 2 },
    'hyperdynamic/rest': { n: 2 },
    'kidney/tap': { n: 2 },
    'kidney/tense': { n: 2 },
    'landmark-trials/covered-arms': { n: 2, tools: P3 },
    'landmark-trials/earlytips': { n: 2, tools: P4 },
    'landmark-trials/lvtips': { n: 2, tools: P5 },
    'landmark-trials/monescillo': { n: 2, tools: P6 },
    'landmark-trials/predesci-arms': { n: 2, tools: P7 },
    'landmark-trials/predesci-test': { n: 2 },
    'landmark-trials/rifaximin': { n: 2, tools: P8 },
    'meso-rex/stiff': { n: 2 },
    'ncph/path-psvdscore': { n: 3, cardLast: true },
    'next-bleed/bands': { n: 2 },
    'next-bleed/nsbb': { n: 2 },
    'ten-years/course': { n: 2 },
    'ten-years/d0-liver': { n: 2 },
    'ten-years/diuretics-liver': { n: 2 },
    'tips-candidacy/reserve': { n: 2 },
    'tips-candidacy/trials': { n: 2, tools: P9 },
    'tips-complete/diameter': { n: 2 },
    'tips-complete/indications': { n: 2 },
    'tips-complete/tube': { n: 3 },
    'tips-doppler/jet': { n: 2 },
    'treatment/relation': { n: 2 },
    'variceal-bleed/band': { n: 2 },
    'variceal-bleed/blood': { n: 2 },
    'variceal-bleed/bridge': { n: 2 },
    'variceal-bleed/oct': { n: 3 },
    'variceal-bleed/path2': { n: 2, cardLast: true },
    'varices/predesci': { n: 2, tools: P7 },
    'varices/primary': { n: 2, tools: P10 },
    'varices/secondary': { n: 2 },
    'where-resistance/causes': { n: 2 },
  },
  'phone': {
    'albumin/trials': { n: 3, tools: P11 },
    'ascites/balance': { n: 3 },
    'ascites/complications': { n: 2 },
    'carvedilol/evl': { n: 2 },
    'encephalopathy/prevent': { n: 4, tools: P2 },
    'kidney/terli': { n: 2 },
    'landmark-trials/covered-arms': { n: 2, tools: P3 },
    'landmark-trials/earlytips': { n: 2, tools: P4 },
    'landmark-trials/forest': { n: 2 },
    'landmark-trials/lvtips': { n: 2, tools: P5 },
    'landmark-trials/monescillo': { n: 2, tools: P6 },
    'landmark-trials/predesci-arms': { n: 2, tools: P7 },
    'landmark-trials/rifaximin': { n: 2, tools: P8 },
    'landmark-trials/transfusion-arms': { n: 2, tools: P12 },
    'ncph/path-psvdscore': { n: 4 },
    'tipping/surgery': { n: 2 },
    'tips-candidacy/trials': { n: 2, tools: P9 },
    'variceal-bleed/bridge': { n: 2 },
    'variceal-bleed/oct': { n: 2 },
    'varices/primary': { n: 2, tools: P10 },
  },
  'tablet-tall': {

  },
  'wide-short': {
    'albumin/trials': { n: 2, tools: P13 },
    'ascites/balance': { n: 3 },
    'ascites/lymph': { n: 2 },
    'ascites/map': { n: 2 },
    'carvedilol/evl': { n: 2 },
    'carvedilol/start': { n: 2 },
    'encephalopathy/prevent': { n: 4, tools: P2 },
    'hyperdynamic/rest': { n: 2 },
    'kidney/terli': { n: 2 },
    'landmark-trials/covered-arms': { n: 2, tools: P3 },
    'landmark-trials/earlytips': { n: 2, tools: P4 },
    'landmark-trials/lvtips': { n: 2, tools: P5 },
    'landmark-trials/monescillo': { n: 2, tools: P6 },
    'landmark-trials/predesci-arms': { n: 2, tools: P7 },
    'landmark-trials/rifaximin': { n: 2 },
    'lobule/voronoi': { n: 2 },
    'ncph/path-psvdscore': { n: 4 },
    'tipping/antibiotic-card': { n: 2 },
    'tips-candidacy/trials': { n: 2, tools: P9 },
    'tips-doppler/jet': { n: 2 },
    'tips-doppler/narrow': { n: 2 },
    'treatment/terli': { n: 3 },
    'variceal-bleed/oct': { n: 2 },
    'varices/primary': { n: 2, tools: P10 },
  },
  'wide': {
    'albumin/trials': { n: 2, tools: P13 },
    'ascites/balance': { n: 3 },
    'ascites/complications': { n: 2 },
    'ascites/lymph': { n: 2 },
    'encephalopathy/prevent': { n: 4, tools: P2 },
    'kidney/terli': { n: 2 },
    'landmark-trials/covered-arms': { n: 2, tools: P3 },
    'landmark-trials/earlytips': { n: 2 },
    'landmark-trials/forest': { n: 2 },
    'landmark-trials/lvtips': { n: 2, tools: P5 },
    'landmark-trials/monescillo': { n: 2, tools: P6 },
    'landmark-trials/predesci-arms': { n: 2, tools: P7 },
    'landmark-trials/rifaximin': { n: 2 },
    'landmark-trials/transfusion-arms': { n: 2, tools: P12 },
    'pregnancy/scope': { n: 2 },
    'tips-candidacy/trials': { n: 2, tools: P9 },
    'tips-complete/reduce': { n: 2 },
    'variceal-bleed/oct': { n: 3 },
    'varices/primary': { n: 2, tools: P10 },
  },
};
