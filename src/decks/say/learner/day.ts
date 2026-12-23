// A day in the portal vein: the printed Lecture notes in the manner of a physiology textbook (Mohammad, 23 Dec 2026; docs/decisions.md). The slides keep the talk's own words.
import type { LearnerFields } from '../learner.ts';

export const DAY: Readonly<Record<string, LearnerFields>> = {
  fasting: {
    title: 'Fasting portal pressure and flow',
    line: 'Before breakfast, the portal vein pressure is {pv} and the portal venous velocity is {pvVel}. Ordinary daily events change both.',
    notes: 'The portal pressure depends on the flow into the portal vein and on the resistance of the liver, and the flow changes during the day. Portal flow increases '
      + 'after a meal. Before a difference between two Doppler studies is attributed to progression of liver disease, check when each study was performed. '
      + '¶ This first measurement is made with no meal, no IV fluid and quiet breathing, and the Doppler sample volume is in the main portal vein. The fasting '
      + 'values are the baseline for the sections that follow. The effects shown for a meal, a liter of fluid and a Valsalva maneuver are illustrative. Baveno VIII '
      + 'gives one rule about timing, which is that liver stiffness is measured fasting. It does not state what any of these events does to the portal pressure. '
      + '¶ In patients the HVPG follows a small daily rhythm. In ten patients with alcohol-associated cirrhosis it peaked at about 8:30 AM and fell to a low of 16.8 '
      + 'mmHg at 7 PM. A survey of the time of 101 variceal bleeds found two peaks across the day (García-Pagán and colleagues, Hepatology 1994). The values of this '
      + 'patient do not include a daily rhythm, so his fasting value is a baseline and may not be the lowest of the day.',
  },
  meal: {
    title: 'Portal flow and pressure after a meal',
    line: 'Thirty minutes after a meal, portal flow is {pvFlow} and the portal vein pressure is {pv}. Liver stiffness is {lsm}, and for this reason VCTE is performed '
      + 'fasting.',
    notes: 'After a meal the splanchnic arterioles dilate, and more blood flows through the intestine into the portal vein. The intrahepatic resistance does not change '
      + 'in this patient, so the higher flow raises the portal pressure, and the liver stiffness rises with it. In patients with cirrhosis a test meal also '
      + 'increases the HVPG. The splanchnic arterioles are already dilated in cirrhosis, so they respond less than in a healthy person. '
      + '¶ Liver stiffness is measured by vibration-controlled transient elastography (VCTE). Baveno VIII applies the fasting rule to the diagnosis of compensated '
      + 'advanced chronic liver disease (cACLD) and to the diagnosis of CSPH. Source: Baveno VIII 1.4; Berzigotti 2013.',
  },
  fluid: {
    title: 'Portal, IVC and hepatic venous pressures after a liter of saline',
    line: 'While fasting, he receives 1 L of IV saline. The portal pressure rises to {pv} and the IVC pressure to {ivc}. The HVPG changes very little, from '
      + '{hvpg@fasting} to {hvpg}, because the sinusoids distend and the resistance of the liver falls as the flow rises to {pvFlow}.',
    notes: 'The saline is infused over 10 to 15 minutes and expands the whole venous compartment. The free hepatic venous pressure (FHVP) rises with the IVC pressure, '
      + 'and the wedged hepatic venous pressure (WHVP) rises with the portal vein pressure. '
      + '¶ The HVPG therefore remains reliable after IV fluid. An isolated portal vein pressure does not, because it increases with the volume given even when the '
      + 'gradient is unchanged. The guidelines give no figure for this effect, and the values are calculated for this patient.',
  },
  breath: {
    title: 'Portal pressure during deep breathing',
    line: 'With deep breathing, the portal pressure varies with each respiratory cycle.',
    notes: 'Each respiratory cycle changes the intrathoracic and the intra-abdominal pressure. These pressures act on the hepatic veins and the portal vein from '
      + 'outside, so the pressures measured inside the veins rise and fall with each breath. The strip on the trace is a schematic rhythm timed to the heart rate of '
      + 'this patient, and it is not a recorded ECG.',
  },
  'breath-2': {
    title: 'Mean portal pressure and HVPG during breathing',
    line: 'The HVPG barely changes from {hvpg@fasting}, and the mean portal pressure stays at {pv}.',
    notes: 'The HVPG of this patient is calculated from mean pressures. In practice it is also read from the mean over a stable stretch of tracing, because the '
      + 'instantaneous pressures vary with respiration.',
  },
  strain: {
    title: 'Valsalva maneuver',
    line: 'During a Valsalva maneuver, the intrathoracic and intra-abdominal pressures rise. The portal vein pressure increases and the MAP falls. On release, both '
      + 'return to baseline.',
    notes: 'A Valsalva maneuver is forced expiration against a closed glottis. In this patient the strain builds over 1.5 seconds, and the right atrial pressure '
      + 'rises with the portal vein pressure. The high intrathoracic pressure opposes the return of venous blood to the heart. The cardiac output decreases, and '
      + 'the arterial pressure falls with it. After release the venous return recovers, and the pressures return to baseline within a few seconds. ¶ The HVPG is '
      + 'lower during the strain, because less blood flows through the liver and a smaller pressure difference is needed to drive it. No trace of the strain is '
      + 'recorded here. The guidelines do not state what a Valsalva maneuver does to the portal pressure, and the values are calculated for this patient. The '
      + 'same physiology applies in the second stage of labor, and in coughing or straining in a patient with a hernia. Source: Shirbache 2025.',
  },
  summary: {
    title: 'Summary of changes in portal pressure over a day',
    line: 'A meal raises portal flow, portal pressure and liver stiffness. Saline raises the portal and IVC pressures together and lowers the liver resistance, so the '
      + 'gradient barely changes. Breathing also barely changes it.',
    notes: 'A Valsalva maneuver raises the portal pressure only while it is held. A meal acts through splanchnic vasodilation, and liver stiffness is measured fasting '
      + 'for that reason. The guidelines give no figure for these effects, and the values are calculated for this patient. '
      + '¶ Exercise is not included in this patient’s values. In 8 patients with portal hypertension, cycling at 30% of peak workload raised the HVPG from 16.7 to '
      + '19.2 mmHg and reduced the hepatic blood flow (García-Pagán and colleagues, Gastroenterology 1996). The gradient is equal to the flow multiplied by the '
      + 'resistance, so a gradient that rises while the flow falls indicates a higher resistance in the liver. In a double-blind study of 23 patients during '
      + 'moderate exercise, the HVPG rose from 16.7 to 19.0 mmHg on placebo and fell from 16.3 to 12.9 mmHg on propranolol (Bandi and colleagues, Hepatology 1998). '
      + 'Source: Baveno VIII 1.4; Møller 2025.',
  },
};
