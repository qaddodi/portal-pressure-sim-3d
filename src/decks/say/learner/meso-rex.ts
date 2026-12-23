// Children with portal vein thrombosis: the printed Lecture notes in the manner of a physiology textbook (Mohammad, 23 Dec 2026; docs/decisions.md). The slides keep the talk's own words.
import type { LearnerFields } from '../learner.ts';

export const MESO_REX: Readonly<Record<string, LearnerFields>> = {
  child: {
    title: 'Chronic portal vein thrombosis in a child',
    line: 'Varices with splenomegaly, thrombocytopenia and normal liver tests point to prehepatic portal hypertension. In this child spleen length is {spleen} and '
      + 'platelets are {plt}.',
    notes: 'In children, extrahepatic portal vein obstruction and chronic liver disease from biliary atresia are the two leading causes of portal hypertension. Chronic '
      + 'portal vein thrombosis in a child is a complete obstruction to the flow of portal blood into the liver. It can be congenital or acquired, and imaging '
      + 'establishes the diagnosis. '
      + '¶ The umbilical vein opens into the left portal vein. A catheter placed through it in the neonatal period can enter the portal system, and umbilical venous '
      + 'catheterization is a recognized cause of recent portal vein thrombosis (PVT). In a neonate the thrombus can resolve spontaneously. When it persists, the '
      + 'pressure rises in the veins that drain into the portal vein. Varices form, and the enlarged spleen holds platelets that would otherwise circulate. The '
      + 'liver itself is not diseased, so the liver tests remain normal. '
      + '¶ The workup still looks for liver disease and for a thrombophilia. Source: Baveno VIII 1.24, 9.29, 9.30, 9.38; Bersani 2021.',
  },
  cavernoma: {
    title: 'The cavernoma on Doppler',
    line: 'The main portal vein shows no flow. A cavernoma of small collaterals carries blood around the thrombus, and the pressure upstream is {pv}.',
    notes: 'On color Doppler the cavernoma appears as tortuous collaterals at the porta hepatis. These periportal veins enlarge over months after the occlusion. They '
      + 'carry some portal flow into the liver, but the flow is not enough to decompress the portal system. The pressure upstream stays high, so varices form and '
      + 'splenomegaly develops. '
      + '¶ Contrast CT or MR angiography maps the thrombus, the cavernoma and the veins upstream and downstream. The surgeon needs this information before a bypass.',
  },
  gradients: {
    title: 'The HVPG and the PPG in prehepatic obstruction',
    line: 'The WHVP reflects the sinusoids downstream of the thrombus, so the HVPG is {hvpg}. Direct portal pressure shows the resistance, and the PPG is {ppg}.',
    notes: 'The thrombus lies before the liver, and the blood that reaches the sinusoids is at a normal pressure. The HVPG spans only the sinusoids, so it remains '
      + 'normal however high the portal venous pressure rises. The PPG is the portal vein pressure minus the IVC pressure. It spans the thrombus, and it increases '
      + 'with the resistance. '
      + '¶ In a child the diagnosis is made on imaging, and a hemodynamic study is rarely needed.',
  },
  stiff: {
    title: 'Liver and spleen stiffness in children',
    line: 'Liver stiffness is {lsm} and spleen stiffness is {ssm}. In children neither can rule varices in or out alone, because the cut-offs still need validation.',
    notes: 'In PVT the parenchyma of the liver is spared, and the liver stiffness stays normal. The spleen drains into the veins upstream of the thrombus, and its '
      + 'stiffness tracks the portal pressure. '
      + '¶ Baveno VIII calls liver stiffness a valuable complementary tool in children at risk of portal hypertension from chronic liver disease, and for following '
      + 'its progress. It cannot be relied on alone in children. A rule that combines the age-adjusted Z-score of spleen length with the platelet count and the '
      + 'serum albumin may predict high-risk varices and set the interval between endoscopies. Source: Baveno VIII 1.25, 1.26, 1.27.',
  },
  recess: {
    title: 'Requirements for a meso-Rex bypass',
    line: 'The graft carries mesenteric blood to the umbilical portion of the left portal vein (the Rex recess), so the intrahepatic portal system must be patent.',
    notes: 'A meso-Rex bypass restores portal flow to the liver by carrying blood from the mesenteric circulation past the obstruction. The anastomosis is made in the '
      + 'umbilical fissure, where the Rex recess lies. From there the blood must pass through the intrahepatic portal branches to reach the sinusoids. If these '
      + 'branches are occluded, the graft has no outflow. For this reason preoperative imaging must show the left portal vein and the intrahepatic portal branches. '
      + '¶ In a child with features of portal hypertension, the bypass should be considered for preprimary prophylaxis (no varices yet) and for primary prophylaxis '
      + 'of variceal hemorrhage. It should also be considered for other complications of portal hypertension. A success rate {fact:share.gt-90-pct} requires '
      + 'established criteria to be met. Besides patency, these include surgical expertise in performing the bypass, among others. Source: Baveno VIII 9.31.',
  },
  bypass: {
    title: 'The meso-Rex bypass',
    line: 'A graft joins the superior mesenteric vein to the left portal vein. Hepatopetal portal flow is restored, and the PPG falls to {ppg}.',
    notes: 'The graft is usually an autologous vein, and its mesenteric end lies below the thrombus. It bypasses the occluded main portal vein and the cavernoma. '
      + 'Mesenteric and splenic venous blood then reaches the sinusoids at low pressure, and the pressure in the splanchnic veins falls. '
      + '¶ A meso-Rex bypass is the preferred operation for secondary prophylaxis in a child with chronic portal vein thrombosis. Source: Baveno VIII 9.34.',
  },
  flows: {
    title: 'Hepatic portal perfusion after the bypass and after other shunts',
    line: 'Liver blood flow is {liver} of normal, and {shunt} of the blood bypasses the sinusoids. Only the meso-Rex bypass raises hepatic portal perfusion above '
      + 'baseline.',
    notes: 'A portosystemic shunt connects the portal system to a systemic vein. Portal blood flows through the shunt to the systemic circulation, so the gradient '
      + 'falls, but this blood no longer perfuses the liver. A TIPS and a portocaval shunt divert the most portal flow. '
      + '¶ The distal splenorenal shunt (DSRS) is selective. It decompresses the varices through the spleen and the left renal vein, and mesenteric venous blood '
      + 'still reaches the liver. A mesocaval shunt diverts mesenteric venous blood to the IVC, so the gradient falls furthest and the most portal blood bypasses '
      + 'the liver. In the meso-Rex bypass the same mesenteric blood enters the left portal vein. '
      + '¶ In this child the hepatic flow is above normal immediately after the graft opens, because the splanchnic flow through the graft overshoots. By 6 months '
      + 'it has settled to about normal.',
  },
  months: {
    title: 'Recovery of the spleen and the platelet count',
    line: 'At 6 months the spleen measures {spleen} and platelets have risen to {plt}, as portal pressure falls and the collaterals regress.',
    notes: 'When the bypass is patent, the pressure falls in the splenic vein as in the other splanchnic veins. The congestion of the spleen resolves, the spleen '
      + 'becomes smaller and softer, and it sequesters fewer platelets. The varices decompress too. In this child these changes take months. '
      + '¶ The function of the bypass is judged by the same signs, which are spleen size, platelet count and varices at endoscopy. Annual surveillance is advised '
      + 'for portosystemic shunts. The meso-Rex graft differs from these shunts because it carries portal blood into the liver. Source: Baveno VIII 9.36.',
  },
  alternative: {
    title: 'Treatment when a meso-Rex bypass is not feasible',
    line: 'Without a patent intrahepatic portal system, a distal splenorenal shunt (DSRS) decompresses the varices. The PPG falls only to {ppg}, from {ppg@child}, and '
      + '{shunt} of the blood bypasses the liver.',
    notes: 'When a meso-Rex bypass is not feasible, Baveno VIII advises portal vein recanalization, endoscopic treatment with or without a nonselective beta-blocker, '
      + 'or a distal splenorenal shunt. '
      + '¶ The DSRS connects the splenic vein to the left renal vein. Blood from the varices and the spleen leaves through it, while the obstruction of the portal '
      + 'vein remains. It can be considered for recurrent variceal hemorrhage when there is no hepatopulmonary syndrome, portopulmonary hypertension or '
      + 'encephalopathy. Source: Baveno VIII 9.34, 9.35.',
  },
  summary: {
    title: 'Summary: the meso-Rex bypass and portosystemic shunts',
    line: 'Every other shunt lowers the gradient by diverting portal flow from the liver. The meso-Rex bypass returns it to the liver, so the PPG falls and liver '
      + 'blood flow rises.',
    notes: 'In a child with prehepatic PVT, the HVPG and liver stiffness are normal, and the cavernoma cannot carry enough flow. The bypass is the preferred operation '
      + 'for secondary prophylaxis when the intrahepatic portal system is patent and the surgical expertise is available. If it is not feasible, the options are '
      + 'portal vein recanalization, endoscopic treatment or a DSRS. Source: Baveno VIII 9.31, 9.34.',
  },
};
