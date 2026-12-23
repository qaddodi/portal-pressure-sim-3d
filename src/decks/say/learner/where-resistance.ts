// Where is the resistance?: the printed Lecture notes in the manner of a physiology textbook (Mohammad, 23 Dec 2026; docs/decisions.md). The slides keep the talk's own words.
import type { LearnerFields } from '../learner.ts';

export const WHERE_RESISTANCE: Readonly<Record<string, LearnerFields>> = {
  a1: {
    title: 'Case 1: small varices and high liver stiffness',
    line: 'This patient has cirrhosis after hepatitis C. The pressure drop is in the sinusoids, inside the HVPG bracket, so the HVPG, {hvpg}, accounts for almost the '
      + 'whole PPG.',
    notes: 'In cirrhosis fibrosis and regenerative nodules narrow the sinusoids, and the resistance to portal flow increases there. The veins upstream and downstream '
      + 'of the sinusoids contribute essentially none of the pressure drop. The hepatic venous pressure gradient (HVPG) is the wedged minus the free hepatic venous '
      + 'pressure. The portal pressure gradient (PPG) is the portal vein pressure minus the IVC pressure. The HVPG spans the sinusoids, so it captures nearly all of '
      + 'the PPG. '
      + '¶ The thrombocytopenia, the high liver stiffness and the varices all reflect the resistance at this one level.',
  },
  a2: {
    title: 'Case 2: varices after neonatal umbilical vein catheterization',
    line: 'This patient has portal vein thrombosis (PVT) with a cavernoma. The pressure drop is at the thrombus, upstream of the wedged position, so the HVPG stays at '
      + '{hvpg}.',
    notes: 'Neonatal umbilical vein catheterization is a classic cause of portal vein thrombosis in childhood. When the portal vein is occluded, the pressure rises in '
      + 'the splenic and mesenteric veins, and varices and splenomegaly develop. A network of collaterals called a cavernoma forms around the occluded vein. It '
      + 'carries some portal flow to the liver but does not decompress the portal system. '
      + '¶ The liver parenchyma is normal and the sinusoidal pressure is not raised, so ascites is less common.',
  },
  a3: {
    title: 'Case 3: ascites, and a JVP that rises on inspiration',
    line: 'This patient has constrictive pericarditis. The noncompliant pericardium raises the [right atrial pressure](ra), and every venous pressure upstream rises '
      + 'with it.',
    notes: 'The resistance lies in the pericardium, which restricts the diastolic filling of the heart. Blood accumulates in the right atrium, and its pressure is '
      + 'transmitted back through the hepatic veins, the liver and the portal vein to the splanchnic bed. No vessel along this path carries a focal pressure drop. '
      + 'The venous sign in this patient is called the Kussmaul sign. It occurs because the right atrial pressure is high and the fall in pleural pressure is not '
      + 'fully transmitted to the heart. '
      + '¶ The liver is congested, and fluid filters through the fenestrated wall of the sinusoids. The ascites is therefore protein-rich. Varices are rare. They '
      + 'are collaterals that carry blood from the portal veins to systemic veins at a lower pressure, and in this disease the portal and the systemic venous '
      + 'pressures are both high. Source: Fortea 2020; Chang and Oh 2019.',
  },
  a4: {
    title: 'Case 4: tender hepatomegaly and ascites after comfrey tea',
    line: 'This patient has sinusoidal obstruction syndrome (SOS). Pyrrolizidine alkaloids in comfrey injure the sinusoids and the small central veins, upstream of '
      + 'the catheter tip, so the HVPG rises.',
    notes: 'The alkaloids injure the sinusoidal endothelium. The injured cells detach and are carried downstream, and they obstruct the flow of blood through the '
      + 'sinusoids. The pressure rises upstream of the obstruction, the liver is congested, and ascites forms. The WHVP reflects this high pressure, and the FHVP is '
      + 'measured beyond the obstruction, so the gradient between them increases as it does in cirrhosis. The same alkaloids are in some herbal and bush teas, and '
      + 'myeloablative conditioning injures the endothelium in the same way. '
      + '¶ The ascitic protein varies. In this patient it is high, but in one series of 116 patients with pyrrolizidine alkaloid–induced disease, 53 of the 71 '
      + 'measured had a low one. The protein therefore does not separate this case from cirrhosis. Source: Liu, BMC Gastroenterol 2020, PMID 32019495; Mohty 2015.',
  },
  a5: {
    title: 'Case 5: large varices and normal liver stiffness',
    line: 'This patient has schistosomiasis. The eggs lodge in the portal venules, upstream of the sinusoids, so the HVPG stays at {hvpg} with a patent portal vein.',
    notes: 'Schistosoma mansoni is endemic around Lake Victoria. The eggs cause periportal fibrosis, and the resistance of the portal venules increases. The pressure '
      + 'rises in the portal vein, and large varices and splenomegaly develop. The hepatocytes are spared, so the liver tests, the liver stiffness and the albumin '
      + 'stay near normal. '
      + '¶ The catheter readings resemble those of case 2. The patency of the portal vein distinguishes the two.',
  },
  a6: {
    title: 'Case 6: ascites and dilated flank veins',
    line: 'This patient has an IVC web. The pressure drop lies between the IVC and the [right atrium](ra), outside the span of the PPG.',
    notes: 'A membranous web of the suprahepatic IVC is a common cause of hepatic venous outflow obstruction in South Asia. The pressure in the IVC rises below the '
      + 'web, which causes the leg edema, and collateral veins on the flanks carry blood around the obstruction. The hepatic veins drain into this high-pressure '
      + 'IVC, so the sinusoids are congested and the ascites is protein-rich. '
      + '¶ The PPG is normal although the portal pressure is high. This combination suggests that the resistance lies at or downstream of the IVC, and the IVC '
      + 'pressure should then be compared with the right atrial pressure.',
  },
  ladders: {
    title: 'Pressure profiles of the six cases',
    line: 'From the portal vein to the right atrium, the largest pressure drop moves one level at a time.',
    notes: 'In case 2 the drop is at the thrombus, before the liver, and in case 5 it is in the portal venules. Both sites lie upstream of the wedged position, so the '
      + 'HVPG misses them and the PPG detects them. In cases 1 and 4 the drop lies inside the HVPG bracket, and the HVPG measures it. '
      + '¶ In case 6 the drop lies between the IVC and the right atrium, which neither gradient includes. In case 3 there is no focal drop, because the pressure is '
      + 'raised by the same amount along the whole path.',
  },
  doppler: {
    title: 'Doppler ultrasound of the portal vein in cases 2 and 5',
    line: 'Cases 2 and 5 both have a low HVPG and a raised PPG. The portal vein has flow in case 5 (schistosomiasis) and none in case 2 (portal vein thrombosis).',
    notes: 'Doppler ultrasound is the first-line test for portal vein thrombosis. It shows solid material in the vein, or a network of porto-portal collaterals that '
      + 'suggests a cavernoma. In case 2 this network carries portal flow around the thrombosed trunk. In case 5 the trunk is patent, because the resistance lies '
      + 'beyond it in the portal venules. '
      + '¶ Portal vein thrombosis is classified as prehepatic and schistosomiasis as presinusoidal. Baveno VIII gives no Doppler cut-offs for this. Source: Baveno '
      + 'VIII 9.2; AASLD 2024 Table 1.',
  },
  causes: {
    title: 'Site of the pressure drop in each case',
    line: 'The pressure falls where the resistance lies. In the IVC web and constrictive pericarditis the raised IVC pressure is subtracted, so the PPG misses them.',
    notes: 'Portal hypertension is classified by the site of the resistance. The figure follows the pressure from the intestine to the heart. It falls steeply in the '
      + 'sinusoids in cirrhosis, just after them in sinusoidal obstruction, in the portal venules in schistosomiasis, and across the thrombus in portal vein '
      + 'thrombosis. Source: AASLD 2024 Table 1.',
  },
  relation: {
    title: 'Portal vein pressure and HVPG in the six cases',
    line: 'Every case plots to the right of the healthy liver. Only cirrhosis and sinusoidal obstruction syndrome reach an HVPG {fact:gradient.gt-5-mmhg}, because '
      + 'their resistance lies inside the HVPG bracket.',
    notes: 'Each point is one of the six cases, placed by its portal vein pressure and its HVPG. All six have a raised portal vein pressure, but the HVPG '
      + 'measures only the pressure drop between the WHVP and the free hepatic venous pressure (FHVP). The other four resistances lie outside these two '
      + 'positions. Portal vein thrombosis and schistosomiasis are upstream of the wedged position, and the IVC web and constrictive pericarditis are downstream '
      + 'of the hepatic veins. ¶ When the HVPG is normal in a patient with varices or a high portal pressure, the PPG, the IVC pressure and the right atrial '
      + 'pressure are measured. The values in the figure are generated for illustration and are not taken from patients. Source: AASLD 2024 Table 1 and p. 1181; '
      + 'a Baveno consensus statement carried over into Baveno VIII.',
  },
  summary: {
    title: 'Level of resistance from the pressure profile',
    line: 'The HVPG detects only sinusoidal and postsinusoidal resistance. A high portal pressure with a normal PPG points to the IVC or the heart.',
    notes: 'The PPG also spans the portal vein and the portal venules, but it ends at the IVC. When the HVPG and the PPG are both normal and the portal pressure is '
      + 'high, the comparison of the IVC pressure with the right atrial pressure locates the resistance. '
      + '¶ The ascitic fluid gives additional information. Protein-rich ascites suggests sinusoidal congestion caused by downstream resistance. Ascites is absent in '
      + 'some of the cases. The “Sites and causes of portal hypertension” talk explains the same six sites one at a time.',
  },
};
