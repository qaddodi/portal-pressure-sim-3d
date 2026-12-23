// Inside the lobule: the site of each disease: the printed Lecture notes in the manner of a physiology textbook (Mohammad, 23 Dec 2026; docs/decisions.md). The slides keep the talk's own words.
import type { LearnerFields } from '../learner.ts';

export const LOBULE: Readonly<Record<string, LearnerFields>> = {
  lobule: {
    title: 'Direction of blood flow in the lobule',
    line: 'Blood from the portal venules and the hepatic arterioles enters the lobule at the corners, flows through the sinusoids and drains into the central vein.',
    notes: 'The classic lobule is a hexagon about a millimeter across, with a portal tract at each corner. Each portal tract contains a portal venule, a hepatic '
      + 'arteriole and a bile ductule. The sinusoids run between plates of hepatocytes one cell thick and end in the central vein, which is also called the terminal '
      + 'hepatic venule. Bile flows in the opposite direction, toward the bile ductule. '
      + '¶ Each disease described below adds resistance at one point on this path. The pressure rises upstream of that point, so the site of the resistance '
      + 'determines the pressures, the HVPG and the character of the ascites.',
  },
  zones: {
    title: 'Zones of the hepatic acinus',
    line: 'The oxygen tension of the blood falls as it flows from the portal tract to the central vein, so zone 3 hepatocytes are injured first.',
    notes: 'The acinus of Rappaport is the functional unit used in pathology. Zone 1 is periportal, and zone 3 surrounds the central vein. The hepatocytes remove '
      + 'oxygen from the blood along the whole length of the sinusoid, and those in zone 3 receive what remains. When the perfusion of the liver falls, they become '
      + 'hypoxic before the others. This injury is called ischemic hepatitis. Congestion also injures zone 3 first. '
      + '¶ Zone 3 hepatocytes contain most of the cytochrome P450 enzymes. Some toxins, such as acetaminophen, are activated by these enzymes, and the injury '
      + 'therefore begins in zone 3. Toxins that act directly injure zone 1 first, and periportal disease begins there. Source: Geavlete 2026.',
  },
  stain: {
    title: 'Trichrome stain of the liver',
    line: 'Masson’s trichrome colors the cytoplasm of hepatocytes red and collagen blue, so a biopsy shows where in the lobule the fibrosis lies.',
    notes: 'Masson’s trichrome is the routine stain for fibrosis on a liver biopsy. Nuclei stain blue-black. Thin new collagen stains pale, and dense old collagen '
      + 'stains deep blue. In a normal liver the blue is limited to the stroma of the portal tract and the wall of the central vein. The figure shows the healthy '
      + 'lobule without any collagen, because the stains that follow show only the collagen that disease adds. '
      + '¶ Fibrosis is staged on this stain. The METAVIR stages are F0 (no fibrosis), F1 (portal fibrosis without septa), F2 (portal fibrosis with few septa), F3 '
      + '(numerous septa without cirrhosis) and F4 (cirrhosis). The stains that follow show the site of the collagen in each disease, and they do not show how far '
      + 'the disease has advanced.',
  },
  schisto: {
    title: 'Schistosomiasis',
    notes: 'The eggs of Schistosoma mansoni and japonicum reach the liver in the portal blood. The inflammation around them obliterates small vessels and heals into '
      + 'pipestem fibrosis. Less of the vascular bed remains open, and its resistance to portal flow increases. '
      + '¶ The pressure rises in the portal vein and in the splenic vein, so varices and splenomegaly develop. Beyond the venules the pressure falls. The sinusoidal '
      + 'pressure, and the wedged pressure that reflects it, stay near normal. A direct portal pressure measurement, or an EUS-guided PPG, shows the gradient that '
      + 'the HVPG misses or underestimates. '
      + '¶ The hepatocytes lie downstream of the lesion, and liver function is preserved for years. Porto-sinusoidal vascular disorder can behave the same way. '
      + 'Source: Tamarozzi 2021.',
  },
  'schisto-stain': {
    title: 'Trichrome stain in schistosomiasis',
    line: 'The blue stays around the portal venules, with little in the sinusoids. The resistance therefore lies upstream of the sinusoids, and the HVPG is {hvpg}.',
    notes: 'Portal fibrosis that keeps the lobular architecture and forms no nodules is called Symmers pipestem fibrosis. On biopsy the granulomas, sometimes with '
      + 'eggs, lie in the portal tracts. A needle core can miss the large tracts, and ultrasound grades periportal fibrosis better than biopsy does.',
  },
  cirr: {
    title: 'Cirrhosis',
    notes: 'In chronic liver injury the stellate cells in the space of Disse are activated and produce collagen. The sinusoidal endothelium also gains a basement '
      + 'membrane, and this change is called capillarization. Fibrosis and regenerative nodules distort and compress the sinusoids. This structural component '
      + 'accounts for about three quarters of the increased resistance. '
      + '¶ The rest of the increase is dynamic. The endothelium releases less nitric oxide, the activated stellate cells contract, and the sinusoids narrow. This '
      + 'part can be reversed by drugs, which is why carvedilol can lower it. '
      + '¶ Protein no longer crosses the capillarized wall freely, so cirrhotic ascites is low in protein. Source: Gunarathne 2020.',
  },
  'cirr-stain': {
    title: 'Trichrome stain in cirrhosis',
    line: 'Blue septa link the portal tracts and ring nodules of hepatocytes. Thin pale septa are young collagen, and broad deep blue septa are older. The HVPG is '
      + '{hvpg}.',
    notes: 'The septa connect portal tracts with each other and with central veins. Septal thickness and small nodule size on biopsy each correlate with the HVPG '
      + '(Nagula, J Hepatol 2006). The Laennec system divides F4 into 4A to 4C by the width of the septa. The figure shows how far the collagen has matured from '
      + 'compensated to decompensated disease. '
      + '¶ CSPH is still not diagnosed by histology. Baveno VIII defines it as an HVPG {fact:csph.hvpg}. In viral or alcohol-associated cACLD, or MASLD-related '
      + 'cACLD with a BMI below 30, an LSM {fact:lsm.rulein} rules it in without a catheter.',
  },
  sos: {
    title: 'Sinusoidal obstruction syndrome (SOS)',
    line: 'Sloughed endothelial cells occlude the sinusoids and the small central veins, between the wedged and the free positions. The HVPG rises to {hvpg} and the '
      + 'portal vein pressure to {pv}.',
    notes: 'The sinusoidal endothelium is injured by myeloablative conditioning, by oxaliplatin, or by pyrrolizidine alkaloids in herbal teas. The injured cells round '
      + 'up, and gaps open between them. Red cells pass through the gaps into the space of Disse and detach the endothelium. The sloughed cells and the red cells '
      + 'are carried downstream and occlude the sinusoids. The small central veins then become fibrotic. '
      + '¶ The sinusoids upstream of the occlusion are congested, and the sinusoidal and portal pressures rise. An HVPG {fact:csph.hvpg} at transjugular biopsy '
      + 'reinforces the clinical suspicion but does not by itself prove the diagnosis (EASL 2025). Baveno VIII gives no cut-off of its own for sinusoidal '
      + 'obstruction. '
      + '¶ Ascites forms because the sinusoidal pressure is high, and the SAAG is {fact:saag.ge-1p1-gdl}. The ascitic protein varies. In one series of 116 patients '
      + 'with pyrrolizidine alkaloid–induced disease, the total protein was {fact:protein.lt-2p5-gdl} in 53 of the 71 in whom it was measured (Liu, BMC '
      + 'Gastroenterol 2020). The protein therefore does not separate SOS from cirrhosis. Defibrotide is the treatment for severe disease. Source: PMID 32019495; '
      + 'Mohty 2015.',
  },
  'sos-stain': {
    title: 'Trichrome stain in SOS',
    line: 'In established disease, collagen rings the central vein and reaches into zone 3, downstream of the sinusoids. The wedged pressure reflects this resistance, '
      + 'and the HVPG is {hvpg}.',
    notes: 'Early disease is mostly sinusoidal dilatation, congestion and hemorrhage in zone 3, with little collagen. As the disease evolves, loose collagen is laid '
      + 'down first under the endothelium of the venule. Trichrome shows it best, and the lumen of the vein narrows to a slit inside a blue collar. '
      + '¶ When the diagnosis is unclear and the platelet count is low, a transjugular biopsy gives the histology and the HVPG in one procedure.',
  },
  cong: {
    title: 'Congestive hepatopathy',
    notes: 'The high right atrial pressure is transmitted back through the hepatic veins, which have no valves, to the central veins and the sinusoids of zone 3. When '
      + 'the cardiac output is also low, less oxygen reaches the liver. The hepatocytes of zone 3 receive the least, and they atrophy and undergo necrosis. The '
      + 'congested dark centers of the lobules alternate with paler tissue around the portal tracts, and the cut surface has a nutmeg appearance. Over years, '
      + 'bridging fibrosis develops between the central veins (cardiac cirrhosis). '
      + '¶ The pressure rises in every vein upstream of the right atrium, so the wedged and the free pressures rise together and the difference between them does '
      + 'not change. The sinusoidal wall remains fenestrated, so the ascites is protein-rich. Source: Fortea 2020.',
  },
  wedge: {
    title: 'Structure reflected by the wedged pressure',
    line: 'In cirrhosis the sinusoidal pressure approximates the portal pressure, so the wedged pressure (WHVP) estimates it. In schistosomiasis the portal pressure '
      + 'is high but the sinusoidal pressure is not, and the WHVP stays normal.',
    notes: 'When the catheter is wedged in a hepatic vein, or its balloon is inflated, flow stops in that vein. The static column of blood upstream of the tip '
      + 'equilibrates with the pressure where it next meets flowing blood, which is in the sinusoids. The WHVP therefore rises with a resistance in or beyond the '
      + 'sinusoids, and it does not reflect a resistance upstream of them. '
      + '¶ In some sinusoidal disease part of the resistance is presinusoidal too. Baveno VIII keeps its statement that in MASLD-related cirrhosis signs of portal '
      + 'hypertension can appear below an HVPG of 10 mmHg. The “MASLD and portal hypertension” talk explains this.',
  },
  'wedge-sinusoid': {
    title: 'Sinusoidal pressure in schistosomiasis',
    line: 'The resistance upstream of the sinusoids holds the sinusoidal pressure to {sin} while the portal pressure is {pv}. The wedged column ends in the sinusoids, '
      + 'so the WHVP, {whvp}, is normal.',
    notes: 'The eggs obstruct the portal venules inside the portal tracts. The blood loses most of its pressure as it passes through the narrowed venules, and it '
      + 'enters the sinusoids at a near-normal pressure. The free hepatic venous pressure is also normal, and the HVPG stays normal as well.',
  },
  relation: {
    title: 'Wedged pressure and portal pressure',
    line: 'On the dashed line the wedged pressure equals the portal pressure, as in cirrhosis and right heart failure (Rt HF). Below the line the resistance is '
      + 'prehepatic or presinusoidal, as in portal vein thrombosis (PVT), and the wedged pressure misses it.',
    notes: 'Each point is one disease, calculated for illustration and not measured in a patient. The portal pressure is on the x-axis and the WHVP on the y-axis. In '
      + 'cirrhosis and SOS the resistance is in or downstream of the sinusoids, and the WHVP reflects the pressure upstream of it. Right heart failure also lies on '
      + 'the line, because every pressure is high and there is no gradient. Schistosomiasis and portal vein thrombosis lie far below it, because their sinusoids are '
      + 'near normal. '
      + '¶ The right atrial pressure is measured to rule out a posthepatic component, as an earlier Baveno statement, retained in Baveno VIII, advises. Source: '
      + 'AASLD 2024 Table 1 and p. 1181.',
  },
  summary: {
    title: 'Site of resistance in each disease',
    notes: 'The rows follow the path of the blood from the portal tract to the central vein. Among these diseases the HVPG rises only in cirrhosis and SOS. '
      + '¶ The ascitic total protein depends on the sinusoidal wall. It is low when the wall is capillarized and high when the wall remains fenestrated, as in '
      + 'congestive hepatopathy. In SOS it varies, so it does not locate the resistance there. Presinusoidal disease causes ascites less often, and not through the '
      + 'sinusoids, which stay at normal pressure.',
  },
  units: {
    title: 'Classic lobule, portal lobule and acinus',
    line: 'Each drawing divides the same tissue in a different way. They differ in the structure at the center, and zones 1 to 3 belong only to the acinus.',
    notes: 'The classic lobule (Kiernan, 1833) is drawn around the central vein, with a portal tract at each corner. It is the unit used above to follow the blood. The '
      + 'portal lobule (Mall, 1906) is centered on one portal tract. Bile flows toward the portal tract, so this lobule is the unit of bile secretion. The acinus '
      + '(Rappaport, 1954) is built on the terminal portal branches along the edge that two lobules share, with zone 1 nearest the inflow and zone 3 nearest the '
      + 'outflow. '
      + '¶ The zones are functional, and no histologic landmark marks them in any species (Lau and colleagues, Sci Rep 2021). The primary lobule (Matsumoto), the '
      + 'single-sinusoid unit and the cholehepaton are used less and are not drawn.',
  },
  voronoi: {
    title: 'Shape of the hepatic lobule',
    line: 'When a cell is grown outward from each central vein, the cells meet in the pattern that a Voronoi diagram predicts. Most human lobules have 6 or 7 sides.',
    notes: 'A Voronoi diagram assigns every point of the tissue to the nearest central vein. Lau and colleagues (Sci Rep 2021) traced classic lobules in normal pig and '
      + 'human liver and drew the Voronoi diagram of the central veins. In 1,035 human lobules from five sections, heptagons were the most common shape (34 %), '
      + 'followed by hexagons (32 %). The mean lobule area was 0.89 mm². Pig lobules were most often pentagons (40 %). '
      + '¶ The zones were then drawn from the Voronoi cells in five different ways. These zones placed 85 to 90 % of the landmarks correctly, with portal tracts in '
      + 'zone 1 and glutamine synthetase-positive hepatocytes in zone 3. The study is two-dimensional, and the human sections came from one center.',
  },
};
