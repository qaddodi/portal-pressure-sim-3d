// The HVPG re-wedge sequence of the presinusoidal talk (ncph), spread in after eus-ladder: a real low HVPG, the high direct gradient, a wedge that leaks, the re-wedge, a valid HVPG still low.

// No pressure is typed: words read live tokens ({hvpg}, {eus}, {pv}). The communication is a catheter finding only: the engine's params.catheter.communication/.beyond decide validity, no pressure.
import type { CopiedSlide } from './hp/types.ts';

const CATH = { kind: 'hvpg', catheter: true } as const;
const KICKER = 'Site of resistance';
/** The catheter the engine reports for: the right hepatic vein, wedged, with the communication present or not and the balloon beyond it or not. */
const catheter = (communication?: boolean, beyond?: boolean) => ({
  catheter: { vein: 'R', wedged: true, ...(communication === undefined ? {} : { communication, beyond }) },
});

const ALL: CopiedSlide[] = [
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
      'evidence against portal hypertension. The sequence goes on to ask what the HVPG leaves out and then what happens when the wedge is not isolated. ' +
      'Sources: Baveno VIII; Seijo 2012 (PMID 22721839).',
    ask: [
      'The wedge is isolated and the tracing is clean. What does a low HVPG tell you in a patient with varices?',
      'That the sinusoids are not where the resistance lies. It does not exclude portal hypertension upstream of them.',
    ],
  },
  {
    id: 'wedge-direct',
    cath: 'result',
    tool: CATH,
    data: 'tiles',
    tiles: ['hvpg', 'eus', 'pv'],
    key: ['hvpg', 'eus'],
    kicker: KICKER,
    site: 'presin',
    title: 'What does the direct gradient show?',
    line: 'The portal vein reads {pv}, and the EUS-PPG is {eus}. The HVPG of {hvpg} does not see that gradient, because the wedge sits downstream of the resistance.',
    notes:
      'The EUS-guided gradient is the pressure in the left portal vein minus the free pressure in the left hepatic vein, so it crosses the portal ' +
      'tracts that the wedged catheter never samples. The HVPG is the wedged minus the free hepatic venous pressure, which spans the sinusoids ' +
      'only. Sources: Santopaolo 2025 (PMID 40251984); Bissonnette 2012 (PMID 22554152); Baveno VIII.',
    ask: [
      'The portal vein pressure is high and the HVPG is low in the same patient. Is one of them wrong?',
      'No. They sample different segments: the portal vein is upstream of the resistance, the wedge is downstream of it.',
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
  {
    id: 'wedge-revalid',
    cath: 'result',
    comm: 'beyond',
    tool: { ...CATH, rewedge: true },
    data: 'tiles',
    tiles: ['hvpg', 'eus', 'pv'],
    key: ['hvpg', 'eus'],
    kicker: KICKER,
    site: 'presin',
    title: 'A valid HVPG, still low',
    line: 'Isolated, the wedge reads an HVPG of {hvpg}. The portal vein still reads {pv} and the EUS-PPG {eus}: the gap lies upstream of the sinusoids, where the wedge does not reach.',
    notes:
      'The re-wedged HVPG is valid and, in presinusoidal disease, still low, so the communication explains why a reading was lost and not why it is ' +
      'low. The EUS-PPG is the left portal vein pressure minus the free left hepatic vein pressure; the HVPG is the wedged minus the free right ' +
      'hepatic vein pressure. The two sample different segments, which is why they differ. Sources: Santopaolo 2025 (PMID 40251984); Bissonnette ' +
      '2012 (PMID 22554152); Baveno VIII.',
    ask: [
      'After the re-wedge the HVPG is valid and still low, with a high portal pressure. What does that mean?',
      'The HVPG is correct for what it measures, the sinusoids. The resistance is upstream of them, in the portal tracts.',
    ],
  },
];

/** The two slides that need nothing new from the engine: they stand in the talk now. */
export const WEDGE_SEQUENCE: CopiedSlide[] = ALL.slice(0, 2);
/** The leak, the re-wedge and the valid HVPG again read the engine's communication params (PSVD pin): spread after WEDGE_SEQUENCE when the pin lands. */
export const WEDGE_COMMUNICATION: CopiedSlide[] = ALL.slice(2);
