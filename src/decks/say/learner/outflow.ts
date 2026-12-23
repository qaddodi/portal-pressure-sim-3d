// Congestion: SOS, the heart and the IVC: the printed Lecture notes in the manner of a physiology textbook (Mohammad, 23 Dec 2026; docs/decisions.md). The slides keep the talk's own words.
import type { LearnerFields } from '../learner.ts';

export const OUTFLOW: Readonly<Record<string, LearnerFields>> = {
  normal: {
    title: 'Normal hepatic vein flow and the right atrium',
    line: 'Antegrade flow toward the heart forms two waves in each cardiac cycle (S and D). Atrial contraction briefly reverses it (a), with a small v wave between S '
      + 'and D.',
    notes: 'The hepatic veins drain into the right atrium through a short segment of IVC, and blood flows into the atrium whenever the pressure in the veins is higher '
      + 'than the atrial pressure. The Doppler waveform of the hepatic veins therefore reflects the right atrial pressure through the cardiac cycle. Flow away from '
      + 'the transducer, toward the heart, is displayed below the baseline. '
      + '¶ In ventricular systole the atrium relaxes and the tricuspid annulus descends. The atrial pressure falls, and blood flows forward (the S wave). The atrium '
      + 'then fills against a closed tricuspid valve, its pressure rises, and the flow slows, so the v wave moves toward the baseline. When the tricuspid valve '
      + 'opens, the atrium empties into the ventricle and blood flows forward again (the D wave). Atrial contraction then raises the atrial pressure above the '
      + 'pressure in the veins, and the a wave lies above the baseline. The pattern is called triphasic. Source: Shah 2026.',
  },
  tr: {
    title: 'Tricuspid regurgitation and the S wave',
    line: 'Severe tricuspid regurgitation drives systolic flow back into the hepatic veins. The pressure in the [right atrium](ra) is {ra}, and the venous system is '
      + 'congested back to the splanchnic bed.',
    notes: 'In tricuspid regurgitation the right ventricle ejects into both the right atrium and the pulmonary artery. The atrial pressure then rises during systole, '
      + 'when it normally falls, and less blood enters the atrium from the hepatic veins. The S wave diminishes, and with severe regurgitation it reverses. The '
      + 'liver is then pulsatile on palpation, as in this patient. '
      + '¶ An elevated right atrial pressure without regurgitation makes the waveform more pulsatile, with a tall a wave. A flat (monophasic) waveform points to a '
      + 'hepatic cause and away from a cardiac one. Source: Shah 2026; Beaini 2026.',
  },
  pulse: {
    title: 'Right atrial pressure and portal flow',
    line: 'With normal sinusoids, the right atrial pressure is transmitted back to the portal vein. Pulsatile portal flow usually points to a cardiac cause and away '
      + 'from the liver.',
    notes: 'Normal portal flow is continuous, with mild respiratory variation, because the sinusoids dampen the pressure waves that come from the heart. When the '
      + 'atrial pressure is high the damping is incomplete, and the portal waveform pulses with each cardiac cycle and may briefly reverse. '
      + '¶ In cirrhosis the noncompliant sinusoids dampen the pulsations. The pulsatility index falls as the heart failure is treated. Source: Shah 2026.',
  },
  constrict: {
    title: 'Constrictive pericarditis',
    line: 'Diastolic filling is restricted, and the [right atrial pressure](ra) rises to {ra}. Ascites often precedes peripheral edema.',
    notes: 'Constrictive pericarditis is a rare cause of hepatic congestion with a normal-sized heart. It follows tuberculosis, cardiac surgery, radiation therapy or '
      + 'viral pericarditis. The stiff pericardium prevents the right ventricle from expanding in diastole. The pressure in the ventricle therefore rises rapidly as '
      + 'it fills, and the pressure in the right atrium and the hepatic veins rises with it. '
      + '¶ In inspiration the venous return to the right side of the heart increases, but the right ventricle cannot expand to receive it, and the JVP rises. This '
      + 'is the Kussmaul sign, and there may be a pericardial knock. In expiration the left ventricle fills more, the interventricular septum moves toward the right '
      + 'ventricle, and right-sided filling decreases. For this reason hepatic vein flow reversal on Doppler increases in expiration. '
      + '¶ The congestion also raises the liver stiffness, so constrictive pericarditis is often mistaken for cirrhosis. It is considered when the history points to '
      + 'it (radiation, cardiac surgery, tuberculosis) and when right heart failure with tricuspid regurgitation does not explain the findings. Echocardiography, CT '
      + 'or MRI of the pericardium, and right heart catheterization together establish the diagnosis, and pericardiectomy is the treatment. Source: Harmon and Oh '
      + '2026.',
  },
  web: {
    title: 'Membranous web in the IVC',
    line: 'A membranous web in the IVC above the hepatic veins adds outflow resistance. The IVC pressure below it is {ivc}, but the right atrial pressure is not '
      + 'raised ({ra}).',
    notes: 'Membranous obstruction of the IVC is a form of Budd–Chiari syndrome, common in South and East Asia and southern Africa. The web lies between the hepatic '
      + 'veins and the right atrium. The pressure is high in every vein below it, and the liver is congested as in heart failure. The veins of the upper body drain '
      + 'above the web and are not congested, so the JVP and the echocardiogram are normal. '
      + '¶ Blood from the lower body bypasses the web through collaterals to the azygos system, and this is why the patient has dilated veins over the back and '
      + 'flanks. Doppler shows high-velocity or turbulent flow at the web and slow or reversed flow below it. '
      + '¶ The PPG measured against the IVC below the web appears normal, because the portal vein and the IVC below the web are both congested. The portal pressure '
      + 'minus the right atrial pressure shows the full gradient. Angioplasty, with or without stenting, is the treatment. Source: Chaudhary 2023.',
  },
  relation: {
    title: 'Liver stiffness and the HVPG in congestion',
    line: 'In cirrhosis the HVPG rises with liver stiffness. Congestion raises stiffness without raising the HVPG, and with the IVC web the LSM is {lsm} and the HVPG '
      + '{hvpg}.',
    notes: 'Liver stiffness rises with fibrosis, and it also rises when the liver is distended with blood. In congestion the FHVP and WHVP rise together, which holds '
      + 'the HVPG {fact:hvpg.lt-2-mmhg} here. Congestion can take the LSM beyond 15 and even 25 kPa without fibrosis, so in a congested liver the LSM overestimates '
      + 'portal hypertension. The JVP and an echocardiogram are checked before cirrhosis is diagnosed. Baveno VIII gives no figure for how much congestion raises '
      + 'LSM. Congestive hepatopathy and Budd–Chiari syndrome are posthepatic causes of portal hypertension. '
      + '¶ The line in the figure follows one liver through degrees of cirrhosis from none to severe, each after a year at steady state, with the LSM on the x-axis '
      + 'and the HVPG on the y-axis. The CSPH point lies on the line, and the HVPG passes {fact:hvpg.below-10-mmhg} at about 20 kPa. An LSM {fact:lsm.rulein} rules '
      + 'in CSPH in viral or alcohol-related cACLD and in MASLD-related cACLD with {fact:lsm.rulein.bmi}, and other cases follow the stiffness pathway. '
      + '¶ Heart failure, the IVC web and, rarely, constrictive pericarditis lie far below the line. In the figure the LSM rises about 2 kPa for each mmHg of FHVP '
      + 'above about {fact:fhvp.above-6-mmhg}, whatever the cause. This slope is an estimate made for the figure and has not been published. Real patients vary far '
      + 'more than this single liver. Source: Baveno VIII 1.16; AASLD 2024 Table 1; Girerd 2025.',
  },
  sos: {
    title: 'Sinusoidal obstruction syndrome after conditioning chemotherapy',
    line: 'Sloughed endothelial cells and debris raise the resistance at the central veins, and hepatomegaly and ascites develop within weeks.',
    notes: 'Sinusoidal obstruction syndrome (SOS, also called veno-occlusive disease) begins with injury to the sinusoidal endothelium. The injury may come from '
      + 'conditioning with busulfan, cyclophosphamide or total body irradiation, from oxaliplatin, from thiopurines or from pyrrolizidine alkaloids in herbal teas. '
      + 'The injured endothelial cells become rounded, and gaps open between them. Fluid and blood cells pass through the gaps into the space of Disse, the '
      + 'sinusoids narrow, and the detached cells obstruct the flow of blood. '
      + '¶ Blood continues to enter the sinusoids but leaves them slowly. The sinusoidal pressure rises, the liver becomes congested and tender, and more fluid '
      + 'filters into the liver tissue and the peritoneal cavity. SOS usually presents {fact:interval.within-3-weeks} of HSCT, although late-onset forms occur. '
      + '¶ Painful hepatomegaly and ascites can also arise from other mechanisms. In a patient with severe tricuspid regurgitation, the elevated right atrial '
      + 'pressure is transmitted back to the hepatic veins. Source: Mavrikou 2023.',
  },
  soswedge: {
    title: 'Measurement of the HVPG in SOS',
    line: 'The hepatic veins are patent, so the catheter wedges and the HVPG is {hvpg}, above the {10 mmHg} cut-off. An elevated HVPG supports SOS but does not prove '
      + 'it alone.',
    notes: 'The HVPG is the wedged hepatic venous pressure (WHVP) minus the free hepatic venous pressure (FHVP). The WHVP reflects the pressure in the sinusoids, and '
      + 'the FHVP is measured in the open hepatic vein. In SOS the resistance lies between the two, so the WHVP rises, the FHVP does not, and the HVPG increases. '
      + '¶ The line in the figure is the CSPH cut-off, and neither Baveno VIII nor AASLD 2024 gives a separate cut-off for SOS. A transjugular liver biopsy can be '
      + 'obtained in the same procedure without puncturing the liver capsule, which matters because these patients have thrombocytopenia and ascites. Source: Baveno '
      + 'VIII 2.5, 7.16; Fortea 2020.',
  },
  recover: {
    title: 'Recovery and treatment of SOS',
    line: 'As the endothelium heals, the central veins clear. Over the following weeks the ascites shrinks to {asc} and the HVPG falls to {hvpg}.',
    notes: 'When the central veins clear, the resistance to outflow falls and the sinusoidal pressure falls with it. Less fluid filters into the liver tissue, and the '
      + 'ascites is gradually absorbed. The course shown is one recovery, and SOS does not always resolve without treatment. '
      + '¶ Mild SOS is managed with supportive care (fluid and sodium management, diuretics, analgesia) and close monitoring, because it can progress. Early '
      + 'treatment can be considered as it worsens. Defibrotide is the treatment for severe and very severe SOS, which carries high mortality with renal or '
      + 'respiratory failure. For prevention, reduced-intensity conditioning is used where possible, and many centers give ursodeoxycholic acid prophylaxis.',
  },
  summary: {
    title: 'Summary of posthepatic causes',
    line: 'SOS raises the HVPG. Heart failure and, rarely, constrictive pericarditis raise the WHVP and FHVP together, so the HVPG stays normal.',
    notes: 'The effect on the HVPG depends on the position of the resistance. In SOS the hepatic veins are patent and the resistance, at the central veins, lies '
      + 'between the WHVP and the FHVP. With thrombosed hepatic veins (Budd–Chiari syndrome) both pressures are measured upstream of the same resistance, so the '
      + 'HVPG is not valid, and the PPG and imaging make the diagnosis. Recanalizing one hepatic vein, or a shunt to the IVC, decompresses the liver. '
      + '¶ Each cardiac cause raises the pressure in the liver from downstream, so liver stiffness rises and the ascites has a high total protein. The right atrial '
      + 'pressure and the JVP distinguish a cardiac cause from resistance in the IVC or the hepatic veins. Doppler shows S-wave reversal in tricuspid regurgitation '
      + 'and pulsatile portal flow when the right atrial pressure is elevated.',
  },
};
