// When the HVPG misleads: the printed Lecture notes in the manner of a physiology textbook (Mohammad, 23 Dec 2026; docs/decisions.md). The slides keep the talk's own words.
import type { LearnerFields } from '../learner.ts';

export const TWO_LESIONS: Readonly<Record<string, LearnerFields>> = {
  base: {
    title: 'HVPG and PPG in cirrhosis alone',
    notes: 'All the resistance in this patient is in the sinusoids. The wedged pressure therefore reflects the portal pressure, and the HVPG and the PPG change '
      + 'together. '
      + '¶ A lesion upstream of the sinusoids or downstream of the hepatic veins can separate the two gradients. In the sections that follow, a portal vein clot is '
      + 'added, then right heart failure with tricuspid regurgitation, and then each is removed. Every later reading is compared with the readings in this section.',
  },
  clot: {
    title: 'Portal vein thrombosis added to cirrhosis',
    line: 'The PPG rises sharply, then falls partway as collaterals open, ending at {ppg}, up from {ppg@base}. The HVPG falls to {hvpg}, because less portal blood '
      + 'reaches the sinusoids.',
    notes: 'The clot adds a second site of resistance before the liver, and the pressure rises in the veins upstream of it. The portal vein pressure equals the PPG '
      + 'plus the IVC pressure, so it rises with the PPG. Over the following weeks collaterals carry part of the blood around the liver, and splanchnic '
      + 'vasoconstriction reduces the inflow. Both effects lower the PPG partway. '
      + '¶ Beyond the clot the flow is reduced. The resistance of the sinusoids has not changed, and the pressure drop across them is the product of flow and '
      + 'resistance, so the WHVP and the HVPG decrease. A clot does not raise the HVPG, and the HVPG underestimates the portal pressure whenever one is present. '
      + 'Only a direct portal vein measurement shows the pressure upstream of the clot, and imaging shows the clot itself. '
      + '¶ Clinical data agree with this. Among 356 patients with cirrhosis and recent variceal bleeding, the HVPG was lower with advanced (occlusive) PVT than with '
      + 'mild or no PVT, while grade III varices were more common. In most patients with cirrhosis the thrombus is partial, and a partial clot leaves the HVPG '
      + 'nearly unchanged. It is often found on surveillance imaging, and Baveno VIII advises screening for it at the same visit as HCC surveillance. Source: Baveno '
      + 'VIII 9.16; Rao, J Dig Dis 2023; EASL 2025.',
  },
  varices: {
    title: 'Varices and platelet count after portal vein thrombosis',
    line: 'Upstream of the clot the portal pressure is {pv}. The HVPG has fallen from {hvpg@base} to {hvpg}, yet the varices reach {varix} and the platelets fall to '
      + '{plt}.',
    notes: 'The varices follow the pressure upstream of the clot, and they enlarge when the portal pressure rises. The splenic vein drains into the same segment, so '
      + 'the spleen enlarges and the platelet count falls. The wedged pressure is measured on the other side of the clot and does not reflect these changes. '
      + '¶ A lower HVPG after a clot is therefore not evidence of a lower risk. Baveno VIII asks for upper endoscopy (EGD) at the diagnosis of PVT in cirrhosis, and '
      + 'a low HVPG is no reason to skip it. Source: Baveno VIII 9.11.',
  },
  both: {
    title: 'Right heart failure added to portal vein thrombosis',
    line: 'Right heart failure raises the right atrial pressure to {ra}. The FHVP follows to {fhvp}, the WHVP to {whvp}, and the HVPG stays at {hvpg}.',
    notes: 'The patient now has right heart failure from severe tricuspid regurgitation. The kidneys retain sodium and water, and he takes diuretics. The high right '
      + 'atrial pressure is transmitted to the FHVP one for one, and the WHVP, which reflects the sinusoidal pressure, rises with it. The congestion therefore '
      + 'appears in the absolute pressures, and it does not appear in the HVPG. '
      + '¶ In this patient the cardiac output falls, and the portal inflow falls with it. This lowers the PPG, while the HVPG remains where it was. The ascites and '
      + 'the liver stiffness increase with the congestion. '
      + '¶ A raised jugular venous pressure and a mosaic pattern on imaging point to the heart, and an echocardiogram shows the right ventricle and the tricuspid '
      + 'valve. Constrictive pericarditis raises the venous pressures in the same way but is rare. When it is suspected, a hemodynamic study is advised. Source: '
      + 'EASL 2025.',
  },
  unclot: {
    title: 'Recanalization of the portal vein with persistent heart failure',
    notes: 'When the vein is open, the resistance upstream of the sinusoids is removed, and the PPG falls. The congestion is unchanged. The FHVP and the WHVP remain '
      + 'high, and the ascites persists. '
      + '¶ Baveno VIII keeps anticoagulation for {fact:interval.ge-6-months} and considers long-term use, whether or not the vein recanalizes. A patent vein on '
      + 'imaging is therefore not a reason to stop. A separate statement sets who is anticoagulated. Source: Baveno VIII 9.19, 9.20.',
  },
  unsqueeze: {
    title: 'HVPG after treatment of the heart failure',
    line: 'With the heart failure treated, the right atrial pressure is {ra} and the HVPG is {hvpg}, near the {hvpg@base} he started with. The cirrhosis was present '
      + 'throughout, and the two lesions masked it.',
    notes: 'The clot and the heart failure each lowered the HVPG in this patient, so for months it underestimated his portal hypertension. When both lesions are '
      + 'removed, the portal flow through the sinusoids is restored, and the HVPG returns to the value set by the resistance of the cirrhotic liver. A gradient that '
      + 'falls when a lesion is added gives little information about the underlying cirrhosis.',
  },
  together: {
    title: 'Portal vein thrombosis and right heart failure together',
    line: 'The clot raises the PPG and the congestion lowers it, so it is {ppg}, close to {ppg@base} before either lesion. The HVPG is {hvpg}, with a portal vein '
      + 'pressure of {pv}.',
    notes: 'With both lesions present, the portal vein pressure is the highest of the four states, and the ascites is the most severe. The two lesions act at opposite '
      + 'ends of the liver. Each adds to the portal vein pressure, but in the gradients their effects partly cancel. '
      + '¶ Neither gradient shows the problem. It is found in the absolute pressures of the portal vein, the free hepatic vein and the right atrium.',
  },
  measure: {
    title: 'Measurements when the gradients do not fit the clinical findings',
    line: 'The portal vein is imaged. The FHVP, the IVC pressure and the right atrial pressure are measured beside the gradients, and a high right atrial pressure '
      + 'calls for a search for its cause.',
    notes: 'The HVPG technique calls for the IVC pressure at the hepatic vein outlet and the right atrial pressure to be recorded with the FHVP and the WHVP. The FHVP '
      + 'is normally almost equal to the IVC pressure. When it is more than {fact:fhvp.morethan-2-mmhg} higher, venography is done to rule out obstruction between '
      + 'the two. '
      + '¶ When the right atrial pressure is high, right heart failure and tricuspid regurgitation are the more likely cardiac causes, and both show on an '
      + 'echocardiogram. The HVPG reflects neither of them, and it does not reflect constrictive pericarditis. Source: Baveno VIII 9.16; AASLD 2024; EASL 2025.',
  },
  summary: {
    title: 'Effects of the two lesions on the gradients',
    line: 'The clot raises the PPG and lowers the HVPG. In this patient, right heart failure lowers both a little, the HVPG to {hvpg@unclot} and the PPG to '
      + '{ppg@unclot}, because it raises the free hepatic and IVC pressures along with the wedged pressure.',
    notes: 'The table compares four states of the same patient with the first, cirrhosis alone. The clot is upstream of the liver and the congestion is downstream, and '
      + 'each of them increases the portal vein pressure and the ascites. A gradient measures the difference across the liver, and it does not show how high the '
      + 'pressures are throughout the circuit.',
  },
};
