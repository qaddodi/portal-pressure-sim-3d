// The 3D app's changes to slide CONTROLS (owner, 26 Nov, after the controls audit: reports/slide-controls-audit.md). The copy stays the deck character for character; these are laid on
// when a deck loads (decks/overlay.ts withOverlay), by "deck/slide", and tests/controls-amend.test.ts fails if a re-copy moves what they anchor on.
//   1. The beta-blocker response buttons stand for HVPG falls of about 5%, 15% and 25% (Mohammad: "sure"). A slide's patient answers a gain in its own way (propranolol only scales
//      the splanchnic part, carvedilol the sinusoidal part too), so each slide carries the three gains solved on its own patient (RESPONSE_USUAL, RESPONSE_CUTS; tests/controls-amend.test.ts re-solves
//      them on the engine), and the slide's own state is the usual responder's.
//   2. Each responder button brings its own line (Mohammad: "sure"); the usual responder keeps the slide's.
//   3. Partial splenic embolization is shown at 4 weeks: the infarct takes weeks in the model (engine SPLEEN_INFARCT, tau 14 days), and pressed on the slide's own day it showed nothing.
//   4. "Fenestrae open" (Lobule 4) is taken off: it redrew the pores and moved no number (Mohammad: "remove it unless it adds something").
import type { CopiedDeck } from '../hp/types.ts';
import { expandFactsIn } from '../../clinical/expand.ts';
import { fact } from '../../clinical/facts.ts';
import { CHOICE_NOUNS } from './choice-nouns.ts';

type Loose = Record<string, any>;

/** The HVPG falls the None, Usual and Strong buttons stand for (percent, from the slide `hvpgResp` names): the usual responder's, about 15%; and the cut-offs the
 *  None and Strong buttons are judged by (Mohammad, 6 Dec 2026, "judge by the response cut-offs"): None under the response rule's fall (fact nsbb.response.primary,
 *  10%), Strong at least twice it. They were 5% and 25% exactly until engine 6abeae3, where propranolol's heart part alone lowers the PREDESCI patient's HVPG 8.9%
 *  and carvedilol's portal answer tops out at 22%: what the buttons teach is no response and a strong one, not a number. */
export const RESPONSE_USUAL = 15;
export const RESPONSE_CUTS = { none: fact('nsbb.response.primary').value as number, strong: 2 * (fact('nsbb.response.primary').value as number) } as const;

/** Each response slide's three gains (engine `nsbbGain`): None none at all (the drug's heart and vessel part alone), Usual for RESPONSE_USUAL,
 *  Strong well past RESPONSE_CUTS.strong; and the lines its None and Strong buttons bring. */
type Response = Readonly<Record<string, { gains: readonly [number, number, number]; lines: readonly [string, null, string] }>>;
const RESPONSE_DATA: Response = {
  'landmark-trials/predesci-test': {
    // (propranolol's fall with no portal effect at all, gain 0, is already 4.5% here: its heart-rate part)
    // (4.25, was 4.75: re-solved on engine 9292fb6, F-11, where 4.75 gave 27.7%)
    gains: [0, 1.55, 4.25],
    lines: [
      'As a non-responder, his HVPG falls less than 10% on propranolol. In PREDESCI he would have been given carvedilol.',
      null,
      'As a strong responder, his HVPG falls by about a quarter. In the trial, a fall of {fact:nsbb.response.primary} on IV propranolol meant he stayed on propranolol.',
    ],
  },
  'carvedilol/start': {
    // (1.7, was 1.3: since ruling Q1 A (3 Dec 2026) a strong responder's answer is portal only, the blood pressure falling no further than the usual responder's)
    // ([0, 0.61, 1.4], were [0.3, 0.82, 1.7]: re-solved on engine 9292fb6, F-11, where they gave 8.2, 17.2 and 28.4%. Her ascites drains a little on carvedilol, and that now lowers
    // the HVPG too (concession carv-3mo-ceiling, the gut-inflow thread). A non-responder's 5% is now carvedilol's heart and vessel part alone, with no portal gain.)
    // (Re-solved on engine 6abeae3, 6 Dec 2026: none 5.3%, usual 15.3%; her portal answer tops out at 22% whatever the gain, so the strong responder is 2.3, past 20%)
    // (Re-solved on engine edd57d9, 8 Dec 2026, PR 66: carvedilol's right atrium now rises +1.2, so at gain 0 her HVPG ROSE 0.8% while the None button read "lowers".)
    // (0.2 gives a fall of 3.1%, still short of a response; usual 14.5%, strong 26.7%)
    gains: [0.2, 0.87, 2.3],
    lines: [
      'As a non-responder, carvedilol lowers her HVPG only a little, short of a response, {fact:nsbb.response}. '
        + 'It is started without an HVPG, so she stays on it.',
      null,
      'As a strong responder, carvedilol lowers her HVPG by more than a fifth. That is a response: {fact:nsbb.response}.',
    ],
  },
};
export const RESPONSE: Response = expandFactsIn(RESPONSE_DATA);

