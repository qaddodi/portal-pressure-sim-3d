// Sites and causes of portal hypertension: the printed Lecture notes in the manner of a physiology textbook (Mohammad, 23 Dec 2026; docs/decisions.md). The slides keep the talk's own words.
import type { LearnerFields } from '../learner.ts';

export const SITES: Readonly<Record<string, LearnerFields>> = {
  overview: {
    title: 'Levels of resistance along the route',
    line: 'Blood flows from the splanchnic veins {#1} through the portal vein {#2} and sinusoids {#3} to the hepatic veins {#4} and right atrium {#5}. A resistance at '
      + 'any point raises the pressure upstream of it.',
    notes: 'The splanchnic veins are the superior mesenteric, splenic and inferior mesenteric veins, and three hepatic veins drain the liver. The pressure decreases '
      + 'along this path. When the resistance increases at one point, a higher pressure is needed to drive the same flow through it, and all the vessels before that '
      + 'point are exposed to this higher pressure. '
      + '¶ Portal hypertension is a portal pressure gradient {fact:gradient.gt-5-mmhg}, and {fact:gradient.ge-10-mmhg} is clinically significant. It is named for '
      + 'the level of the resistance. Two levels lie before the sinusoids (prehepatic and presinusoidal), one is the sinusoids themselves, and three lie after them '
      + '(postsinusoidal, posthepatic and cardiac). '
      + '¶ The level determines which pressures rise, and therefore what the HVPG shows, whether varices form and whether ascites develops. Varices form when the '
      + 'portal pressure is higher than the pressure in the systemic veins. Ascites forms mainly when the pressure in the sinusoids is increased, because the '
      + 'sinusoidal wall is highly permeable to fluid and protein. Source: Levitt and Levitt 2012.',
  },
  healthy: {
    title: 'The healthy reference',
    notes: 'The pressure in the sinusoids can be measured from a hepatic vein. When a balloon catheter occludes the vein, the blood behind it stops flowing, and this '
      + 'static column of blood transmits the sinusoidal pressure to the catheter. This is the wedged hepatic venous pressure (WHVP). When the balloon is deflated, '
      + 'the catheter records the free hepatic venous pressure (FHVP). The HVPG is the WHVP minus the FHVP, so it spans the segment from the sinusoids to the '
      + 'hepatic vein. '
      + '¶ The portal pressure gradient (PPG) is the portal vein pressure minus the IVC pressure, and it is measured directly. It spans the whole liver. The two '
      + 'gradients differ when the resistance lies outside the segment that the HVPG spans. '
      + '¶ An HVPG {fact:gradient.gt-5-mmhg} is portal hypertension. From 10 mmHg, clinically significant portal hypertension, varices and decompensation can '
      + 'develop, and the risk rises with the gradient. From about 12 mmHg the risk of variceal bleeding rises.',
  },
  pvt: {
    line: 'The portal pressure is high, but the HVPG is normal, because the wedged pressure reflects the sinusoids, which lie downstream of the thrombus.',
    notes: 'The thrombus increases the resistance in the portal vein. The pressure rises in the splanchnic veins upstream of the thrombus, and it remains normal in the '
      + 'sinusoids downstream of it. The WHVP reflects the sinusoids, so the HVPG is normal even when the patient has large esophageal varices. '
      + '¶ In chronic thrombosis, small collateral veins enlarge around the occluded trunk and form a network that still carries portal blood to the liver. This is '
      + 'called cavernous transformation of the portal vein. The liver parenchyma is normal, so the synthetic function is preserved. Ascites is less common because '
      + 'the sinusoidal pressure is normal. Varices and splenomegaly are common because the pressure in the splanchnic veins is high. '
      + '¶ Doppler ultrasound or CT shows the thrombus or the cavernoma. The usual causes are cirrhosis, a myeloproliferative neoplasm or another thrombophilia, '
      + 'pancreatitis or abdominal sepsis, and liver or pancreatic cancer.',
  },
  presin: {
    notes: 'The eggs of Schistosoma mansoni and japonicum are carried in the portal blood and lodge in the small presinusoidal portal venules. Granulomas form around '
      + 'the eggs, and periportal (Symmers) fibrosis follows. The resistance of the portal venules increases, and the pressure rises in the portal vein. '
      + '¶ The sinusoids and the hepatocytes lie downstream and are spared. The liver function is preserved, ascites is less common, and the liver stiffness is near '
      + 'normal. The pressure drop lies between the portal venules and the sinusoids, upstream of the point that the WHVP reflects. The HVPG can be mildly elevated, '
      + 'but it underestimates the portal pressure. '
      + '¶ The portal vein is patent on imaging, and this distinguishes schistosomiasis from portal vein thrombosis. The same pressure pattern occurs in '
      + 'porto-sinusoidal vascular disorder, early primary biliary cholangitis, sarcoidosis and congenital hepatic fibrosis. Source: Tamarozzi 2021.',
  },
  sin: {
    notes: 'In cirrhosis the resistance of the sinusoids has a fixed and a dynamic part. The structural changes, which include capillarization of the endothelium, are '
      + 'fixed. The contraction of the stellate cells is dynamic, and drugs can relax it. '
      + '¶ As the portal pressure rises, the splanchnic arterioles dilate and the blood flow into the portal vein increases. The larger inflow must pass through the '
      + 'same narrowed sinusoids, so the portal pressure remains high. '
      + '¶ The pressure drop now lies between the sinusoids and the hepatic vein, inside the segment that the HVPG spans. The HVPG therefore estimates the portal '
      + 'pressure gradient. An HVPG {fact:csph.hvpg} is clinically significant portal hypertension (CSPH), and the risk of variceal bleeding rises from about '
      + '{fact:ppg.under-12-mmhg}. In MASLD cirrhosis the WHVP can underestimate the portal pressure, so a value below the CSPH cut-off does not exclude CSPH. '
      + '¶ The usual causes are alcohol-associated liver disease, MASLD, hepatitis B and C, and autoimmune, cholestatic and metabolic liver disease. Source: Møller '
      + '2025.',
  },
  postsin: {
    line: 'Injured endothelium occludes the sinusoids and the central veins, which blocks the outflow of blood from the liver. The block lies between the wedged and '
      + 'free positions, so the HVPG rises.',
    notes: 'Sinusoidal obstruction syndrome was formerly called veno-occlusive disease. Toxic metabolites of the conditioning drugs injure the sinusoidal endothelial '
      + 'cells and the hepatocytes around the central vein. The endothelial cells round up, gaps appear between them, and red blood cells pass beneath them into the '
      + 'space of Disse. The endothelial lining is dissected from the wall and sloughs, and it obstructs the flow of blood through the sinusoids and the central '
      + 'veins. '
      + '¶ The sinusoidal pressure rises upstream of this obstruction. The liver becomes congested, enlarged and tender, and fluid is retained as weight gain and '
      + 'ascites. The usual presentation, within weeks of conditioning, also includes jaundice. '
      + '¶ The hepatic veins themselves are patent, so a catheter can be wedged. An HVPG {fact:csph.hvpg}, measured at transjugular biopsy, strongly supports the '
      + 'diagnosis. In this early stage the HVPG is about {hvpg}, just above that threshold. The causes are HSCT conditioning, oxaliplatin and pyrrolizidine '
      + 'alkaloids (bush teas). Source: Mohty 2015.',
  },
  post: {
    notes: 'In Budd–Chiari syndrome the hepatic venous outflow is obstructed anywhere from the small hepatic veins to the junction of the IVC with the right atrium. '
      + 'The blood cannot leave the liver normally, and the pressure rises in the hepatic veins, the sinusoids and the portal vein. The liver becomes congested and '
      + 'enlarged. '
      + '¶ The high sinusoidal pressure filters fluid into the liver tissue, and ascites is common. In this early stage the fenestrae of the sinusoids are still '
      + 'open and protein passes through them, so the ascites is protein-rich (total protein {fact:protein.ge-2p5-gdl}), with a SAAG {fact:saag.ge-1p1-gdl}. '
      + '¶ The pressure drop lies between the hepatic vein and the IVC, downstream of the segment that the HVPG spans. In practice catheterization of the hepatic '
      + 'veins often fails, so the HVPG cannot be measured. Doppler ultrasound, CT or MR venography make the diagnosis. The causes are a myeloproliferative neoplasm '
      + '(JAK2), thrombophilia, pregnancy or OCP use, an IVC web, and tumor invasion of the veins.',
  },
  cardiac: {
    line: 'In right heart failure (Rt HF), [right atrial pressure](ra) is transmitted back through the hepatic veins to the sinusoids. All the pressures rise '
      + 'together, and the two gradients do not change.',
    notes: 'In right heart failure the pressure in the right atrium is increased, and there is no focal resistance between the portal vein and the heart. The pressure '
      + 'rises by about the same amount in the hepatic veins, the sinusoids and the portal vein. The liver becomes congested, and this is called congestive '
      + 'hepatopathy. '
      + '¶ Ascites forms because the sinusoidal pressure is high. The congested sinusoids are still permeable to protein, so the ascites is protein-rich, with a '
      + 'SAAG {fact:saag.ge-1p1-gdl}. Varices are rare because they require a portal pressure gradient. The pressure in the systemic veins is as high as the '
      + 'pressure in the portal vein, and little blood flows from one to the other. '
      + '¶ Hepatojugular reflux is positive, and Doppler shows pulsatile portal venous flow. Constrictive pericarditis gives the same pattern with a normal-sized '
      + 'heart. The causes are tricuspid regurgitation, pulmonary hypertension, left heart failure and constrictive pericarditis. Source: Fortea 2020.',
  },
  steps: {
    title: 'The point at which the pressure falls',
    line: 'The pressure falls where the resistance lies. In cirrhosis this is in the sinusoids, so the PPG and the HVPG both rise.',
    notes: 'The figure shows the pressure from the intestine to the heart in each patient. The pressure falls steeply where the resistance is high and little '
      + 'elsewhere. It falls across the thrombus in portal vein thrombosis, in the portal venules in schistosomiasis, in the sinusoids in cirrhosis, just after the '
      + 'sinusoids in sinusoidal obstruction syndrome, and in the hepatic veins in Budd–Chiari syndrome. In right heart failure there is no steep fall within the '
      + 'liver, because the whole profile is raised. AASLD 2024 Table 1 classifies portal hypertension by where the resistance lies.',
  },
  ladders: {
    title: 'Comparison of the six sites',
    notes: 'In each patient the largest pressure drop marks the resistance, and its position determines what the HVPG shows. In prehepatic and presinusoidal disease '
      + 'the drop lies upstream of the sinusoids that the WHVP reflects. The HVPG misses or underestimates the portal hypertension, and a direct portal pressure or '
      + 'the PPG is needed to show it. '
      + '¶ In sinusoidal and postsinusoidal disease the drop lies between the wedged and free positions, and the HVPG measures it. In posthepatic disease the drop '
      + 'lies downstream of the hepatic vein. In cardiac disease there is no focal drop, and every pressure is high.',
  },
  relation: {
    title: 'The HVPG and the PPG at each site',
    notes: 'Each point is one of the example patients above, a calculated profile for one site of resistance rather than a measured patient. The HVPG is on the x-axis '
      + 'and the PPG is on the y-axis, and the cut-offs are drawn as lines. An HVPG to the right of the 10 mmHg line is clinically significant portal hypertension '
      + '(CSPH), whatever the PPG. '
      + '¶ Prehepatic and presinusoidal resistance lies upstream of the wedged position, so it raises the PPG and leaves the HVPG normal. Sinusoidal and '
      + 'postsinusoidal resistance lies between the wedged and free positions, so it raises both. In right heart failure every pressure is high, and neither '
      + 'gradient rises. EASL 2025 notes that the HVPG misses the portal hypertension of portal vein thrombosis and porto-sinusoidal vascular disorder (PSVD). '
      + 'Source: Baveno VIII and AASLD 2024 for the CSPH definition; AASLD 2024 Table 1; earlier Baveno consensus, retained in Baveno VIII.',
  },
  summary: {
    title: 'Summary: which site raises the HVPG',
    line: 'The portal pressure is high at every site. When the HVPG is normal, the PPG, the FHVP and the right atrial pressure are measured.',
    notes: 'The HVPG is elevated only when the resistance lies between the wedged and free positions, which means in sinusoidal and postsinusoidal disease. '
      + '¶ The ascitic fluid also reflects the site. A SAAG {fact:saag.ge-1p1-gdl} supports portal hypertension as the cause of ascites. The total protein then '
      + 'helps to separate cirrhosis from congestion of the liver. In cirrhosis the sinusoids are capillarized and hold protein back, so the total protein is low '
      + '({fact:protein.lt-2p5-gdl}). In hepatic venous outflow obstruction and in cardiac ascites the sinusoids are still permeable, so it is high. In sinusoidal '
      + 'obstruction syndrome the protein varies. Of 116 patients with pyrrolizidine alkaloid–induced disease, 53 of the 71 measured had a low protein (Liu, BMC '
      + 'Gastroenterol 2020). '
      + '¶ Prehepatic and presinusoidal disease cause ascites less often, and not through the sinusoids, which stay at normal pressure. The “Where is the '
      + 'resistance?” talk gives six unnamed patients to place on these same sites. Source: PMID 32019495; Fortea 2020.',
  },
};
