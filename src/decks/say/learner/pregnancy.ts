// Cirrhosis in pregnancy: the printed Lecture notes in the manner of a physiology textbook (Mohammad, 23 Dec 2026; docs/decisions.md). The slides keep the talk's own words.
import type { LearnerFields } from '../learner.ts';

export const PREGNANCY: Readonly<Record<string, LearnerFields>> = {
  before: {
    title: 'Assessment before conception',
    line: 'Her HVPG is {hvpg} ({fact:csph.hvpg|pill}), which is clinically significant portal hypertension (CSPH). Her last EGD, 3 years ago, is too old to count, so '
      + 'an updated EGD is arranged at this visit, before she conceives. Baveno VIII recommends a nonselective beta-blocker for CSPH. With pregnancy planned, '
      + 'propranolol is chosen, and she begins it at this visit and stays on it through the pregnancy.',
    notes: 'Women with compensated cirrhosis can carry a pregnancy, but the risks rise with the severity of the liver disease. Pregnancy increases the blood flow into '
      + 'the portal system, and existing varices can enlarge and bleed. For this reason preconception counseling includes upper endoscopy (EGD) within the year '
      + 'before conception, with large varices treated first. This patient\'s last EGD is older than that, so she counts as unscreened. Of the nonselective '
      + 'beta-blockers, propranolol is the one named for pregnancy. '
      + '¶ Her medications are reviewed for safety in pregnancy. Autoimmune hepatitis should be in remission for at least a year before conception. Azathioprine and '
      + 'corticosteroids continue through pregnancy, because a flare is the greater risk. Mycophenolate is teratogenic, so it is stopped and replaced '
      + '{fact:interval.atleast-6-weeks} before conception. This advice comes from autoimmune hepatitis guidance, and the portal hypertension guidelines cited here '
      + 'do not give it. '
      + '¶ The risks were measured in 103 Swedish pregnancies in women with cirrhosis, compared with more than 1.3 million without. Cesarean delivery was 36% '
      + 'against 16%, preterm delivery 19% against 5% and low birth weight 15% against 3%. Severe maternal and fetal events were rare, and most pregnancies ended '
      + 'without complications (Hagström and colleagues, Hepatol Commun 2018). Source: AASLD 2024 statement 55; Baveno VIII 3.15, 8.18; PMID 30411076; Stoyanova '
      + '2026.',
  },
  weeks: {
    title: 'Blood volume and cardiac output in pregnancy',
    line: 'At 24 weeks’ gestation, in a good responder to propranolol, blood volume is {bv} and cardiac output {co}.',
    notes: 'In pregnancy, estrogen and progesterone dilate the systemic arterioles, and the systemic vascular resistance falls. The renin–angiotensin–aldosterone '
      + 'system is activated, and the kidneys retain sodium and water. Blood volume therefore rises by 30% to 50%, mostly in the first and second trimesters, and it '
      + 'peaks around 32 weeks. Stroke volume and heart rate rise, and the cardiac output rises with them. '
      + '¶ In a normal liver none of this raises the portal pressure much. In cirrhosis the extra inflow meets a fixed intrahepatic resistance, the collaterals fill '
      + 'and the varices enlarge. '
      + '¶ In the illustrated course she takes propranolol, and her varix does not enlarge as the pregnancy advances. The next two sections compare the same '
      + 'pregnancy without propranolol. Her individual response cannot be predicted from one illustrated course. Source: Ergenc 2026; Stoyanova 2026.',
  },
  inflow: {
    title: 'Portal inflow and portal pressure',
    line: 'On propranolol her portal flow is {pvFlow} and her HVPG {hvpg}. Without propranolol, both the flow and the pressure are higher.',
    notes: 'The splanchnic arterioles also dilate in pregnancy, and portal inflow increases. The normal liver has a low resistance and compliant vessels, and it '
      + 'accommodates the inflow by sinusoidal recruitment with little change in the portal pressure. A cirrhotic liver cannot do this. For this reason the varices '
      + 'enlarge most in the second trimester, when blood volume and cardiac output rise fastest. '
      + '¶ Propranolol decreases the cardiac output and constricts the splanchnic arterioles. Less blood enters the portal system, and the portal pressure is lower '
      + 'than it would be without the drug. Source: Stoyanova 2026; Morales-Ruiz 2015.',
  },
  scope: {
    title: 'Endoscopy in the second trimester',
    line: 'If screening was not done in the year before conception, it is done in the second trimester (Baveno VIII 8.17, written for vascular liver disease). On '
      + 'propranolol the varix measures {varix}, with red wale marks. Without treatment it enlarges.',
    notes: 'AASLD 2024 places the EGD early in the second trimester. Varices can enlarge quickly while the portal inflow is rising, so a normal EGD before pregnancy '
      + 'does not exclude varices later. '
      + '¶ For medium and large varices AASLD 2024 recommends a nonselective beta-blocker or band ligation in pregnancy. It prefers band ligation when cherry-red '
      + 'spots or red wale marks are present, as in this patient. AASLD 2024 notes that few data exist to guide the management of varices in pregnancy. Source: '
      + 'Baveno VIII 8.17; AASLD 2024 statements 55, 56.',
  },
  propranolol: {
    title: 'Propranolol and band ligation in pregnancy',
    line: 'She has taken propranolol since her first visit, and her HVPG is {hvpg} and her heart rate {hr}. Red wale marks indicate a high-risk varix. It can be '
      + 'treated with propranolol alone or with band ligation in its place, and either choice is reasonable.',
    notes: 'Baveno VIII, written for vascular liver disease, says that prophylaxis in pregnancy follows the same principles as outside it, including propranolol. '
      + 'It recommends a nonselective beta-blocker for CSPH whatever the varices, and this supports propranolol alone. AASLD 2024 supports either treatment and '
      + 'favors ligation for red wale marks, and the choice is made at the EGD. Neither is established as better in pregnancy. In the illustrated course she '
      + 'remains on propranolol. ¶ A beta-blocker does not shrink varices within days. Its early effect is on the portal pressure. Propranolol is titrated to a '
      + 'resting heart rate of 55 to 60 beats/min, as outside pregnancy. The dose is fixed in this illustration, and her heart rate stays above that target. ¶ '
      + 'Fetal growth is monitored by ultrasound. Propranolol taken by the mother may cause bradycardia and hypoglycemia in the newborn. Neonatal monitoring for '
      + 'both is standard practice after in utero beta-blocker exposure, although neither Baveno VIII nor AASLD 2024 lists it. Source: Baveno VIII 3.15, 8.18; '
      + 'AASLD 2024; de Bruin 2022.',
    caveat: 'In this illustration she responds well to propranolol, so the pressure falls. Individual responses vary.',
  },
  delivery: {
    title: 'Labor and delivery',
    line: 'Repeated Valsalva in the second stage is thought to raise the risk of variceal bleeding, so the second stage is shortened. At 38 weeks her HVPG is {hvpg}.',
    notes: 'During Valsalva the intra-abdominal pressure rises, and this may increase the risk of variceal bleeding. The second stage is usually shortened by assisted '
      + 'delivery with forceps or vacuum. AASLD 2021 advises an assisted second stage and says that the mode of delivery follows obstetric indications. '
      + '¶ Baveno VIII gives a weak recommendation (8.19) to prefer vaginal delivery to cesarean when there is no obstetric contraindication and the platelet count '
      + 'is >20K. Cesarean delivery transects abdominal wall collaterals, which can bleed, so it is reserved for obstetric indications. Baveno VIII continues '
      + 'propranolol. Both Baveno statements are written for vascular liver disease, and they are applied here to cirrhosis. '
      + '¶ If a varix bleeds, AASLD 2024 advises somatostatin or octreotide in place of terlipressin, which stimulates uterine contraction, and it reports band '
      + 'ligation in case series. EASL 2025 gives the platelet thresholds for anesthesia. A count above 75K is safe for an epidural and above 50K for spinal '
      + 'anesthesia, so her platelets of about {plt} clear both. Source: Baveno VIII 8.18, 8.19; AASLD 2021; AASLD 2024; EASL 2025; Stoyanova 2026.',
  },
  after: {
    title: 'Return to baseline after delivery',
    line: 'On propranolol the HVPG falls to {hvpg}, and blood volume falls back to {bv}. The Baveno VIII breastfeeding advice is written for vascular liver disease.',
    notes: 'After delivery the blood volume and the cardiac output decrease, the portal inflow decreases with them, and the portal pressure falls. The circulation '
      + 'returns to baseline over about {fact:interval.range-6-to-12-weeks}, and no Baveno VIII statement gives that figure. '
      + '¶ Propranolol is continued, and Baveno VIII says that nonselective beta-blockers are safe during breastfeeding. Hepatic decompensation can still occur in '
      + 'the months after delivery, so she is followed closely and EGD is repeated. '
      + '¶ The estrogen and progesterone levels fall rapidly after delivery and the immune tolerance of pregnancy ends, so flares of autoimmune hepatitis are '
      + 'common. Her liver tests are therefore checked every few weeks, and immunosuppression is maintained. Source: Baveno VIII 8.20; Ergenc 2026.',
  },
  summary: {
    title: 'Summary of cirrhosis in pregnancy',
    line: 'Blood volume and portal inflow rise through the second trimester, and without treatment the varices enlarge. In the illustrated course, propranolol started '
      + 'at the first visit keeps her portal pressure lower.',
    notes: 'Cardiac output rises as well. A normal liver accommodates the extra flow, and in cirrhosis it raises the portal pressure. Screening is done in the second '
      + 'trimester. Medium or large varices are treated with propranolol or band ligation, but not with both, and the second stage of labor is shortened.',
  },
};
