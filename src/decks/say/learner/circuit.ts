// Portal pressure as a circuit: the printed Lecture notes in the manner of a physiology textbook (Mohammad, 23 Dec 2026; docs/decisions.md). The slides keep the talk's own words.
import type { LearnerFields } from '../learner.ts';

export const CIRCUIT: Readonly<Record<string, LearnerFields>> = {
  ohm: {
    title: 'Pressure, flow and resistance',
    line: 'The pressure drop across a segment equals its flow times its resistance (ΔP = Q × R). Across the liver it rises when the flow or the resistance rises, and '
      + 'usually both rise.',
    notes: 'Blood flows through a vessel because the pressure at its entrance is higher than the pressure at its exit. The difference between them is the pressure '
      + 'drop. Across the liver it is the portal vein pressure minus the IVC pressure, and this is called the portal pressure gradient (PPG). '
      + '¶ The equation is the analog of Ohm’s law. When the resistance is constant and the flow doubles, the gradient doubles. The arterioles, capillaries, '
      + 'sinusoids and veins act as resistors in series, because the same blood passes through each of them in turn, and the pressure decreases across each one. '
      + '¶ Portal hypertension is an increase in the pressure drop across the liver. The portal vein pressure itself also depends on the pressure downstream of the '
      + 'liver, and to calculate it the downstream pressure must be known.',
  },
  where: {
    title: 'Decrease in pressure from the arteries to the hepatic veins',
    line: 'Most of the arterial pressure is dissipated across the splanchnic arterioles. A healthy liver adds a drop of only a few mmHg.',
    notes: 'The mean arterial pressure (MAP) is about 90 mmHg, and the portal vein pressure is {fact:gradient.lt-10-mmhg}. The splanchnic arterioles are the largest '
      + 'resistance between these two points, so they also regulate the portal inflow. When they dilate, more blood enters the portal vein. '
      + '¶ The normal sinusoids are wide and numerous, and their resistance is low. For this reason the HVPG is only {fact:hvpg.range-1-to-5-mmhg}.',
  },
  meal: {
    title: 'Effect of a meal in a healthy liver',
    line: 'A healthy liver offers very little resistance, so even a large rise in flow adds little pressure.',
    notes: 'After a meal the splanchnic arterioles dilate, and the flow in the portal vein increases. Fisher and colleagues measured higher portal flow in healthy '
      + 'volunteers 30 minutes after a liquid meal (PMID 9609894). In the equation the additional flow is an increase in Q while R is unchanged. '
      + '¶ In cirrhosis the rise in flow can be smaller, because some of the blood flows through collaterals (Iwao, PMID 8939220). The same meal in cirrhosis is '
      + 'described below.',
  },
  resist: {
    title: 'Increased intrahepatic resistance in cirrhosis',
    line: 'Fibrosis raises the intrahepatic resistance several-fold. Part of the rise is vascular tone, which drugs can reduce.',
    notes: 'About three quarters of the added resistance in cirrhosis is structural. Fibrosis, regenerative nodules and capillarized sinusoids narrow the path of the '
      + 'blood, and this part does not respond to drugs. The remaining quarter is dynamic. It is caused by contraction of the stellate cells and by a decrease in '
      + 'intrahepatic nitric oxide. '
      + '¶ In this patient the portal flow is almost the same as in a healthy liver, so the higher gradient comes from the resistance, the R term of the equation. '
      + '¶ The portal pressure can be lowered through either term. Propranolol reduces the flow. Carvedilol reduces the flow and also relaxes the intrahepatic '
      + 'vascular tone, so it lowers the resistance too. Source: AASLD 2024.',
  },
  both: {
    title: 'Effect of a meal in cirrhosis',
    line: 'The gradient rises although the flow rises only modestly, because the additional flow now crosses a higher resistance.',
    notes: 'In cirrhosis the splanchnic arterioles are persistently dilated by nitric oxide, glucagon and bacterial products, and the portal inflow stays high. This '
      + 'state is called the hyperdynamic circulation. The gradient is the product of flow and resistance, so when both are increased their effects multiply. '
      + '¶ The rise after a meal is smaller than the higher resistance alone would predict. The meal raises the flow less than in health, and part of the flow is '
      + 'diverted through collaterals. Large-volume transfusion raises the portal pressure in the same way and can precipitate variceal bleeding, and meals may do '
      + 'the same.',
  },
  parallel: {
    title: 'Portosystemic collaterals in parallel with the liver',
    line: 'Collaterals run in parallel with the liver and carry a large share of the portal flow. The remaining flow still meets the high intrahepatic resistance.',
    notes: 'Portosystemic collaterals form where the portal and the systemic veins communicate, which is at the esophagus, the umbilicus, the rectum and the '
      + 'retroperitoneum. Splanchnic blood then has two paths to the systemic veins, one through the liver and one around it. Q in the equation is the flow in the '
      + 'trunk of the portal vein, toward the liver, and it falls as the collaterals open. '
      + '¶ A second path lowers the total resistance. The collaterals are narrow, however, and their own resistance remains high. At the same time the splanchnic '
      + 'arterioles continue to dilate, and the inflow keeps rising. For both reasons the gradient stays high. '
      + '¶ The blood in the collaterals bypasses the liver and carries its ammonia into the systemic circulation. The portal perfusion of the liver falls.',
  },
  tips: {
    title: 'Transjugular intrahepatic portosystemic shunt in parallel with the sinusoids',
    line: 'A covered stent in parallel with the sinusoids has a far lower resistance than they or any collateral, so it carries most of the portal flow. The gradient '
      + 'falls from a PPG of {ppg@parallel} without a stent to a portosystemic gradient (PSG) of {ppg}.',
    notes: 'Blood divides between parallel paths according to their resistances, and the path with the lowest resistance receives the largest share. When the '
      + 'stent is open, most of the portal blood reaches the hepatic vein without passing through the sinusoids, and the gradient falls to '
      + '{fact:hvpg.lt-12-mmhg}. The portal perfusion of the liver decreases, and there is a risk of hepatic encephalopathy. ¶ The figure shows the PSG and the '
      + 'shunted share of the blood for covered stents {fact:tips.stent.range} wide, and the ring marks the stent in this patient. When the stent is wider, the '
      + 'PSG is lower and more portal blood bypasses the liver. An 8 mm stent is a compromise between the two effects. The liver blood flow in this patient '
      + 'barely changes with the width, because the hepatic artery makes up part of the difference.',
  },
  relation: {
    title: 'Relation between portal flow and the PPG',
    line: 'Each line is one liver as its inflow changes. The same rise in flow raises the PPG about three times as much in cirrhosis. This liver carries {pvFlow} at '
      + '{ppg}.',
    notes: 'Along each line only the tone of the splanchnic arterioles varies, from constricted to dilated. The slope is the resistance opposing any added flow. Read '
      + 'from the figure, it is about 2 mmHg per L/min in the healthy liver and about 6 in cirrhosis. In cirrhosis part of the blood passes through the collaterals, '
      + 'so the slope applies to the whole circuit and is lower than the resistance of the liver alone. '
      + '¶ Because the line is steeper in cirrhosis, a drug that lowers the inflow also lowers the gradient more in cirrhosis. The ring marks this patient with '
      + 'CSPH. Source: AASLD 2024 p. 1181.',
  },
  flowres: {
    title: 'Lines of constant resistance',
    line: 'A meal moves a patient to the right, close to the same line, because the flow rises. Cirrhosis moves the patient onto a steeper line, and a TIPS onto a '
      + 'shallower one.',
    notes: 'The portal flow is on the x-axis and the PPG on the y-axis. A line from the origin joins all the points at which the PPG divided by the flow, in mmHg per '
      + 'L/min, is the same. When the resistance is higher, the line is steeper, and the same meal carries the patient further up it. '
      + '¶ Collaterals and a TIPS lower the resistance of the whole circuit, because they add a path in parallel. The resistance in this figure is the resistance of '
      + 'the whole portal circuit, which differs from the intrahepatic resistance. The portal pressure is proportional to the splanchnic inflow and to the '
      + 'resistance opposing it. Source: AASLD 2024 p. 1181.',
  },
  summary: {
    title: 'Flow, resistance and gradient in each condition',
    notes: 'A meal raises Q, and cirrhosis raises R. Collaterals and a TIPS add resistors in parallel. Drugs that lower Q or R are covered in the “Lowering portal '
      + 'pressure” talk.',
  },
};
