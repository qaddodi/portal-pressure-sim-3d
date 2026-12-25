// A falsely low HVPG in the HVPG talk: a patient whose gradient is truly high, a venovenous collateral that drains the wedge, the re-wedge past it (his ruling, 23 Dec 2026).
// No pressure is typed: the true readings are the model's, and so are the leaking wedge's ({whvpLeak}, {hvpgLeak}: the engine's wedgeLeak, his card, 24 Dec 2026).
import type { CopiedSlide } from './hp/types.ts';

const CATH = { kind: 'hvpg', catheter: true } as const;
const KICKER = 'Where HVPG misleads';
/** The catheter the engine reports for: the right hepatic vein, wedged, with the collateral there and the balloon beyond it or not. */
const catheter = (beyond: boolean) => ({ catheter: { vein: 'R', wedged: true, communication: true, beyond } });

export const WEDGE_SLIDES: CopiedSlide[] = [
  {
    id: 'wedge-low',
    preset: 'cirr-decomp',
    cath: 'result',
    comm: 'unseen',
    params: catheter(false),
    tool: CATH,
    kicker: KICKER,
    site: 'sin',
    title: 'Does this HVPG fit the patient?',
    vignette: 'A man with decompensated cirrhosis has ascites and large esophageal varices.',
    line: 'He has ascites and large varices, which form only at {fact:hvpg.ge-10-mmhg}, yet the HVPG reads {hvpgLeak}. A faulty wedge is more likely than mild disease.',
    notes:
      'Ascites and varices from cirrhosis form at an HVPG of {fact:hvpg.ge-10-mmhg}, so a reading well under that does not fit this patient. The usual ' +
      'reason in cirrhosis is technical: the balloon has not isolated the segment. Venovenous collaterals between hepatic veins are common. ' +
      'In 222 measurements made at TIPS placement they were seen in 36.5%, and in 134 patients with alcohol-associated cirrhosis in 19.4%. ' +
      'The free pressure is not affected. The patient on this slide, and his pressures, are the same on the next two slides. ' +
      'Sources: Ma 2020 (PMID 33261743); Zhang 2023 (PMID 38111777); Baveno VIII.',
    ask: [
      'A patient with cirrhosis, ascites and large varices has a low HVPG. What do you suspect first?',
      'A wedge that is not isolated. Inject a little contrast beyond the balloon and look for a venovenous collateral.',
    ],
  },
  {
    id: 'wedge-leak',
    cath: 'wedge',
    comm: 'leak',
    params: catheter(false),
    tool: CATH,
    kicker: KICKER,
    site: 'sin',
    title: 'Why does the wedge read low?',
    line: 'Contrast escapes through a venovenous collateral into a neighboring hepatic vein. The wedged segment drains the same way, so the WHVP reads only {whvpLeak}.',
    notes:
      'Contrast injected beyond the inflated balloon should stay in the vein. Here it fills a neighboring hepatic vein, so blood behind the balloon ' +
      'still flows out, and the WHVP falls from the sinusoidal pressure toward the free pressure. How far it falls depends on the size of the ' +
      'collateral. In 222 measurements, mild shunts changed little; with moderate shunts the mean HVPG was 13.9 mmHg against a portal gradient of ' +
      '25.0 mmHg, and with severe shunts 8.3 against 23.5 mmHg (Ma 2020). The HVPG is not valid and is not reported. The low readings here are ' +
      'the model\'s: blood crosses the sinusoids of the wedged segment and leaves by the collateral, whose width was set to match the severe shunts in ' +
      'that study. The place of the collateral is a drawing choice. ' +
      'Sources: Ma 2020 (PMID 33261743); Seijo 2012 (PMID 22721839).',
    ask: [
      'Contrast injected beyond the inflated balloon fills a neighboring hepatic vein. Can you report the HVPG?',
      'No. The segment is not isolated, so the wedged pressure is lower than the sinusoidal pressure and the HVPG is falsely low.',
    ],
  },
  {
    id: 'wedge-rewedge',
    cath: 'result',
    comm: 'beyond',
    params: catheter(true),
    tool: { ...CATH, rewedge: true },
    kicker: KICKER,
    site: 'sin',
    title: 'What is his true HVPG?',
    line: 'With the balloon advanced past the collateral, the contrast stays and the WHVP rises to {whvp}. The HVPG is {hvpg}, not {hvpgLeak@wedge-low}.',
    notes:
      'Deflate the balloon, advance the catheter past the collateral, inflate again and repeat the contrast injection. The segment beyond the ' +
      'balloon is now isolated, its column is static, and the WHVP again reflects the sinusoidal pressure. The free pressure has not changed. If no ' +
      'position gives an isolated wedge, try another hepatic vein or measure the portal vein directly; direct portal measurement is what Ma 2020 ' +
      'advises for moderate and severe shunts. Sources: Ma 2020 (PMID 33261743); Seijo 2012 (PMID 22721839); Baveno VIII.',
    ask: [
      'The wedge leaks through a venovenous collateral. What do you do next?',
      'Deflate, advance the catheter beyond the collateral, wedge again, and confirm with contrast that it stays in the vein.',
    ],
  },
];
