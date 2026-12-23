// Dual blood supply of the liver: the printed Lecture notes in the manner of a physiology textbook (Mohammad, 23 Dec 2026; docs/decisions.md). The slides keep the talk's own words.
import type { LearnerFields } from '../learner.ts';

export const TWO_INFLOWS: Readonly<Record<string, LearnerFields>> = {
  dual: {
    title: 'Portal and arterial shares of hepatic blood flow',
    line: 'About three quarters of hepatic blood flow arrives by the [portal vein](pv), {pvFlow} here, and a quarter by the [hepatic artery](ha).',
    notes: 'Portal blood has already passed through the intestinal and splenic capillary beds. It is therefore partly deoxygenated, but it is rich in absorbed '
      + 'nutrients and gut hormones. Arterial blood is fully saturated, so although the artery carries only a quarter of the flow, each vessel supplies about half '
      + 'of hepatic oxygen delivery. '
      + '¶ On Doppler, the hepatic artery has a low-resistance waveform, in which blood continues to flow throughout diastole. The resistive index, RI = (peak '
      + 'systolic − end-diastolic velocity) / peak systolic, measures that low resistance. The usual hepatic artery value is 0.55 to 0.80.',
  },
  meet: {
    title: 'Mixing of portal and arterial blood in the sinusoids',
    line: 'A portal venule and a hepatic arteriole drain into the same sinusoids, and both enter in zone 1.',
    notes: 'The portal tract contains a portal venule, a hepatic arteriole and a bile ductule. Arteriolar blood enters the sinusoids near the tract and mixes with the '
      + 'portal blood, which is only slightly less saturated. '
      + '¶ Part of the arterial blood first supplies the peribiliary capillary plexus, a network of small vessels around the bile ducts. The bile ducts have no '
      + 'portal supply, so they depend on the artery alone. Source: Jiang 2016.',
  },
  clot: {
    title: 'The hepatic arterial buffer response in acute portal vein thrombosis',
    line: 'When the portal vein is occluded, hepatic [artery](ha) flow about doubles and collaterals carry a little portal blood, so liver blood flow falls only to '
      + '{liver} of normal. The dilated artery offers less resistance, so its resistive index falls below the usual 0.55 to 0.80.',
    notes: 'When portal flow falls, the hepatic artery dilates and the sinusoids receive more arterial, better oxygenated blood. This is called the hepatic arterial '
      + 'buffer response. Adenosine is released at a constant rate around the hepatic arterioles, and the portal flow normally washes it out. When portal flow '
      + 'falls, adenosine accumulates and dilates the arterioles. '
      + '¶ The buffer compensates for part of the lost flow, although it does not replace all of it. In this patient the saturation of the blood entering the '
      + 'sinusoids rises from about 88% to 95%, because most of it is now arterial. '
      + '¶ On Doppler the diastolic flow rises as the arterioles dilate. The end-diastolic velocity comes closer to the peak systolic velocity, and the resistive '
      + 'index falls. Source: Eipel 2010.',
  },
  'path-pvtgrid': {
    title: 'Anticoagulation for portal vein thrombosis without cirrhosis',
    line: 'The arterial buffer maintains hepatic perfusion but does not treat the thrombus.',
    notes: 'The arterial flow that the buffer adds enters the liver downstream of the occluded portal vein. The vein remains occluded, and the pressure upstream '
      + 'of the thrombus remains high. For portal vein thrombosis (PVT) without cirrhosis, Baveno VIII recommends therapeutic anticoagulation, started early and '
      + 'given for {fact:anticoagulation.atleast-6-months}. Source: Baveno VIII 9.5, 9.6, 9.8, 9.10 (Fig. 5), 9.10a, 9.10b, 9.10c.',
  },
  'path-pvtgrid-2': {
    title: 'Long-term anticoagulation for a permanent risk factor',
    line: 'This patient’s myeloproliferative neoplasm is a permanent major risk factor, so he takes a therapeutic dose long term.',
    notes: 'Whether anticoagulation continues after this time depends on the risk factors. A reversible factor counts if it provoked the thrombosis in the last 3 '
      + 'months. A permanent factor is either major or not major, and the guideline gives myeloproliferative neoplasm and thrombophilia as examples of major ones. '
      + 'This patient has no reversible factor and his neoplasm persists, so he is in the group for whom long-term treatment at a therapeutic dose is recommended '
      + '(strong). '
      + '¶ Without a permanent major factor, long-term lower-dose DOACs can be considered (weak). Stopping can be considered after a reversible factor resolves, '
      + 'when there is no permanent one (weak). Source: Baveno VIII 9.5, 9.6, 9.8, 9.10 (Fig. 5), 9.10a, 9.10b, 9.10c.',
  },
  switch: {
    title: 'Liver blood flow without the buffer response',
    line: 'Hepatic arterial flow adjusts to portal flow, and portal flow does not adjust to arterial flow. With the buffer response, liver blood flow is {liver} of '
      + 'normal.',
    notes: 'The liver does not regulate the portal flow. This flow is set by the splanchnic (mesenteric and splenic) arterioles, which lie upstream of the portal vein. '
      + 'The hepatic arterioles lie within the liver, and they can respond to the change in portal flow. '
      + '¶ If the buffer response were absent, the hepatic artery could not dilate as portal flow falls. Its inflow to the sinusoids would not rise to replace the '
      + 'lost portal flow, and the liver blood flow would fall much further.',
  },
  artery: {
    title: 'Hepatic artery thrombosis after liver transplant',
    line: 'With [hepatic artery](ha) thrombosis, portal flow barely changes. Liver blood flow falls to {liver} of normal, and the bile ducts lose their only blood '
      + 'supply.',
    notes: 'The portal flow does not increase to compensate for the loss of arterial flow. It is preserved, and this can give false reassurance when the artery '
      + 'is occluded. The hepatocytes may survive on portal blood, but often do not. ¶ In a liver graft the bile ducts depend on the hepatic artery alone, so '
      + 'they become ischemic first. Bile leaks, strictures and abscesses follow. Early thrombosis often needs revascularization or retransplantation. ¶ Doppler '
      + 'shows no arterial signal, so the resistive index cannot be read. In a graft that still has arterial flow, either of two findings is a reason to evaluate '
      + 'the artery. One is a high index early after transplant. The other is a low index (under 0.5) with a slow systolic upstroke (tardus parvus).',
  },
  cirr: {
    title: 'The hepatic artery in cirrhosis',
    line: 'Portosystemic collaterals divert {shunt} of the blood from the liver. The hepatic [artery](ha) dilates and supplies a larger share, but liver blood flow is '
      + 'only {liver} of normal.',
    notes: 'As cirrhosis advances, the resistance of the liver increases and more of the portal blood flows through the collaterals. Less of it reaches the '
      + 'sinusoids, and the buffer response dilates the hepatic artery. The diverted fraction and the arterial share therefore both grow, and the artery’s peak '
      + 'systolic velocity rises. ¶ The blood in the collaterals reaches the systemic circulation without passing through the liver. First-pass hepatic clearance '
      + 'of gut-derived toxins and drugs falls. The fall in total liver blood flow adds to the loss of hepatic function. ¶ The resistive index is read together '
      + 'with the velocity. In cirrhosis the index is often high, above the usual range of 0.55 to 0.80, but studies disagree on whether it follows the severity '
      + 'of the disease.',
  },
  tips: {
    title: 'Hepatic blood flow after a TIPS',
    line: 'After TIPS, intrahepatic portal flow turns hepatofugal, toward the stent, and the hepatic [artery](ha) dilates. Liver blood flow holds at {liver} of '
      + 'normal, most of it now arterial.',
    notes: 'The stent has a lower resistance than the cirrhotic sinusoids, so the portal blood flows through it to the hepatic vein. The sinusoids lose portal '
      + 'perfusion, the buffer responds, and the hepatic artery velocity rises. '
      + '¶ In a patient with little hepatic reserve, the loss of portal perfusion can lead to liver failure. A rising bilirubin and hepatic encephalopathy are the '
      + 'warning signs. This risk is why TIPS is avoided in very advanced liver failure.',
  },
  relation: {
    title: 'Liver blood flow as a thrombus fills the portal vein',
    line: 'With the portal vein occluded, the buffer maintains {liver} of normal liver blood flow. Without it, liver blood flow would fall below half of normal.',
    notes: 'Each point in the figure is a calculated normal liver with a thrombus that fills more of the portal vein lumen. The points illustrate the physiology '
      + 'and are not patient measurements. Both lines barely change until the thrombus fills about half of the lumen, and then both fall. The line with the '
      + 'buffer falls less. ¶ The lines end at the values of the patient with acute portal vein thrombosis described above, whose collaterals carry a little '
      + 'portal blood. Without the buffer, a fully closed vein would leave this patient 45% of normal liver flow. The flow would fall by 55 points, compared with '
      + '17 points when the buffer responds, which is about three times as much. A healthy liver with the vein closed would keep 76% with the buffer and 40% '
      + 'without it. ¶ These percentages are illustrative, because the buffer in the figure is stronger than the buffer measured in the laboratory. Over a wide '
      + 'range of flows, the artery made up 44 ± 4% of a change in portal flow (Lautt and colleagues, Gastroenterology 1990). If the artery made up 44% of a loss '
      + 'of three quarters of the flow, about 58% of normal would remain. ¶ Hepatic artery flow and velocity rise when portal flow falls (Iranpour 2016). Because '
      + 'of the buffer, acute portal vein thrombosis rarely causes hepatic infarction. Hepatic artery thrombosis causes more injury, because the portal flow does '
      + 'not compensate for it. None of the current guidelines gives these numbers. Source: Baveno VIII, AASLD 2024, EASL 2025.',
  },
  summary: {
    title: 'Summary: the hepatic artery and the portal vein',
    line: 'The [artery](ha) buffers a fall in portal flow, and less so in cirrhosis. The portal flow does not rise in the same way when the arterial flow falls.',
    notes: 'Portal flow falls with portal vein thrombosis, with portosystemic collaterals and after TIPS. Each time the arterial compensation is partial, and the '
      + 'larger it is, the higher the artery’s Doppler velocity. When hepatic arterial flow fails, the bile ducts are injured first.',
  },
};
