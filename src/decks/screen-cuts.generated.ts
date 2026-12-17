// Made by scripts/gen-screen-cuts.mjs from tests/fixtures/screen-cut-inputs.json: never edit by hand (screen-cuts.ts says what it is).
import type { ScreenClass, ScreenCut } from './screen-cuts.ts';

export const CUTS: Readonly<Partial<Record<ScreenClass, Readonly<Record<string, ScreenCut>>>>> = {
  'phone-short': {
    'albumin/trials': { n: 4, tools: [
      {kind: 'trial', id: 'answer', only: 'who'},
      {kind: 'trial', id: 'answer', only: 'result'},
      {kind: 'trial', id: 'attire', only: 'who'},
      {kind: 'trial', id: 'attire', only: 'result'},
    ] },
    'ascites/complications': { n: 2 },
    'ascites/frailty': { n: 2 },
    'ascites/lymph': { n: 2 },
    'ascites/tips': { n: 2 },
    'carvedilol/start': { n: 2 },
    'cause-treated/year2': { n: 2 },
    'encephalopathy/prevent': { n: 4, tools: [
      {kind: 'trial', id: 'sharma', only: 'who'},
      {kind: 'trial', id: 'sharma', only: 'result'},
      {kind: 'trial', id: 'bass', only: 'who'},
      {kind: 'trial', id: 'bass', only: 'result'},
    ] },
    'hyperdynamic/dilate': { n: 2 },
    'hyperdynamic/resist': { n: 2 },
    'hyperdynamic/rest': { n: 2 },
    'kidney/tense': { n: 2 },
    'landmark-trials/earlytips': { n: 2, tools: [
      {kind: 'trial', id: 'earlytips', only: 'who'},
      {kind: 'trial', id: 'earlytips', only: 'result'},
    ] },
    'landmark-trials/lvtips': { n: 2, tools: [
      {kind: 'trial', id: 'earlytips'},
      {kind: 'trial', id: 'lvtips'},
    ] },
    'landmark-trials/monescillo': { n: 2, tools: [
      {kind: 'trial', id: 'monescillo'},
      {kind: 'trial', id: 'earlytips'},
    ] },
    'meso-rex/stiff': { n: 2 },
    'ten-years/ascites': { n: 2 },
    'ten-years/d0-liver': { n: 2 },
    'ten-years/diuretics-liver': { n: 2 },
    'tips-candidacy/trials': { n: 2, tools: [
      {kind: 'trial', id: 'earlytips'},
      {kind: 'trial', id: 'gavaprosec'},
    ] },
    'tips-complete/indications': { n: 2 },
    'tips-doppler/jet': { n: 2 },
    'variceal-bleed/blood': { n: 2 },
    'variceal-bleed/oct': { n: 3 },
    'varices/predesci': { n: 2, tools: [
      {kind: 'trial', id: 'predesci', only: 'who'},
      {kind: 'trial', id: 'predesci', only: 'result'},
    ] },
    'varices/primary': { n: 2, tools: [
      {kind: 'trial', id: 'tripathi'},
      {kind: 'trial', id: 'shah'},
    ] },
  },
  'phone': {
    'albumin/trials': { n: 3, tools: [
      {kind: 'trial', id: 'answer'},
      {kind: 'trial', id: 'attire', only: 'who'},
      {kind: 'trial', id: 'attire', only: 'result'},
    ] },
    'ascites/balance': { n: 3 },
    'ascites/complications': { n: 2 },
    'encephalopathy/prevent': { n: 4, tools: [
      {kind: 'trial', id: 'sharma', only: 'who'},
      {kind: 'trial', id: 'sharma', only: 'result'},
      {kind: 'trial', id: 'bass', only: 'who'},
      {kind: 'trial', id: 'bass', only: 'result'},
    ] },
    'kidney/terli': { n: 2 },
    'landmark-trials/covered-arms': { n: 2, tools: [
      {kind: 'trial', id: 'covered', only: 'who'},
      {kind: 'trial', id: 'covered', only: 'result'},
    ] },
    'landmark-trials/earlytips': { n: 2, tools: [
      {kind: 'trial', id: 'earlytips', only: 'who'},
      {kind: 'trial', id: 'earlytips', only: 'result'},
    ] },
    'landmark-trials/forest': { n: 2 },
    'landmark-trials/lvtips': { n: 2, tools: [
      {kind: 'trial', id: 'earlytips'},
      {kind: 'trial', id: 'lvtips'},
    ] },
    'landmark-trials/monescillo': { n: 2, tools: [
      {kind: 'trial', id: 'monescillo'},
      {kind: 'trial', id: 'earlytips'},
    ] },
    'landmark-trials/predesci-arms': { n: 2, tools: [
      {kind: 'trial', id: 'predesci', only: 'who'},
      {kind: 'trial', id: 'predesci', only: 'result'},
    ] },
    'landmark-trials/rifaximin': { n: 2, tools: [
      {kind: 'trial', id: 'rifaximin', only: 'who'},
      {kind: 'trial', id: 'rifaximin', only: 'result'},
    ] },
    'tipping/surgery': { n: 2 },
    'tips-candidacy/trials': { n: 2, tools: [
      {kind: 'trial', id: 'earlytips'},
      {kind: 'trial', id: 'gavaprosec'},
    ] },
    'variceal-bleed/oct': { n: 2 },
    'varices/primary': { n: 2, tools: [
      {kind: 'trial', id: 'tripathi'},
      {kind: 'trial', id: 'shah'},
    ] },
  },
  'tablet-tall': {

  },
  'wide-short': {
    'albumin/trials': { n: 2, tools: [
      {kind: 'trial', id: 'answer'},
      {kind: 'trial', id: 'attire'},
    ] },
    'ascites/balance': { n: 3 },
    'ascites/lymph': { n: 2 },
    'ascites/map': { n: 2 },
    'carvedilol/evl': { n: 2 },
    'carvedilol/start': { n: 2 },
    'encephalopathy/prevent': { n: 4, tools: [
      {kind: 'trial', id: 'sharma', only: 'who'},
      {kind: 'trial', id: 'sharma', only: 'result'},
      {kind: 'trial', id: 'bass', only: 'who'},
      {kind: 'trial', id: 'bass', only: 'result'},
    ] },
    'hyperdynamic/rest': { n: 2 },
    'kidney/terli': { n: 2 },
    'landmark-trials/earlytips': { n: 2, tools: [
      {kind: 'trial', id: 'earlytips', only: 'who'},
      {kind: 'trial', id: 'earlytips', only: 'result'},
    ] },
    'landmark-trials/lvtips': { n: 2, tools: [
      {kind: 'trial', id: 'earlytips'},
      {kind: 'trial', id: 'lvtips'},
    ] },
    'landmark-trials/monescillo': { n: 2, tools: [
      {kind: 'trial', id: 'monescillo'},
      {kind: 'trial', id: 'earlytips'},
    ] },
    'landmark-trials/predesci-arms': { n: 2, tools: [
      {kind: 'trial', id: 'predesci', only: 'who'},
      {kind: 'trial', id: 'predesci', only: 'result'},
    ] },
    'landmark-trials/rifaximin': { n: 2, tools: [
      {kind: 'trial', id: 'rifaximin', only: 'who'},
      {kind: 'trial', id: 'rifaximin', only: 'result'},
    ] },
    'lobule/voronoi': { n: 2 },
    'ncph/path-psvdscore': { n: 4 },
    'ten-years/ascites': { n: 2 },
    'tipping/antibiotic-card': { n: 2 },
    'tips-candidacy/trials': { n: 2, tools: [
      {kind: 'trial', id: 'earlytips'},
      {kind: 'trial', id: 'gavaprosec'},
    ] },
    'tips-doppler/jet': { n: 2 },
    'tips-doppler/narrow': { n: 2 },
    'treatment/terli': { n: 3 },
    'variceal-bleed/oct': { n: 2 },
    'varices/primary': { n: 2, tools: [
      {kind: 'trial', id: 'tripathi'},
      {kind: 'trial', id: 'shah'},
    ] },
  },
  'wide': {
    'albumin/trials': { n: 2, tools: [
      {kind: 'trial', id: 'answer'},
      {kind: 'trial', id: 'attire'},
    ] },
    'ascites/balance': { n: 3 },
    'ascites/complications': { n: 2 },
    'ascites/lymph': { n: 2 },
    'encephalopathy/prevent': { n: 4, tools: [
      {kind: 'trial', id: 'sharma', only: 'who'},
      {kind: 'trial', id: 'sharma', only: 'result'},
      {kind: 'trial', id: 'bass', only: 'who'},
      {kind: 'trial', id: 'bass', only: 'result'},
    ] },
    'kidney/terli': { n: 2 },
    'landmark-trials/covered-arms': { n: 2, tools: [
      {kind: 'trial', id: 'covered', only: 'who'},
      {kind: 'trial', id: 'covered', only: 'result'},
    ] },
    'landmark-trials/earlytips': { n: 2 },
    'landmark-trials/forest': { n: 2 },
    'landmark-trials/lvtips': { n: 2, tools: [
      {kind: 'trial', id: 'earlytips'},
      {kind: 'trial', id: 'lvtips'},
    ] },
    'landmark-trials/monescillo': { n: 2, tools: [
      {kind: 'trial', id: 'monescillo'},
      {kind: 'trial', id: 'earlytips'},
    ] },
    'landmark-trials/predesci-arms': { n: 2, tools: [
      {kind: 'trial', id: 'predesci', only: 'who'},
      {kind: 'trial', id: 'predesci', only: 'result'},
    ] },
    'landmark-trials/rifaximin': { n: 2 },
    'pregnancy/scope': { n: 2 },
    'ten-years/ascites': { n: 2 },
    'tips-candidacy/trials': { n: 2, tools: [
      {kind: 'trial', id: 'earlytips'},
      {kind: 'trial', id: 'gavaprosec'},
    ] },
    'tips-complete/reduce': { n: 2 },
    'variceal-bleed/oct': { n: 3 },
    'varices/primary': { n: 2, tools: [
      {kind: 'trial', id: 'tripathi'},
      {kind: 'trial', id: 'shah'},
    ] },
  },
};