/** Which use of the drug each HVPG response tile judges (owner, 27 Nov, C2): a fall of ≥10% in primary prophylaxis and in the acute IV propranolol test, ≥20% (or an HVPG ≤12 mmHg) after a bleed.
 *  Every slide with a response tile (`hvpgResp`) is here, and its words name the use (tests/response-rule.test.ts).
 *  The treatment talk's patient has never bled, so its response is the primary one (owner, 28 Nov 2026; before that the patient was judged as after a bleed). */
export const RESPONSE_RULE: Readonly<Record<string, 'primary' | 'acute' | 'secondary'>> = {
  // two rules (owner, 11 Dec 2026, deck review card 1; his one-rule Q12 of 3 Dec is replaced): the post-bleed slide is judged by ≥20% or an HVPG ≤12 mmHg
  'next-bleed/nsbb': 'secondary',
  'landmark-trials/predesci-test': 'acute',
  'carvedilol/carv-sin': 'primary',
  'carvedilol/start': 'primary',
  'varices/predesci': 'primary',
  'treatment/prop': 'primary',
  'treatment/carv': 'primary',
  'treatment/carv-sin': 'primary',
  'ten-years/carv': 'primary',
};

/** The slides whose words state the response rule draw it as a ruler with the patient's HVPG fall marked (owner, 21 Dec 2026, docs/approved/responder-ruler.md): `choice` where the cut-off picks
 *  a drug (PREDESCI), `fall` where it names the fall's two bands. The slide also names its baseline (`hvpgResp`) and its rule (RESPONSE_RULE). */
export const RESPONSE_RULER: Readonly<Record<string, { kind: 'choice' | 'fall'; whose?: 'his' | 'her' }>> = {
  'landmark-trials/predesci-test': { kind: 'choice', whose: 'his' },
  'carvedilol/carv-sin': { kind: 'fall' },
  'carvedilol/start': { kind: 'fall' },
  'varices/predesci': { kind: 'fall' },
  'treatment/carv-sin': { kind: 'fall' },
  'ten-years/carv': { kind: 'fall' },
  'next-bleed/nsbb': { kind: 'fall' },
};

/** Compare buttons that need days to show what they do: `deck/slide/label` → the days and the label it then carries. */
export const BUTTON_DAYS: Readonly<Record<string, { days: number; label: string }>> = {
  'gastric-varices/splenectomy/Partial embolization': { days: 28, label: 'Partial embolization, 4 weeks on' },
};

/** Slides whose compare row is taken off. */
export const NO_COMPARE: readonly string[] = ['lobule/cirr'];

/** The speaker notes' old responder percentages, replaced by what the buttons now give. */
const NOTES: Readonly<Record<string, { from: string; to: string }>> = {
  'carvedilol/start': {
    from: 'with a non-responder the HVPG falls about 7%, with a usual responder about 19% and with a strong responder about 27% (model values on a decompensated patient)',
    to: 'with a non-responder the HVPG falls about 2%, with a usual responder about 15% and with a strong responder about 26% (model values)',
  },
};

/** The deck with the control changes laid on a copy (the loaded module is never changed). A slide or a button that is not there is left alone. */
export function amendControls(deck: CopiedDeck): CopiedDeck {
  const mine = (k: string) => k.startsWith(`${deck.id}/`);
  const keys = [...Object.keys(RESPONSE), ...Object.keys(RESPONSE_RULE), ...Object.keys(RESPONSE_RULER), ...Object.keys(BUTTON_DAYS)];
  keys.push(...NO_COMPARE, ...Object.keys(NOTES), ...Object.keys(CHOICE_NOUNS));
  if (!keys.some(mine)) return deck;
  const d = JSON.parse(JSON.stringify(deck)) as CopiedDeck, slides = d.slides as Loose[];
  const by = (key: string): Loose | undefined => (mine(key) ? slides.find((s) => s.id === key.slice(deck.id.length + 1).split('/')[0]) : undefined);
  for (const [k, r] of Object.entries(RESPONSE)) {
    const s = by(k);
    if (!s || s.response !== true) continue;
    s.params = { ...(s.params ?? {}), nsbbGain: r.gains[1] };
    s.responseGains = [...r.gains];
    s.responseLines = [...r.lines];
  }
  for (const [k, rule] of Object.entries(RESPONSE_RULE)) { const s = by(k); if (s) s.hvpgRule = rule; }
  for (const [k, ruler] of Object.entries(RESPONSE_RULER)) { const s = by(k); if (s) s.ruler = { ...ruler }; }
  for (const [k, b] of Object.entries(BUTTON_DAYS)) {
    const s = by(k), label = k.split('/')[2];
    const o = Array.isArray(s?.compare) ? (s!.compare as Loose[]).find((x) => x.label === label) : undefined;
    if (o) { o.days = b.days; o.label = b.label; }
  }
  for (const k of NO_COMPARE) { const s = by(k); if (s) delete s.compare; }
  // the noun over a row of choices (owner, 11 Dec 2026, B3): a field of the slide, read by controls.ts compareOf into the row's own data
  for (const [k, n] of Object.entries(CHOICE_NOUNS)) { const s = by(k); if (s && (s.compare || s.response === true)) s.compareNoun = n; }
  for (const [k, n] of Object.entries(NOTES)) { const s = by(k); if (s && typeof s.notes === 'string') s.notes = s.notes.replace(n.from, n.to); }
  return d;
}
