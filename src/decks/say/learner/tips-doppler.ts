// Doppler ultrasound of TIPS: the printed Lecture notes in the manner of a physiology textbook (Mohammad, 23 Dec 2026; docs/decisions.md). The slides keep the talk's own words.
import type { LearnerFields } from '../learner.ts';

export const TIPS_DOPPLER: Readonly<Record<string, LearnerFields>> = {
  before: {
    title: 'Doppler study before TIPS',
    line: 'Sinusoidal resistance slows the main portal vein to {fact:velocity.lt-16-cms|pill}, so the portal veins are indigo or blue on the velocity map. In this '
      + 'patient the hepatic vein waveform under the trace is triphasic. Every follow-up study is compared with this one.',
    notes: 'The pre-TIPS study documents portal vein patency and records the flow direction and velocity. In decompensated cirrhosis main portal vein flow may also be '
      + 'bidirectional or hepatofugal (away from the liver). On the velocity map each vessel is judged against its own normal range. Indigo is slower, teal is '
      + 'normal and coral is faster, and after TIPS these velocities should rise. '
      + '¶ The strip under the trace is the right hepatic vein. Its waveform follows the right atrial pressure. A small reversal (a), the forward wave of systole '
      + '(S), a short pause (v) and the forward wave of diastole (D) make it triphasic. In cirrhosis the liver is less compliant, and the waveform is often '
      + 'flattened already. In 60 patients it was normal in half and dampened or flat in the rest, more often with a worse Child–Pugh class (Bolondi and colleagues, '
      + 'Radiology 1991). For this reason the follow-up studies are compared with the patient\'s own baseline study. The “Doppler of the portal system” talk explains '
      + 'the waveform. Source: Kummari 2026.',
  },
  jet: {
    title: 'Stent velocities in a patent TIPS',
    line: 'The stent lowers the gradient from {ppg@before} to a portosystemic gradient (PSG) of {ppg}. The velocity is sampled at three points, and '
      + '{fact:stent.lt-90-cms|pill} or {fact:velocity.gt-190-cms|pill} at any one suggests stenosis.',
    notes: 'A covered stent, here {tipsLumen} in diameter, traverses the liver from the right portal vein to the right hepatic vein. Its resistance is low, so it '
      + 'diverts most portal flow directly to the systemic circulation. The stent is narrower than the portal vein, so the velocity rises as blood enters it. Flow '
      + 'is directed toward the heart along its whole length. '
      + '¶ A baseline Doppler study is done in the first weeks after placement. The stent is sampled at the portal end (proximal), in the middle (mid) and at the '
      + 'hepatic vein end (distal). A stenosis can form at any of them, so the three velocities are read separately, each against the baseline study. In shunts '
      + 'confirmed patent at venography, mean peak velocities were about 140 cm/s proximally, {fact:velocity.range-150-to-185-cms} mid stent and '
      + '{fact:stent.range-140-to-170-cms} distally, often highest mid stent in 8 mm stents (Mitchell et al., 2025). '
      + '¶ A change of {fact:velocity.gt-50-cms} from the baseline study also suggests stenosis. The cut-offs came from bare stents, and covered stents develop '
      + 'stenosis far less often, so with a covered stent this change carries more weight.',
    caveat: 'In this patient the patent stent reads about 10% lower at its portal end than mid stent. In patients the three velocities often differ by a few tens of '
      + 'cm/s.',
  },
  alias: {
    title: 'Aliasing',
    line: 'The velocity scale reaches 120 cm/s each way and the stent velocity is higher, so the peaks wrap below the baseline. This is called aliasing, and the flow '
      + 'is not reversed.',
    notes: 'Pulsed-wave Doppler samples the echoes intermittently, at the pulse repetition frequency (PRF). It can measure a frequency shift only up to half the PRF. '
      + 'This maximum is called the Nyquist limit, and the scanner displays it as the velocity scale. When the velocity exceeds the limit, the part of the spectrum '
      + 'above it is displayed on the other side of the baseline, and the true peak is obscured. '
      + '¶ Shifting the baseline gives the direction of flow more of the scale without changing the Nyquist limit, so the whole spectrum fits above it. Raising the '
      + 'velocity scale (a higher PRF) raises the limit itself. A lower-frequency transducer also helps, because the same velocity then produces a smaller frequency '
      + 'shift. The peak velocity is measured only once the whole spectrum is displayed without aliasing. Source: Tissot 2017.',
  },
  mpv: {
    title: 'Main portal vein velocity after TIPS',
    line: 'With the stent patent, main portal vein velocity rises above baseline, usually {fact:velocity.gt-30-cms|pill}. A later fall to '
      + '{fact:velocity.lt-30-cms|pill} is one sign of TIPS stenosis. Under the trace, the hepatic vein is monophasic and no longer reverses.',
    notes: 'The pre-TIPS study is the earlier reading. The stent lowers the resistance to portal flow, more blood flows through the portal vein, and its velocity '
      + 'rises. Flow remains hepatopetal (toward the liver) and continues into the stent. '
      + '¶ The strip under the trace is the right hepatic vein. The stent delivers portal blood into it, and this steady flow flattens the triphasic pattern to '
      + 'biphasic or monophasic.',
  },
  left: {
    title: 'Left portal vein flow after TIPS',
    line: 'With a patent TIPS the intrahepatic branches drain toward the stent, so the [left portal vein](lpv) is hepatofugal. In this patient only the right portal '
      + 'segment before the stent is hepatopetal.',
    notes: 'The stent is the outflow from the liver with the lowest resistance. Hepatic arterial blood that has entered the sinusoids can leave through the portal '
      + 'branches, and it makes up much of the blood in the left portal vein. This blood flows back to the bifurcation and into the stent. Before TIPS this branch '
      + 'was hepatopetal. Without a TIPS, hepatofugal flow is a sign of advanced disease, but with a patent TIPS it is a normal finding in this vein. '
      + '¶ The hepatofugal segment, drawn in orange, is short because the stent starts close to the bifurcation. Beyond the stent the right portal branches drain '
      + 'back toward it, hepatofugal like the left. Source: Lechowicz 2015, Polish Ultrasound Society standards.',
  },
  tube: {
    title: 'Pressure drop across the stent',
    line: 'In this patient {tipsFlow} crosses the device with {tipsDp} across it. This pressure drop is not the PSG.',
    notes: 'Blood loses pressure as it flows through the stent. Part of the pressure is lost to friction along the stent and the tract. Part is lost locally, where the '
      + 'blood enters and leaves the stent and where it jets through a narrowing. A smaller lumen increases the friction strongly. The flow that results also '
      + 'depends on the local losses and on the response of the circulation. '
      + '¶ The PSG is the portal vein pressure minus the IVC pressure, and the drop across the device is the pressure difference between its two ends. The two '
      + 'differ by the pressure that is lost outside the stent. The heart, the hepatic vein and the IVC respond to the stent, so none of these pressures is fixed. '
      + '¶ The figure shows the stent to scale in centimeters, with the narrowest lumen in millimeters and the peak velocity at each of the three Doppler points. '
      + 'The figure shows the parts of the pressure drop, with the part that is lost outside the stent beside the PSG. The values describe one illustrative patient '
      + 'and are not measurements.',
  },
  waist: {
    title: 'Length of a narrowed segment',
    line: 'The stent here is 10 mm in diameter. Its waist is 6 mm in diameter and 1 cm long, with abrupt ends.',
    notes: 'A short narrowed segment of a stent is called a waist. Each stent compared here is 8 cm long and narrowed in the middle. Its minimum diameter sets the '
      + 'velocity of the jet, and its length adds friction. Pressure is also lost where the stent narrows and widens. An abrupt step loses more pressure at the '
      + 'step, and a taper loses less there but adds friction along its cones. The total loss therefore depends on the whole geometry.',
  },
  'waist-2': {
    title: 'Flow through a short waist',
    line: 'A short waist is a focal restriction. In this patient {tipsFlow} crosses the device with {tipsDp} across it.',
    notes: 'The flow through the stent also depends on the rest of the portal circulation. When the resistance of the stent increases, the portal pressure rises and '
      + 'drives the blood through it with more force. The flow in the patient therefore falls by less than it would in the tube alone. '
      + '¶ The coefficients behind this result are provisional, so the result illustrates a mechanism and does not predict the pressure in a patient. No clinical '
      + 'data give a pressure change for a given length.',
  },
  narrow: {
    title: 'Stenosis at the hepatic vein end',
    line: 'At 6 months, {asc} of ascites has formed. The jet at the stenosis reads {tipsVel}, past the {190 cm/s} cut-off. The rest of the stent is '
      + '{fact:stent.lt-90-cms|pill}, and the PSG has risen to {ppg}.',
    notes: 'Stenosis usually develops at the hepatic vein end of the stent or in the hepatic vein beyond it. The cause is often intimal hyperplasia at the junction of '
      + 'the stent and the hepatic vein, or a stent that does not extend to the IVC. Within the stent, pseudointimal hyperplasia or a kink can narrow it. At the '
      + 'portal end the stent can be too short or angled against the vein wall. '
      + '¶ A stenosis raises the resistance of the whole stent, so less blood flows through it and the velocity falls along most of its length. At the stenosis the '
      + 'same flow passes through a smaller cross-section, and the velocity there is high. This is called the jet. It is the highest of the three velocities, with '
      + 'low velocity on either side, and it localizes the stenosis. All three points are sampled because a measurement away from the stenosis gives only the low '
      + 'velocity. '
      + '¶ The portal pressure rises again, and the indication for the TIPS recurs, which may be ascites or varices that can bleed. The stenosis drawn here is one '
      + 'short segment, about 1 cm long. In patients it can be longer or lie in the hepatic vein beyond the stent. Source: Gravel 2024.',
  },
  warn: {
    title: 'Hepatopetal left portal vein flow',
    line: 'Hepatopetal flow looks normal, but with a TIPS the [left portal vein](lpv) should flow toward the stent. In this branch, hepatopetal flow suggests '
      + 'stenosis.',
    notes: 'As the resistance of the stenosed stent rises, the blood in the intrahepatic branches flows into the sinusoids again. The sign is easily missed when the '
      + 'branch is viewed in isolation. Reversal of branch flow is a late and insensitive sign, so it is interpreted with the stent and portal vein velocities and '
      + 'the change from the baseline study. When the stenosis is relieved, the branch flows back toward the stent.',
  },
  backup: {
    title: 'Rebleeding after TIPS',
    line: 'Upstream of the stenosed stent, main portal vein velocity falls again, to {pvVel}. It was {pvVel@mpv} with the patent stent and {pvVel@before} before the '
      + 'TIPS. The varices refill.',
    notes: 'With the stent stenosed, portal flow is again directed through the liver and the collaterals. The gradient that drives blood into the collaterals has '
      + 'risen, and the pressure in the varices rises with it.',
  },
  fix: {
    title: 'Confirmation and treatment of the stenosis',
    line: 'Doppler raises the suspicion of stenosis. TIPS venography measures the gradient, and angioplasty or a new stent lowers the PSG. With the stenosis it is '
      + '{ppg}.',
    notes: 'At venography the gradient is measured across the stent. The stenosis is dilated with a balloon, or a new stent relines the old one, and the gradient is '
      + 'then measured again. Afterward the stent velocity returns toward baseline, and both portal branches flow toward the stent again.',
  },
  relation: {
    title: 'Degree of stenosis, PSG and portal vein velocity',
    line: 'In this patient, the PSG exceeds {fact:ppg.under-12-mmhg} at about 50% stenosis, and main portal vein velocity drops {fact:velocity.lt-30-cms|pill} at '
      + 'about 60%. At 65% stenosis the PSG is {ppg}.',
    notes: 'The resistance of the stent increases as its lumen narrows. A higher portal pressure is then needed to drive blood through it, and less portal blood flows. '
      + '¶ The figure follows one illustrative patient, and from each point to the next the stent is slightly narrower. The PSG line is the post-TIPS target, and '
      + 'the velocity cut-off is one of the Doppler signs of stenosis. The ring marks the 65% stenosis shown earlier. The velocities are mean velocities. Source: '
      + 'AASLD 2024; McNaughton and Abu-Yousef 2011.',
  },
  summary: {
    title: 'Summary of Doppler after TIPS',
    line: 'Three findings raise suspicion for stenosis. They are a stent velocity outside {fact:velocity.range-90-to-190-cms}, a main portal vein velocity '
      + '{fact:velocity.lt-30-cms}, and hepatopetal left portal vein flow. No one sign is reliable alone.',
    notes: 'Every TIPS Doppler is interpreted against the baseline study. In a patent stent the readings at all three points are normal, portal flow is faster than '
      + 'before the procedure, and the intrahepatic branches drain toward the stent. A change of {fact:velocity.gt-50-cms} in stent velocity also suggests stenosis. '
      + '¶ The {fact:velocity.range-90-to-190-cms} band is the conventional published criterion (McNaughton and Abu-Yousef, RadioGraphics 2011). It was set on bare '
      + 'stents and varies with the stent size. The band applies to one peak reading at one point, so the highest beat of a longer trace can pass its top. In the '
      + 'stenosed stent the velocity away from the jet is <90, and the jet itself is the reading at the stenosis. In the table, PV stands for the main portal vein. '
      + '¶ Doppler is a screening test for dysfunction and cannot exclude it. In a prospective study of 218 paired examinations in 87 patients, each Doppler sign '
      + 'had a sensitivity under 58% and a negative predictive value under 73% (Nicolas and colleagues, World J Hepatol 2017). Abnormal velocities on a covered '
      + 'stent\'s baseline study predicted later dysfunction poorly (Habibollahi and colleagues, Ultrasound Q 2020). Source: PMID 29026464; PMID 31136539.',
  },
};
