// The portal circulation: the printed Lecture notes in the manner of a physiology textbook (Mohammad, 23 Dec 2026; docs/decisions.md). The slides keep the talk's own words.
import type { LearnerFields } from '../learner.ts';

export const CIRCULATION: Readonly<Record<string, LearnerFields>> = {
  inflow: {
    title: 'Sources of portal blood',
    notes: 'About 1 to 1.2 L of blood flows through the portal vein each minute. This blood drains the gastrointestinal tract from the distal esophagus to the upper '
      + 'rectum, together with the spleen, pancreas and gallbladder. The inferior mesenteric vein most often joins the splenic vein. In the figure each vein keeps '
      + 'the color of its source, and the colors run side by side into the portal vein. '
      + '¶ Portal blood has already passed through the capillaries of these organs, so it contains less oxygen than arterial blood. It carries absorbed nutrients, '
      + 'toxins and bacterial products to the liver before they reach the rest of the body. The hepatic artery supplies the remaining hepatic blood flow, which is '
      + 'only about one quarter of the total, but it supplies about half of the oxygen. The two streams mix in the sinusoids. '
      + '¶ The liver cannot control the portal flow, because this flow is determined by the blood flow through the intestine and the spleen. It can change the '
      + 'arterial flow. When the portal flow decreases, adenosine accumulates around the hepatic arterioles and dilates them. When the portal flow increases, the '
      + 'adenosine is washed away and the arterioles constrict. This is the hepatic arterial buffer response. Source: Eipel 2010.',
  },
  series: {
    title: 'Two capillary beds in series',
    line: 'Portal blood passes through two capillary beds, the intestinal and splenic capillaries {#1} and the hepatic sinusoids {#2}. Because the beds lie in series, '
      + 'a resistance in the liver or beyond it raises the pressure in every vein upstream.',
    notes: 'In most organs blood passes through one capillary bed and then returns to the heart. Blood from the intestine and the spleen passes through a second bed, '
      + 'the hepatic sinusoids, before it returns. A set of veins that runs between two capillary beds in this way is called a portal system. '
      + '¶ Because the two beds lie in series, all the blood that enters the portal vein must find its way through the liver or around it. If the resistance of the '
      + 'liver increases, the pressure upstream of the liver must rise to maintain the same flow. The veins upstream of the liver are the portal vein, the splenic '
      + 'vein and the mesenteric veins, and the pressure rises in each of them.',
  },
  ladder: {
    title: 'Normal pressures from the portal vein to the right atrium',
    notes: 'Blood flows from the portal vein to the right atrium because the pressure decreases along the path. In a healthy person this decrease is small. The portal '
      + 'pressure gradient (PPG), which is the whole pressure drop from the portal vein to the IVC, is {fact:ppg.le-5-mmhg}. '
      + '¶ The hepatic venous pressure gradient (HVPG) is the pressure drop across the sinusoids, and it is normally {fact:hvpg.range-1-to-5-mmhg}. It is measured '
      + 'with a balloon catheter in a hepatic vein. When the balloon occludes the vein, the blood behind it stops flowing, and the pressure in this static column of '
      + 'blood becomes equal to the pressure in the sinusoids. This is the wedged pressure. The “Measuring HVPG and PPG” talk explains the measurement. '
      + '¶ The figure shows the pressure from the splanchnic veins through the three intrahepatic stations and the hepatic vein to the right atrium. The dashed line '
      + 'is the healthy reference in every figure of this kind.',
  },
  lobule: {
    title: 'Flow of blood through the hepatic lobule',
    notes: 'The classic lobule is a hexagon with a portal tract at each corner and a central vein in the middle. Each portal tract holds a portal venule, a hepatic '
      + 'arteriole and a bile ductule, with lymphatics, in connective tissue. Blood from the venule and the arteriole enters the sinusoids, which run between plates '
      + 'of hepatocytes one cell thick, and flows toward the central vein (terminal hepatic venule). Bile flows in the opposite direction, toward the ductule. '
      + '¶ The hepatocytes remove oxygen from the blood as it flows along the sinusoid. The hepatocytes near the portal tract (zone 1 of the acinus) therefore '
      + 'receive the most oxygen, and those around the central vein (zone 3) receive the least. For this reason zone 3 is injured first by congestion and '
      + 'hypoperfusion. '
      + '¶ The central veins join to form sublobular veins and then the right, middle and left hepatic veins, which open into the IVC just below the right atrium. '
      + 'The caudate lobe drains directly into the IVC through its own small veins, and this is why it hypertrophies in Budd–Chiari syndrome. '
      + '¶ The resistance can increase at different points along this path. In schistosomiasis and porto-sinusoidal vascular disorder it increases in the portal '
      + 'venules, upstream of the sinusoids, and these diseases are called presinusoidal. When the right atrial pressure is high, the pressure is transmitted back '
      + 'through the hepatic veins into the sinusoids. Source: Geavlete 2026.',
  },
  wall: {
    title: 'Permeability of the sinusoidal wall',
    line: 'The sinusoidal wall has fenestrae about 100 nm wide and no basement membrane, so protein passes into the space of Disse. The oncotic gradient hardly '
      + 'opposes filtration, and lymph formation increases with the sinusoidal pressure.',
    notes: 'The wall of the sinusoid is a single layer of endothelial cells with openings called fenestrae, and it has no basement membrane. The fenestrae range from '
      + '50 to 300 nm across, and 100 nm is a round figure within that range. Plasma, albumin and other proteins pass through them into the space of Disse and reach '
      + 'the hepatocytes. '
      + '¶ In most other capillaries the plasma proteins remain in the blood, and their colloid osmotic pressure opposes the filtration of fluid. In the sinusoids '
      + 'the protein concentration is almost the same on both sides of the wall, so this opposing force is very small. Filtration therefore depends almost entirely '
      + 'on the hydrostatic pressure in the sinusoids. When the sinusoidal pressure increases, more fluid filters into the space of Disse. '
      + '¶ The fluid leaves the liver as lymph, which is almost as rich in protein as plasma. The liver produces an estimated 25 to 50% of the lymph that flows '
      + 'through the thoracic duct. In portal hypertension, most ascites begins as fluid filtered across this wall. '
      + '¶ The stellate cells lie in the space of Disse and store vitamin A. In cirrhosis they produce collagen, and the sinusoidal wall loses its fenestrae. This '
      + 'change is called capillarization. Less protein then crosses the wall, so cirrhotic ascites is protein-poor. The “Ascites: why it forms and how it is '
      + 'treated” talk returns to it. Source: Szafranska and colleagues, Front Physiol 2021; Ohtani and Ohtani, Anat Rec 2008; Levitt and Levitt 2012.',
  },
  define: {
    title: 'Definition of portal hypertension',
    line: 'In this patient with compensated cirrhosis, the HVPG is {hvpg}. An HVPG >5 to {fact:gradient.lt-10-mmhg} is subclinical. Varices and ascites can develop '
      + 'from 10 mmHg, and the risk rises with the gradient.',
    notes: 'Portal hypertension is a portal pressure gradient {fact:gradient.gt-5-mmhg}. In cirrhosis the gradient is measured as the HVPG. An HVPG {fact:csph.hvpg} is '
      + 'called clinically significant portal hypertension (CSPH), because the patient can decompensate once it is reached. From about 12 mmHg the risk of variceal '
      + 'bleeding rises. '
      + '¶ The HVPG is the pressure drop across the sinusoids. In cirrhosis the largest pressure drop is at this point, so the HVPG rises with the portal pressure. '
      + 'In portal vein thrombosis the resistance is prehepatic, and in schistosomiasis and porto-sinusoidal vascular disorder it is presinusoidal. In both cases '
      + 'the resistance lies upstream of the sinusoids, and the pressure in the sinusoids, which the wedged pressure reflects, can remain normal. The HVPG can '
      + 'therefore be normal while the portal pressure is high, and it defines portal hypertension only where the resistance is sinusoidal.',
  },
  'path-ladder': {
    title: 'Stages of compensated cirrhosis',
    notes: 'Cirrhosis is called compensated until the patient has a first decompensating event. Ascites counts only when it is clinically evident. '
      + '¶ Compensated cirrhosis is divided into a stage without CSPH and a stage with CSPH, because these events can develop once the HVPG reaches 10 mmHg. This '
      + 'patient has never bled or had ascites, so he is in the second stage. '
      + '¶ When the HVPG has not been measured, CSPH can be diagnosed from varices, from collaterals or from a liver stiffness {fact:lsm.rulein}. The stiffness '
      + 'cut-off applies only in viral or alcohol-related cACLD and in MASLD-related cACLD with {fact:lsm.rulein.bmi}, and the stiffness pathway covers other cases. '
      + '¶ Any event after the first decompensation is called further decompensation, and it carries a higher mortality. The “Decompensation and recompensation” '
      + 'talk follows the stages in order. Source: Baveno VIII Fig. 2, 3.1 to 3.3.',
  },
  flowres: {
    title: 'Flow, resistance and portal pressure',
    line: 'Each line from the origin is one resistance. Fibrosis moves the patient to a steeper line, so the same portal flow produces a much higher gradient.',
    notes: 'The flow of blood through a vessel depends on the pressure gradient and the resistance. The gradient is equal to the flow multiplied by the resistance. The '
      + 'portal pressure gradient therefore increases when the splanchnic inflow increases, when the resistance to it increases, or when both increase. '
      + '¶ The healthy liver carries about {pvFlow@inflow} at a PPG near {ppg@inflow}. The patient with CSPH carries about the same flow at a PPG of {ppg}, so his '
      + 'resistance is about three times higher. The resistance here applies to the whole portal circuit, and it is calculated by dividing the PPG by the flow, in '
      + 'mmHg per L/min. In the figure the portal flow is on the x-axis and the PPG is on the y-axis, and the slope of each line is the resistance. Source: AASLD '
      + '2024 p. 1181; Møller 2025.',
  },
  relation: {
    title: 'The HVPG as fibrosis progresses',
    notes: 'In health the gradient is {fact:hvpg.range-1-to-5-mmhg}. As fibrosis progresses, the resistance of the sinusoids increases and the gradient rises with it. '
      + 'The rise is slow at first and faster once the fibrosis is advanced. '
      + '¶ Each point in the figure is a calculated liver at one degree of fibrosis, after a year at steady state, and the points are not measurements from '
      + 'patients. Real patients vary far more. The HVPG and the PPG are on one scale, and the fibrosis axis runs from none to severe. The ring is the patient with '
      + 'CSPH from the previous section. Source: AASLD 2024 p. 1181 and statement 4.',
  },
};
