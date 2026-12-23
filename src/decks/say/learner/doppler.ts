// Doppler of the portal system: the printed Lecture notes in the manner of a physiology textbook (Mohammad, 23 Dec 2026; docs/decisions.md). The slides keep the talk's own words.
import type { LearnerFields } from '../learner.ts';

export const DOPPLER: Readonly<Record<string, LearnerFields>> = {
  probe: {
    title: 'Measurement of portal vein velocity',
    line: 'The spectral display plots velocity over time. Portal flow runs toward the liver and, with the usual probe position, toward the transducer, so the waveform '
      + 'lies above the baseline, at {fact:velocity.ge-16-cms|pill}.',
    notes: 'The transducer sends an ultrasound beam through the vein and receives the echoes from the moving red cells. The frequency of these echoes differs from the '
      + 'transmitted frequency, and this difference is called the Doppler shift. The scanner calculates the velocity from the shift and from the angle between the '
      + 'beam and the vessel, which is the angle of insonation. When this angle is wide, a small error in the angle causes a large error in the velocity. For this '
      + 'reason the angle should be <60°, or the velocity is inaccurate. '
      + '¶ The display shows the direction of flow relative to the transducer. Flow toward the transducer is plotted above the baseline and is orange-red on the '
      + 'color map. The position of the probe relative to the vessel determines whether this flow is also toward the liver, so the velocity scale and the '
      + 'orientation of the tracing are checked before the direction is read. '
      + '¶ Normal portal flow is continuous (monophasic) with mild respiratory phasicity, usually at {fact:flow.range-20-to-40-cms}. It is continuous because the '
      + 'portal vein receives a steady inflow from the splanchnic capillaries. In health the portal flow is about {pvFlow}. Source: Oglat 2018; Kummari 2026.',
  },
  hepatic: {
    title: 'The hepatic vein waveform',
    line: 'Flow toward the heart lies below the baseline, with an S wave and a D wave in each cardiac cycle and a small v wave between them. Atrial contraction '
      + 'briefly reverses the flow (the a wave).',
    notes: 'The hepatic veins drain into the right atrium through a short segment of IVC, so their waveform reflects the right atrial pressure. On color Doppler, '
      + 'forward flow toward the heart is blue and the reversal is orange-red. The S wave comes in ventricular systole. The v wave turns toward the baseline as the '
      + 'atrium fills, and the D wave carries blood forward again in diastole. '
      + '¶ When the right atrial pressure rises, the pressure gradient that moves blood into the atrium during systole decreases, and the S wave becomes smaller. A '
      + 'tall a wave and S-wave reversal point to tricuspid regurgitation or an elevated right atrial pressure. Tricuspid regurgitation also enlarges the v wave. '
      + '¶ A noncompliant cirrhotic liver dampens the waveform to biphasic or monophasic. In 60 patients with cirrhosis the waveform was normal in half and '
      + 'flattened in the rest, more often with a worse Child–Pugh class (Bolondi and colleagues, Radiology 1991). Source: Shah 2026.',
  },
  meal: {
    title: 'Portal Doppler after a meal',
    line: 'After a meal, the splanchnic arterioles dilate and portal flow rises. Portal Doppler is done fasting because a rise in velocity can mask the slow flow of '
      + 'early cirrhosis.',
    notes: 'The rise in portal flow after a meal is called postprandial hyperemia. A normal liver accommodates the extra flow with little rise in pressure. In '
      + 'cirrhosis the intrahepatic resistance is high, and the HVPG rises after a meal. More blood may also flow through collaterals, so the rise in portal flow '
      + 'can be smaller (Iwao, PMID 8939220). '
      + '¶ Liver stiffness also rises after a meal, which is why VCTE (FibroScan) is also done fasting. Source: Berzigotti 2013.',
  },
  slow: {
    title: 'Portal vein velocity in cirrhosis',
    line: 'Sinusoidal resistance slows portal flow to {pvVel}. A main portal vein velocity {fact:velocity.lt-16-cms|pill}, with a widened vein and measured with the '
      + 'angle corrected, supports portal hypertension. It is read with the rest of the examination.',
    notes: 'As the intrahepatic resistance rises, the portal vein dilates and the blood in it flows more slowly. A main portal vein diameter >13 mm is a supportive but '
      + 'nonspecific sign. The congestion index combines the two changes. It is the cross-sectional area divided by the mean velocity, and it is about 0.07 cm × s '
      + 'in health. An index >0.1 suggests portal hypertension. '
      + '¶ These signs are specific but insensitive, and a normal Doppler does not exclude clinically significant portal hypertension. Splenomegaly, portosystemic '
      + 'collaterals and hepatofugal flow (away from the liver) in a recanalized paraumbilical vein support the diagnosis. In 181 patients with cirrhosis, 26% had a '
      + 'patent paraumbilical vein, and it went with a higher HVPG and a higher grade of esophageal varices (Kondo and colleagues, J Clin Gastroenterol 2014). '
      + '¶ The velocity given here is the mean (time-averaged) velocity at an insonation angle <60°. Published cut-offs are for the peak velocity, which runs above '
      + 'the mean, so a mean just under the cut-off can belong to a peak above it. At the scanner, the cut-off is read against the peak velocity. Source: Kummari '
      + '2026.',
  },
  normal: {
    title: 'Order of interpretation',
    line: 'The direction is read first, then the velocity, then the shape. Normally the portal vein is hepatopetal (toward the liver), above the baseline, at {pvVel}, '
      + 'and continuous with mild respiratory variation.',
    notes: 'The direction depends on the pressure gradient along the vein. The velocity depends on the flow and on the caliber of the vein. The shape reflects the '
      + 'pressure waves that reach the vein, chiefly from the right atrium. '
      + '¶ Flow above the baseline is toward the transducer, by convention, and the direction relative to the liver depends on the probe orientation and on whether '
      + 'the display is inverted. Normal portal vein velocity is {fact:velocity.ge-16-cms}, usually {fact:flow.range-20-to-40-cms}. Each case that follows is read '
      + 'in this order. Source: Shah 2026.',
  },
  a1: {
    title: 'Hepatofugal portal flow',
    line: 'The spectrum is below the baseline. Portal flow is hepatofugal and leaves through a splenorenal shunt. Reversal signals a large spontaneous shunt and a '
      + 'worse prognosis.',
    notes: 'Portal blood flows along the path of lower resistance. In advanced cirrhosis the intrahepatic resistance can exceed the resistance of the collaterals, and '
      + 'the blood then flows away from the liver. Bidirectional (to-and-fro) flow precedes full reversal. Once the portal flow has reversed, the liver depends on '
      + 'the hepatic artery. Hepatofugal flow is associated with a higher risk of portal vein thrombosis and of hepatic encephalopathy, and it is a caution before '
      + 'TIPS. '
      + '¶ On the color map the reversed portal and splenic veins are blue, the color of flow away from the transducer. The direction is read in the portal trunk '
      + 'and also in the splenic and superior mesenteric veins. '
      + '¶ In 222 patients with cirrhosis, 10.8% had bidirectional or reversed portal flow. These patients had lower albumin and worse Child–Pugh and MELD scores. '
      + 'They more often had a short gastric vein, splenorenal shunt or inferior mesenteric collateral, and their survival was lower in Child–Pugh B and C (Kondo '
      + 'and colleagues, World J Gastroenterol 2015). Source: Kummari 2026.',
  },
  a2: {
    title: 'Absent portal flow',
    line: 'An occlusive thrombus leaves no Doppler signal in the portal vein, and the HVPG stays {hvpg} because the resistance is prehepatic.',
    notes: 'Baveno VIII makes Doppler ultrasound the first-line test for portal vein thrombosis. The examination looks for solid material in the lumen, or for a '
      + 'network of porto-portal collaterals that suggests cavernous transformation. On color Doppler the thrombosed segment shows no color fill. An acute thrombus '
      + 'may be nearly anechoic, so absent flow matters more than the grayscale image. '
      + '¶ Absent flow counts only with correct technique. The angle is <60°, the gain and velocity scale are low enough for slow flow, and the sample volume lies '
      + 'within the lumen. Multiphase CT then defines the thrombus and shows its extension into the splenic and mesenteric veins. '
      + '¶ The thrombus lies upstream of the sinusoids, so the sinusoidal pressure and the HVPG remain normal. When portal flow falls, the hepatic artery dilates '
      + 'and its flow rises (the hepatic arterial buffer response). Source: Baveno VIII 9.2.',
  },
  a3: {
    title: 'Absent hepatic vein flow',
    line: 'The hepatic veins are thrombosed, so flow is absent or flat. Portal vein velocity falls to {pvVel}, from the healthy {pvVel@normal}, and ascites '
      + 'accumulates.',
    notes: 'A normal hepatic vein waveform is mostly below the baseline, with a brief reversal as the atrium contracts. The waveform depends on an open connection '
      + 'between the vein and the right atrium. When the hepatic veins are thrombosed, this connection is lost, and blood leaves the liver only slowly through small '
      + 'collaterals. The congested liver resists the inflow of portal blood, so the portal flow is slow and may even become hepatofugal. '
      + '¶ Doppler ultrasound is the usual first test for Budd–Chiari syndrome. The examination looks for absent, reversed or flat flow in the hepatic veins, '
      + 'comma-shaped intrahepatic collaterals (spider-web veins) and caudate lobe hypertrophy. Baveno VIII makes the diagnosis from obstruction of the venous '
      + 'lumen, or from hepatic vein collaterals with no patent hepatic veins. In portal vein thrombosis the findings are reversed, with no flow in the portal vein '
      + 'and normal hepatic veins. Source: Baveno VIII 8.25; Montes López 2025.',
  },
  a4: {
    title: 'Pulsatile portal flow',
    line: 'Portal vein flow is pulsatile, in phase with the hepatic vein. A pulsatility index, (Vmax − Vmin) / Vmax, of {>=0.30} is mildly abnormal. Many centers use '
      + '≥0.5, and Baveno VIII gives no cut-off. Right atrial pressure is {ra} and the HVPG stays {hvpg}.',
    notes: 'The hepatic sinusoids lie between the hepatic veins and the portal vein, and in health they dampen the pressure waves of the right atrium. When the right '
      + 'atrial pressure is elevated, more of each wave is transmitted through the sinusoids, and portal flow becomes pulsatile. The causes are right heart failure, '
      + 'tricuspid regurgitation and, rarely, constrictive pericarditis. With severe regurgitation the flow may reverse in systole. '
      + '¶ The stricter cut-off that many centers use, a pulsatility index ≥0.50, is the same quantity as the PI that Doppler calipers print. The HVPG is normal '
      + 'because the wedged and free hepatic venous pressures (WHVP, FHVP) rise together. A dilated IVC and hepatic veins point to a cardiac cause and away from a '
      + 'hepatic one. The narrow trace below the portal vein waveform is from the right hepatic vein. Source: Shah 2026.',
  },
  a5: {
    title: 'Hepatopetal left portal vein flow after TIPS',
    line: 'Left portal vein flow is hepatopetal again, because the stent no longer draws flow out of the branch. The TIPS has stenosed, and the portosystemic gradient '
      + '(PSG) has risen to {ppg}.',
    notes: 'A patent TIPS has a lower resistance than the sinusoids, so blood in the intrahepatic portal branches flows back toward the stent and is hepatofugal. When '
      + 'the stent narrows, its resistance rises. The portal pressure rises with it, blood in the branches flows into the sinusoids again, and the ascites returns. '
      + '¶ The other Doppler signs of stenosis are a stent velocity <90 or {fact:velocity.gt-190-cms} at the proximal, mid or distal stent, a change of '
      + '{fact:velocity.gt-50-cms} from the baseline study, and a main portal vein velocity {fact:velocity.lt-30-cms}. These are the conventional criteria. They '
      + 'were set on bare stents, and they vary with stent size. Stenoses form mostly at the hepatic vein end, where a jet exceeds {fact:velocity.exceed-190-cms} '
      + 'while the velocity in the rest of the stent is low. '
      + '¶ TIPS venography with a portosystemic gradient is the definitive test for stenosis, and angioplasty or a new stent treats it. The “Doppler ultrasound of '
      + 'TIPS” talk explains the examination of the stent.',
  },
  relation: {
    title: 'Portal vein velocity and the HVPG',
    line: 'CSPH is present at an HVPG of {hvpg}, but the main portal vein velocity is still {pvVel}. In the figure the velocity falls {fact:velocity.lt-16-cms|pill} '
      + 'only at an HVPG of about 19 mmHg.',
    notes: 'The portal pressure depends on both the resistance and the flow, so it can be high while the velocity is still normal. Each point in the figure is the same '
      + 'liver at a different degree of cirrhosis, from mild to severe, after a year at steady state. Its velocity and portal flow are plotted against the HVPG. The '
      + 'velocity stays near 26 cm/s up to an HVPG of 10 mmHg. The portal flow first rises with the hyperdynamic circulation, and it then falls as the collaterals '
      + 'carry more of the inflow. '
      + '¶ The velocity plotted is the mean along the vein. The published cut-offs use the peak velocity, {fact:velocity.lt-16-cms} together with a dilated vein '
      + '(Iranpour 2016; McNaughton and Abu-Yousef 2011), and the same line is drawn on the mean in the figure. The ring marks the patient with CSPH. Real patients '
      + 'vary far more than this single liver. Source: AASLD 2024 Fig. 2.',
  },
  summary: {
    title: 'Summary of the Doppler findings',
    line: 'Direction, velocity and shape localize the problem as prehepatic, intrahepatic, posthepatic, cardiac or in the stent, often before any pressure is '
      + 'measured.',
    notes: 'An absent portal signal indicates occlusive thrombosis. Portal flow below the baseline is hepatofugal, as in advanced cirrhosis. Absent or flat hepatic '
      + 'vein flow suggests Budd–Chiari syndrome. Pulsatile portal flow points to the heart. A hepatopetal intrahepatic portal branch after TIPS suggests TIPS '
      + 'stenosis.',
  },
};
