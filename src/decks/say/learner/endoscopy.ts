// What the scope sees: the printed Lecture notes in the manner of a physiology textbook (Mohammad, 23 Dec 2026; docs/decisions.md). The slides keep the talk's own words.
import type { LearnerFields } from '../learner.ts';

export const ENDOSCOPY: Readonly<Record<string, LearnerFields>> = {
  size: {
    title: 'Size grades of esophageal varices',
    line: 'A varix {fact:varix.small} is small, and a varix {fact:varix.large} is large. This one measures {varix}.',
    notes: 'The size of a varix affects its risk of rupture. By Laplace’s law, the stress in the wall is proportional to the transmural pressure and to the '
      + 'radius, and inversely proportional to the wall thickness. A large varix therefore has a higher wall stress than a small one at the same pressure. ¶ Here '
      + 'a varix is graded by size alone, and AASLD 2024 also names a medium grade. AASLD 2024 classes large varices, and small varices with red wale marks or in '
      + 'Child–Pugh C cirrhosis, as high risk and recommends primary prophylaxis. ¶ The small varix in the figure is in a patient with clinically significant '
      + 'portal hypertension (CSPH). The large varix is in the decompensated patient described first, and the same patient is used throughout. Source: AASLD '
      + '2024; Boregowda 2019.',
  },
  red: {
    title: 'Red wale marks',
    line: 'Red wale marks raise the bleeding risk of a varix of any size and do not change its size grade.',
    notes: 'Red wale marks are areas where the wall of the varix is thin. The stress in a thin wall is higher, and for this reason the marks are associated with '
      + 'bleeding. Cherry-red spots are another red sign. '
      + '¶ AASLD 2024 counts a small varix with red wale marks as high risk. The risk of a first bleed also rises with the varix size and the Child–Pugh class. In '
      + 'this patient the marks appear when the wall stress reaches 70% of the stress at which the wall tears. Source: AASLD 2024; Boregowda 2019.',
  },
  classes: {
    title: 'Sarin classification of gastric varices',
    line: 'Gastric varices are named by their location. GOV1 continue down the lesser curve, GOV2 run toward the fundus, IGV1 lie alone in the fundus, and IGV2 lie '
      + 'elsewhere in the stomach.',
    notes: 'The classes differ in their blood supply. GOV1 are supplied mainly by the left gastric vein, as esophageal varices are, and they are managed like '
      + 'esophageal varices. GOV2 and IGV1 are the cardiofundal varices. They are supplied mainly by the short and posterior gastric veins, and they often drain '
      + 'through a gastrorenal shunt into the left renal vein. Baveno VIII recommends the Sarin classification for every gastric varix, to report them the same '
      + 'way, judge the bleeding risk and choose the treatment. ¶ A bleed from a cardiofundal varix is a high-risk event. It is stopped with cyanoacrylate or '
      + 'EUS-guided therapy and is followed as soon as possible by a TIPS, with or without embolization. Before any bleed, a patient with cirrhosis and gastric '
      + 'varices has CSPH and is given a nonselective beta-blocker (NSBB), carvedilol preferred. ¶ The endoscope in the figure stays in the esophagus, so the '
      + 'fundus is shown from outside. The “Gastric varices” talk follows one patient with a fundal varix. Source: Baveno VIII 5.38, 5.39, 5.40, 5.41, 3.21; Giri '
      + '2026.',
  },
  phg: {
    title: 'Portal hypertensive gastropathy and GAVE',
    line: 'Portal hypertensive gastropathy is treated by lowering the portal pressure, with an NSBB first and a TIPS for severe or refractory bleeding. Gastric antral '
      + 'vascular ectasia (GAVE) is not a lesion of portal pressure and is treated at endoscopy.',
    notes: 'The veins of the stomach drain into the portal system. When the portal pressure rises, the gastric mucosa becomes congested, and its capillaries and veins '
      + 'dilate. This is portal hypertensive gastropathy, and it occurs only with portal hypertension. It is seen mostly as a mosaic pattern in the proximal '
      + 'stomach. GAVE also consists of dilated mucosal vessels, but it lies in the antrum and also occurs without portal hypertension. Its mechanism is not known. '
      + '¶ Baveno VIII keeps the earlier statement that the two must be told apart, because their treatments differ. In a series of patients given a TIPS, '
      + 'gastropathy improved and GAVE did not (Kamath, Gastroenterology 2000). '
      + '¶ For gastropathy Baveno VIII calls the TIPS the most effective rescue. Endoscopic therapy is kept for focal lesions or salvage, because the portal '
      + 'pressure remains high after it. For GAVE that needs repeated transfusion, band ligation is recommended over argon plasma coagulation. It eradicates the '
      + 'lesions more often and in fewer sessions, with less rebleeding, fewer admissions and fewer transfusions. Source: Baveno VIII 5.43, 5.44; Rajabnia 2022; '
      + 'PMID 10784589.',
  },
  ulcer: {
    title: 'Bleeding from a post-banding ulcer',
    line: 'An ulcer forms where a band was placed. Bleeding from this ulcer is rare but serious. Its treatment is chosen for each patient, and a TIPS is used '
      + 'when other treatment fails.',
    notes: 'The rubber band stops the blood flow in the part of the varix that it encloses. This tissue undergoes thrombosis and necrosis, and the band falls off about '
      + '3 to 7 days later. The ulcer that remains usually heals within 2 to 3 weeks. If the band falls off before the thrombus is mature, the vein beneath the '
      + 'ulcer can bleed. '
      + '¶ Baveno VIII names the steps, which are chosen for each patient. They are a vasoactive drug, endoscopic hemostasis, a temporary esophageal stent or '
      + 'balloon tamponade, and a rescue TIPS with embolization when needed. The TIPS is considered above all in high-risk patients, who have a MELD above 18 or had '
      + 'banding as an emergency. The evidence is insufficient to recommend a proton pump inhibitor routinely to prevent these ulcers or their bleeding. Source: '
      + 'Baveno VIII 5.47, 5.48; Vasilakis 2026.',
  },
  ectopic: {
    title: 'Ectopic varices',
    line: 'Ectopic varices are collaterals outside the esophagus and stomach, in the duodenum, in the rectum or around a stoma. Bleeding from one is treated at '
      + 'endoscopy or by an endovascular route, with a TIPS or transvenous obliteration.',
    notes: 'Ectopic varices form where portal and systemic veins meet outside the gastroesophageal region. When the resistance to portal flow through the liver '
      + 'exceeds the resistance of these collaterals, portal blood flows through them and they dilate. ¶ Duodenal varices are strongly associated with '
      + 'extrahepatic portal vein obstruction, but most patients who bleed from them have cirrhosis. Rectal varices connect the superior rectal vein, which is '
      + 'portal, with the middle and inferior rectal veins, which are systemic. They lie above the dentate line and collapse with pressure, unlike hemorrhoids, '
      + 'and portal hypertension does not make hemorrhoids more common. Stomal varices give a purple ring around the stoma, as after colectomy for ulcerative '
      + 'colitis in primary sclerosing cholangitis. ¶ Baveno VIII advises either endovascular or endoscopic treatment, and the evidence consists of case series '
      + '(level of evidence 4). The figure shows the rectal veins carrying portal flow to the systemic veins. Source: Baveno VIII 5.42; PMC3170857; Kim 2026.',
  },
  air: {
    title: 'Effect of insufflation on the varix',
    line: 'Insufflation raises the intraluminal pressure around the varix, so the varix looks narrower. At a high enough pressure it looks flat.',
    notes: 'The transmural pressure of a varix is the intravariceal pressure minus the intraluminal pressure, and it holds the varix open. When air is insufflated, the '
      + 'intraluminal pressure rises and the transmural pressure falls. The varix then looks narrower. The wall tension depends on the transmural pressure, the '
      + 'diameter and the wall thickness, so it falls as well. '
      + '¶ The resting diameter of the varix does not change, and for this reason the varix keeps its size grade. Only its apparent size changes. '
      + '¶ In the figure the intraluminal (esophageal) pressure is varied from {fact:pressure.range-0-to-20-mmhg}. This is a teaching range and is neither a '
      + 'clinical range nor a setting on an endoscope. The intravariceal pressure and the HVPG are held constant. This is also a teaching assumption, and it does '
      + 'not mean that insufflation never changes the circulation. One diagnostic study reported an insufflation pressure of about 9 mmHg, with a wide spread '
      + '(Ushimaru et al., Sci Rep 2020). This value is given for context and is not a dose. None of this is advice to insufflate until a varix flattens. Source: '
      + 'AASLD 2024; PMID 33097772.',
  },
  flat: {
    title: 'Apparent regression of a varix',
    line: 'A flatter varix can reflect a higher intraluminal pressure and does not show that the portal hypertension has improved. The HVPG is still {hvpg}.',
    notes: 'A varix that is examined with more insufflation at a later endoscopy looks smaller, although its resting diameter is the same. Before concluding that a '
      + 'varix has regressed, compare views obtained at similar degrees of insufflation. The intravariceal pressure is held the same across the insufflation '
      + 'pressures shown.',
  },
  bridge: {
    title: 'Endoscopy and the HVPG',
    line: 'Endoscopy grades the varix. The “Preventing the next variceal bleed” talk explains how to lower the portal pressure behind it.',
    notes: 'Endoscopy grades and treats the varix, but it does not measure the portal pressure. The HVPG does. The “Lowering portal pressure” talk explains NSBBs, '
      + 'endoscopic variceal ligation (EVL) and TIPS.',
  },
};
