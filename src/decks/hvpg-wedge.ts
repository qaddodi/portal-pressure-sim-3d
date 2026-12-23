// The isolated wedge in the HVPG talk, after its presinusoidal slide: a real low HVPG, a wedge that leaks through a communication, the re-wedge.
// No pressure is typed. The communication is a catheter finding only: the engine's params.catheter decides whether a reading is valid.
import type { CopiedSlide } from './hp/types.ts';

const CATH = { kind: 'hvpg', catheter: true } as const;
const KICKER = 'Where HVPG misleads';
/** The catheter the engine reports for: the right hepatic vein, wedged, with the communication present or not and the balloon beyond it or not. */
const catheter = (communication?: boolean, beyond?: boolean) => ({
  catheter: { vein: 'R', wedged: true, ...(communication === undefined ? {} : { communication, beyond }) },
});

export const WEDGE_SLIDES: CopiedSlide[] = [
  {
    id: 'wedge-valid',
    cath: 'result',
    params: catheter(),
    tool: CATH,
    kicker: KICKER,
    site: 'presin',
    title: 'Is the low HVPG real?',
    line: 'With the balloon isolating the segment and a clean tracing, the HVPG of {hvpg} is a valid measurement. It is low because it spans only the sinusoids.',
    notes:
      'A valid wedge is an isolated one: the balloon seals the hepatic vein, the static column equilibrates with the sinusoids upstream, and the ' +
      'tracing loses its pulsatility. In presinusoidal resistance that sinusoidal pressure is near normal, so a clean, valid HVPG is low and is not ' +
      'evidence against portal hypertension. ' +
      'Sources: Baveno VIII; Seijo 2012 (PMID 22721839).',
    ask: [
      'The wedge is isolated and the tracing is clean. What does a low HVPG tell you in a patient with varices?',
      'That the sinusoids are not where the resistance lies. It does not exclude portal hypertension upstream of them.',
    ],
  },
  {
    id: 'wedge-leak',
    cath: 'wedge',
    comm: 'leak',
    params: catheter(true, false),
    tool: CATH,
    kicker: KICKER,
    site: 'presin',
    title: 'What if the contrast escapes?',
    line: 'A small injection should stay in the vein. Here it fills a neighboring hepatic vein through a communication, so the segment is not isolated and no HVPG is reported.',
    notes:
      'Hepatic vein-to-vein communications are common in idiopathic portal hypertension and can prevent a reading (Seijo 2012, PMID 22721839; EASL ' +
      'vascular liver disease guidance). Blood leaves the occluded segment through a neighboring vein, so the wedged column no longer equilibrates ' +
      'with the sinusoids alone: the tracing is unstable, the venogram shows contrast leaving, and the reading is not reported. Model limit: the ' +
      'model carries the communication only as a catheter finding. The size of the pressure error it causes is not modeled, because no source read ' +
      'here gives it, so the sag drawn on the tracing is an illustration and not a computed value. Where the communication lies in relation to the ' +
      'balloon is a drawing choice.',
    ask: [
      'Contrast injected beyond the inflated balloon fills a neighboring hepatic vein. Can you report the HVPG?',
      'No. The segment is not isolated, so the wedged pressure is not a sinusoidal pressure. Re-wedge beyond the communication.',
    ],
  },
  {
    id: 'wedge-rewedge',
    cath: 'wedge',
    comm: 'beyond',
    params: catheter(true, true),
    tool: { ...CATH, rewedge: true },
    kicker: KICKER,
    site: 'presin',
    title: 'How is the wedge made valid again?',
    line: 'Deflate the balloon, advance the catheter past the communication and inflate it again. The contrast now stays in the vein and the tracing settles.',
    notes:
      'The catheter is advanced beyond the branch so the segment the balloon seals no longer includes the communication, then the wedge is ' +
      'confirmed again with a small contrast injection that stays in place. How far the tip advances here is a drawing choice for the picture: the ' +
      'engine knows only whether a communication exists and whether the balloon lies beyond it. Sources: Seijo 2012 (PMID 22721839); Baveno VIII.',
    ask: [
      'The wedge leaks through a communication. What do you do next?',
      'Deflate, advance the catheter beyond the communication, wedge again, and confirm with contrast that it stays in the vein.',
    ],
  },
];
