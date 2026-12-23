// Same gradient, different patient: the printed Lecture notes in the manner of a physiology textbook (Mohammad, 23 Dec 2026; docs/decisions.md). The slides keep the talk's own words.
import type { LearnerFields } from '../learner.ts';

export const SAME_GRADIENT: Readonly<Record<string, LearnerFields>> = {
  ref: {
    title: 'PPG and HVPG in sinusoidal resistance',
    line: 'All of the resistance in this patient lies in the sinusoids, so the HVPG, {hvpg}, accounts for nearly all of the PPG, {ppg}. The portal vein carries '
      + '{pvFlow}.',
    notes: 'The hepatic venous pressure gradient (HVPG) is the wedged minus the free hepatic venous pressure, and it is the reference standard in cirrhosis. Sinusoidal '
      + 'resistance lies between the wedged and the free positions in the hepatic vein, so the HVPG includes it. The portal pressure gradient (PPG) is the directly '
      + 'measured portal vein pressure minus the IVC pressure. It is a little higher than the HVPG, because it also includes the small drops along the portal vein '
      + 'and from the hepatic vein to the IVC. '
      + '¶ An HVPG of {fact:hvpg.ormore-10-mmhg} or more is clinically significant portal hypertension. This patient is the first of four men with the same HVPG. '
      + 'They are matched to one decimal, and every other value that follows is calculated from that match. Source: AASLD 2024 statements 3 and 4.',
  },
  up: {
    title: 'Resistance in the portal tracts',
    line: 'In another patient with CSPH, part of the resistance lies in the portal tracts. The HVPG is {hvpg}, close to the first man’s {hvpg@ref}. The PPG is {ppg}, '
      + 'against {ppg@ref}.',
    notes: 'In obese and MASLD-related cirrhosis the HVPG may underestimate the true portal pressure gradient. An HVPG of {fact:hvpg.ormore-10-mmhg} or more still '
      + 'carries a higher risk of decompensation. '
      + '¶ One explanation is that part of the resistance lies in the portal venules and the periportal fibrosis. The blood loses some of its pressure there, before '
      + 'it reaches the sinusoids, and the wedged pressure reflects only the sinusoids. This mechanism is not proven. The gap in the figure is larger than usually '
      + 'seen, and in patients it is smaller and varies. '
      + '¶ The additional resistance also changes the path of the blood. In this patient more of the portal blood bypasses the liver than in the first man, and the '
      + 'liver receives less of its normal flow, although the HVPG is the same. The BMI and the diabetes describe the patient but do not enter the calculation of '
      + 'the pressures. Source: Baveno VIII 2.5; AASLD 2024 statement 5.',
  },
  flow: {
    title: 'High portal flow',
    line: 'In another patient with CSPH, the portal vein carries {pvFlow}, against {pvFlow@ref} in the first. The HVPG is {hvpg}. The same pressure drop at a higher '
      + 'flow means that the sinusoidal resistance (gradient ÷ flow) is lower.',
    notes: 'The same HVPG can come from a high flow through a lower resistance or from a low flow through a higher resistance, because the two are multiplied. '
      + '¶ In this patient the splanchnic arterioles are dilated, which is part of the hyperdynamic circulation of cirrhosis, and more blood enters the portal vein. '
      + 'His cirrhosis is milder than in the first man, and the higher flow brings the HVPG to the same value. The PPG is a little higher, and he has more ascites. '
      + '¶ The HVPG cannot separate flow from resistance. A portal vein Doppler or a measured flow is needed for this. A drug that lowers the inflow can lower the '
      + 'pressure without changing the sinusoids, for the same reason.',
  },
  shunt: {
    title: 'Splenorenal shunt with hepatofugal flow',
    line: 'The shunt carries the portal blood away from the liver. The PPG is {ppg}, level with the HVPG, and the portal flow is {pvFlow}, which is hepatofugal.',
    notes: 'A splenorenal shunt connects the splenic vein with the left renal vein. When a spontaneous shunt is large, as in end-stage cirrhosis, the portal blood '
      + 'leaves through it and the portal vein is decompressed. The flow in the portal vein can then reverse, away from the liver, and this is called hepatofugal '
      + 'flow. The portal vein drains the sinusoids in this state, and the portal pressure is set by the sinusoidal pressure. '
      + '¶ The hepatic vein catheter does not show the shunt, but imaging does. Portosystemic collaterals or hepatofugal flow on imaging are enough to diagnose '
      + 'CSPH, with or without an HVPG. Source: Arora 2015; AASLD 2024 statement 6.',
  },
  cost: {
    title: 'Effects of the shunt on the varices and on liver perfusion',
    line: 'The varices are {varix} and the platelets {plt}, better than in the first man. The liver receives {liver} of its normal flow, and the HE risk index (0 to '
      + '1) is in its high range.',
    notes: 'The shunt lowers the portal vein pressure, so the varices and the spleen are smaller and the platelet count is higher. These markers are followed in '
      + 'clinic, and in this patient they underestimate the severity of the disease. '
      + '¶ The blood in the shunt bypasses the liver and carries ammonia from the intestine into the systemic circulation. His history of overt encephalopathy '
      + 'points to the shunt, and the pressure measurements do not show it. The HE risk index is calculated from the shunt fraction and the hepatic blood flow, and '
      + 'it is the highest of the four patients. It is defined for this illustration and is not a clinically validated score.',
  },
  ladders: {
    title: 'Pressure profiles of the four patients',
    line: 'The HVPG bracket is the same in all four. The pressure upstream of it differs. It is highest with resistance in the portal tracts and lowest when a shunt '
      + 'drains the blood.',
    notes: 'Each pressure profile runs from the intestine to the right atrium. The HVPG bracket is the drop between the wedged and the free hepatic vein positions. In '
      + 'the man with a high inflow, the pressure upstream of the bracket is a little higher than in the first man.',
  },
  summary: {
    title: 'Four patients with the same HVPG',
    line: 'The HVPG reflects only the pressure drop across the sinusoids. Upstream resistance, the portal flow and a shunt lie outside it, so they are measured '
      + 'separately when the clinical findings do not fit the HVPG.',
    notes: 'Across the four patients the HVPG is the same, and the other measurements differ. When some of the resistance lies in the portal tracts, the HVPG misses '
      + 'that part. It cannot distinguish a high flow through a lower resistance from a low flow through a higher one, and it does not detect a collateral at all. '
      + '¶ A PPG shows the upstream resistance, a portal vein Doppler shows the flow, and cross-sectional imaging shows the collaterals. The four patients were '
      + 'matched to the same HVPG. In real patients the HVPG, the PPG and the flow vary together and with the cause. Source: Baveno VIII 2.5; AASLD 2024 statements '
      + '5 and 6.',
  },
  'summary-2': {
    title: 'Four patients with the same HVPG',
    line: 'The HVPG reflects only the pressure drop across the sinusoids. Upstream resistance, the portal flow and a shunt lie outside it, so they are measured '
      + 'separately when the clinical findings do not fit the HVPG.',
    notes: 'Across the four patients the HVPG is the same, and the other measurements differ. When some of the resistance lies in the portal tracts, the HVPG misses '
      + 'that part. It cannot distinguish a high flow through a lower resistance from a low flow through a higher one, and it does not detect a collateral at all. '
      + '¶ A PPG shows the upstream resistance, a portal vein Doppler shows the flow, and cross-sectional imaging shows the collaterals. The four patients were '
      + 'matched to the same HVPG. In real patients the HVPG, the PPG and the flow vary together and with the cause. Source: Baveno VIII 2.5; AASLD 2024 statements '
      + '5 and 6.',
  },
};
