// The shapes the copied decks have (src/decks/hp/data/*.copied.ts). A slide's fields are the deck's own, documented at the top of
// src/ui/decks.js; they are kept as written, so the type only names the ones the 3D layer reads and leaves the rest open.

export type Json = string | number | boolean | null | Json[] | { [k: string]: Json };
type Table = { [k: string]: Json };

export interface CopiedSlide {
  id: string;
  /** (a slide that is only a visual, the ladders, has none of its own words) */
  kicker?: string;
  title?: string;
  line?: string;
  /** the line until the procedure's result is on the figure (schema.ts Slide.lineAhead) */
  lineAhead?: string;
  notes?: string;
  ask?: [string, string];
  site?: string | null;
  vignette?: string | null;
  sex?: 'man' | 'woman';
  caseQ?: string | null;
  caveat?: string | null;
  cite?: string | null;
  /** Words of the line that point at a figure part (word → part), or just the parts the slide lights (a list). */
  terms?: Record<string, string> | string[] | null;
  eq?: [string, ...string[]] | null;
  // the organs whose names the figure writes while this slide stands (ids: liver, heart ...); the others stay unnamed even with Organ names on.
  // An organ the slide outlines is named anyway. Absent: every organ, as the setting says.
  organNames?: string[];
  // the model: applied to the slide before's, in this order
  preset?: string | null;
  presetDays?: number | null;
  params?: Table | null;
  action?: Table | Table[] | null;
  days?: number | null;
  relax?: number | null;
  /** the id of an earlier slide whose settled state this slide starts from (the engine's restoreStep), in place of the slide before's: its own steps, if any, act on it */
  sameAs?: string | null;
  ramp?: Table | null;
  lapse?: Table | null;
  // the figure
  cam?: string | string[] | number[] | Table | null;
  view?: string | null;
  lens?: string | null;
  labels?: string[] | null;
  cath?: string | null;
  comm?: string | null;
  mark?: Table | Table[] | null;
  callout?: Json;
  reads?: string[] | null;
  scales?: Json;
  wash?: boolean | null;
  procedure?: string | Table | null;
  // the cards
  data?: string | null;
  tiles?: string[] | null;
  key?: string[] | null;
  delta?: boolean | string | null;
  /** which use of the drug the HVPG response tile judges: primary prophylaxis, the acute IV propranolol test (both a fall of ≥10%)
   *  or secondary prophylaxis after a bleed (≥20%); decks/overlay/controls.ts RESPONSE_RULE */
  hvpgRule?: 'primary' | 'acute' | 'secondary' | null;
  /** the response rule drawn as a ruler under the words, this slide's fall marked (ui/cards/ResponderRuler.tsx; set by overlay/controls.ts RESPONSE_RULER; needs `hvpgResp`) */
  ruler?: { kind: 'choice' | 'fall'; whose?: 'his' | 'her' } | null;
  tool?: import('./tool-spec.ts').ToolSpec | null;
  visual?: string | null;
  compare?: Table[] | null;
  whatIf?: Table | null;
  // what the 3D app adds to a slide (src/decks/overlay.ts merges these on at load; a copied deck never has them, so a re-copy cannot touch them)
  /** a second level tab beside `site` */
  also?: string | null;
  /** the 3D camera policy: the camera it replaces, the one it frames instead, and the context floor (overlay/frames.ts) */
  frame?: import('../overlay/frames.ts').FrameFix | null;
  /** the liver-function card's facts (ui/charts/scores/model.ts ScoreFacts and focus) */
  scores?: import('../overlay/scores.ts').SlideScores | null;
  /** the split orbit: the words over each liver (decks/split-slides.ts) */
  split?: import('../split-slides.ts').SplitSlide | null;
  /** a question the room answers before the model reveals (decks/interact.ts) */
  interact?: import('../interact.ts').Interact | null;
  [k: string]: unknown;
}

export interface CopiedDeck {
  id: string;
  title: string;
  short?: string;
  head?: string;
  topic?: string;
  level: string;
  minutes: number;
  summary: string;
  objectives: string[];
  checks: [string, string][];
  sections?: [string, string[]][] | null;
  slides: CopiedSlide[];
  [k: string]: unknown;
}
