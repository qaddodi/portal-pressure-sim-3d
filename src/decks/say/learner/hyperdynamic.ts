// The circulation in cirrhosis: the printed Lecture notes in the manner of a physiology textbook (Mohammad, 23 Dec 2026; docs/decisions.md). The slides keep the talk's own words.
import type { LearnerFields } from '../learner.ts';

export const HYPERDYNAMIC: Readonly<Record<string, LearnerFields>> = {
  rest: {
    title: 'The normal circulation at rest',
    line: 'At rest the cardiac output is {co} at a heart rate of {hr}. The blood pressure is {map}, with the MAP in parentheses, and the blood volume is {bv}.',
    notes: 'The heart pumps blood through the resistance of the systemic vessels, and the pressure decreases along the way. The resistance of all these vessels '
      + 'together is the systemic vascular resistance (SVR). The cardiac output (CO) multiplied by the SVR is the pressure drop from the aorta to the right atrium. '
      + 'The arterial pressure therefore depends on both the output and the resistance. '
      + '¶ The figure shows each later state as a percentage of these healthy values, with the portal pressure and the splanchnic arterial inflow below. The SVR in '
      + 'the figure is estimated from the MAP and the cardiac output, and the right atrial pressure is omitted.',
  },
  dilate: {
    title: 'Arterial vasodilation in cirrhosis',
    line: 'Nitric oxide and other vasodilators dilate the arteries. A year later, the heart rate is {hr} and the cardiac output {co}, but the blood pressure has not '
      + 'risen: {map}.',
    notes: 'Both the splanchnic and the systemic arteries dilate, and they also respond less to vasoconstrictors. A small increase in the radius of these vessels '
      + 'reduces their resistance greatly. More blood flows through the dilated splanchnic arteries, and the resistance of the whole systemic circulation falls. '
      + '¶ When the resistance falls, the arterial pressure tends to fall with it. The baroreceptors in the carotid arteries and the aortic arch are then stretched '
      + 'less, and the baroreflex increases the heart rate and the cardiac output. A higher cardiac output, a faster heart rate and a lower systemic vascular '
      + 'resistance together are called the hyperdynamic circulation. It develops once portal hypertension is clinically significant. Source: AASLD 2024; Curcio '
      + '2020; Badura 2023; Mesineni 2025.',
  },
  resist: {
    title: 'Cardiac output and systemic vascular resistance',
    line: 'The cardiac output rises to {co}, but the blood pressure is {map}. A higher flow with no rise in pressure means that the systemic vascular resistance has '
      + 'fallen.',
    notes: 'The SVR is equal to the MAP minus the right atrial pressure, divided by the cardiac output. Without the right atrial pressure, the estimate at rest in '
      + 'health is {map:mean@rest} ÷ {co@rest}, and in this patient it is {map:mean} ÷ {co}. The resistance has fallen so much that even the higher output cannot '
      + 'raise the arterial pressure. A fall of this kind from the baseline fits systemic vasodilation. '
      + '¶ The heart is also affected in cirrhosis. Cirrhotic cardiomyopathy is a combination of reduced contractility, diastolic dysfunction and a prolonged QT '
      + 'interval. It is latent at rest, when the dilated arteries offer little resistance to the ejection of blood. It becomes apparent under strain, as at TIPS '
      + 'insertion or transplantation (Møller and Henriksen, J Hepatol 2010). This patient has no such dysfunction, and the high output comes from the vasodilation '
      + 'alone. Source: Møller and Henriksen, J Hepatol 2010; Kamińska 2026.',
  },
  volume: {
    title: 'Sodium retention and expansion of the blood volume',
    line: 'Dilated arteries are sensed as underfilled, so the kidneys retain sodium and water. The blood volume reaches {bv}, and ascites begins to accumulate.',
    notes: 'The effective arterial blood volume is the part of the arterial blood that perfuses the tissues. It falls when the splanchnic arteries dilate, because '
      + 'blood collects in the splanchnic circulation. The fall activates the renin–angiotensin–aldosterone system, the sympathetic nervous system and vasopressin, '
      + 'and the plasma volume expands. The arteries remain underfilled even so, because the added volume stays in the dilated splanchnic vessels and leaks into the '
      + 'peritoneal cavity. The stimulus to retain sodium therefore continues. '
      + '¶ In this patient the renal retention of sodium depends on the arterial pressure and on the sinusoidal pressure gradient. The urine sodium and the renin '
      + 'follow both, and the blood volume given above is the result. '
      + '¶ The same systems also constrict the renal vessels and reduce the renal blood flow. At the end stage this renal vasoconstriction contributes to '
      + 'hepatorenal syndrome-acute kidney injury (HRS-AKI). Source: AASLD 2024, Figure 2; Badura 2023; Trebicka and Garcia-Tsao 2025; Kamińska 2026.',
  },
  forward: {
    title: 'Splanchnic inflow and portal pressure',
    line: 'Dilated splanchnic arteries increase the inflow into the [portal vein](pv) and keep its pressure at {pv}. Splanchnic vasoconstriction lowers the pressure, '
      + 'as nonselective beta-blockers do.',
    notes: 'The portal pressure is equal to the portal inflow multiplied by the resistance that it meets. The intrahepatic resistance rises first, in the fibrotic '
      + 'liver. Once the gradient reaches about {fact:hvpg.below-10-mmhg}, collaterals form and the splanchnic arteries dilate, and the additional inflow raises the '
      + 'portal pressure further. In the figure, the lower panel shows the splanchnic arterial inflow and the portal pressure rising together from the healthy '
      + 'state. '
      + '¶ The splanchnic arterial inflow differs from the portal vein flow. In advanced cirrhosis much of the inflow bypasses the liver through collaterals, so the '
      + 'portal vein can carry less blood while the arterial inflow increases. '
      + '¶ Nonselective beta-blockers (NSBBs) reduce the portal inflow because they decrease the cardiac output and constrict the splanchnic arteries. They act on a '
      + 'circulation that is already vasodilated, and the arterial pressure can become too low. For this reason Baveno VIII advises reducing or stopping carvedilol '
      + 'and the other NSBBs when the systolic pressure stays {fact:carvedilol.hold.sbp} or the MAP {fact:carvedilol.hold.map}, or in HRS-AKI. They are restarted '
      + 'once the HRS-AKI has resolved or the pressure has recovered. Source: AASLD 2024, Figure 2; Baveno VIII 4.6, 4.7; Qaqish 2024.',
  },
  full: {
    title: 'Blood volume and portal pressure',
    line: 'The blood volume is {bv}, and the [portal vein](pv) pressure is {pv}. Volume that expands the circulation expands the portal system too.',
    notes: 'Her blood volume is larger than in health, because the kidneys have retained sodium and water to fill the dilated arteries. The added volume increases the '
      + 'portal inflow, and the higher inflow raises the portal pressure while the intrahepatic resistance is unchanged. A loss of blood has the opposite effect. '
      + 'The next two sections follow this patient through a hemorrhage and a transfusion.',
  },
  loss: {
    title: 'Hemorrhage of 1 L',
    line: 'A 1 L blood loss lowers the blood pressure to {map} and raises the heart rate to {hr}. The smaller blood volume reduces the portal inflow, and the portal '
      + 'pressure falls to {pv}.',
    notes: 'When blood is lost, the cardiac output falls, and the pressures fall along the whole portal system. The baroreceptors respond to the fall in arterial '
      + 'pressure within seconds, and the heart rate increases. The heart rate and the arterial pressure therefore show the loss first. The fall in hemoglobin lags '
      + 'for hours, until fluid shifts into the vessels. The “Resuscitating an acute variceal bleed” talk shows this course beat by beat, with the transfusion '
      + 'target of {fact:hb.transfuse.target}. '
      + '¶ In a healthy circulation the arteries can still constrict, and this limits the fall in arterial pressure. The same 1 L loss is therefore tolerated better '
      + 'in health than in cirrhosis. Source: Curcio 2020; Curcio 2021.',
  },
  over: {
    title: 'Transfusion in variceal hemorrhage',
    line: 'Eight units of red cells overshoot her starting volume and raise the portal pressure to {pv}, above the prebleed {pv@full}. The hemoglobin target is '
      + '{fact:hb.transfuse.target}.',
    notes: 'In cirrhosis the dilated splanchnic circulation takes up the extra volume, and the portal inflow increases. The rise of the portal pressure above its '
      + 'prebleed level comes from work in portal hypertensive animals (Kravetz). For this reason transfusion in variceal hemorrhage is restrictive and starts at a '
      + 'hemoglobin {fact:hemoglobin.lt-7-gdl}. '
      + '¶ A trial of 921 patients with severe upper gastrointestinal bleeding compared a restrictive with a liberal hemoglobin target. With the liberal target more '
      + 'patients had further bleeding (16% against 10%), and the 6-week survival was lower (91% against 95%). The portal pressure gradient rose over the first days '
      + 'only with the liberal strategy. In patients with cirrhosis the survival benefit was in Child–Pugh A and B and was not clear in Child–Pugh C (Villanueva, N '
      + 'Engl J Med 2013). '
      + '¶ Plasma given to correct coagulation tests adds volume of its own. Blood given beyond the loss leaves the blood volume above baseline and the heart rate '
      + 'below it, and this is a sign of volume overload. In patients the overshoot builds over hours. Patients with cardiovascular disease or ongoing massive '
      + 'hemorrhage may need more blood. Source: Villanueva, PMID 23281973; Baveno VIII 5.4.',
  },
  relation: {
    title: 'The systemic circulation as the HVPG rises',
    notes: 'Across the range of cirrhosis in the figure, the cardiac output roughly doubles and the heart rate increases. The MAP stays close to its starting value. It '
      + 'decreases in the middle of the range and then returns. '
      + '¶ Each point in the figure is a calculated degree of cirrhosis, from mild to severe, after a year at steady state, and the points are not a cohort of '
      + 'patients. The ring marks the decompensated patient, who is calculated separately, and for this reason it need not lie on the curve. Real patients vary far '
      + 'more. '
      + '¶ Once portal hypertension is clinically significant, the hyperdynamic state includes systemic vasodilation, a higher cardiac output, and sodium and water '
      + 'retention. Source: AASLD 2024 Fig. 2.',
  },
  summary: {
    title: 'Summary of the circulatory changes',
    notes: 'The hyperdynamic circulation increases with the portal pressure. Compensated cirrhosis shows little of it, and decompensated cirrhosis shows all of '
      + 'it. The blood pressure is lower in advanced cirrhosis because the systemic vascular resistance falls more than the cardiac output rises. The same '
      + 'circulatory state accompanies the sodium and water retention that leads to ascites. Beta-blockers and vasoconstrictors lower the portal pressure by '
      + 'acting on this circulation.',
  },
};
