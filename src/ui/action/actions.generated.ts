// First generated from the 2D app (qaddodi/portal-pressure-simulator, src/ui/actions.js). Kept here since 3 Dec 2026: edit this file directly. Its old script is retired (docs/retired-copy-scripts.md).
// The lobule parts' sentences, as the 2D cards say them.
import { fmt } from '../charts/fmt.ts';
export const TRIAD_A = 'Blood enters the lobule here: portal venous blood (about three quarters) and hepatic arterial blood, with a bile ductule carrying bile the other way. Inlet venules run along the lobule’s edge and feed the sinusoids.';
export const TRIAD_FIB = (x: number) => `Portal fibrosis (resistance ×${fmt(x, 1)}) narrows the venules before the sinusoids: pre-sinusoidal portal hypertension, with a near-normal wedged pressure.`;
export const TRIAD_BACK = 'Portal flow is reversed: blood leaves the liver through the portal venules (hepatofugal flow).';
export const IN_A = 'A branch of the portal venule running along the lobule’s border, feeding the sinusoids it passes.';
export const IN_BACK = 'Flow here runs backwards (orange): arterial blood that entered the sinusoids drains out through the portal venules.';
export const AN_A = 'A cross-link between sinusoids: blood can go around a local resistance, so one narrowed sinusoid does not leave the hepatocytes beyond it ischemic.';
export const SIN_A = 'A leaky capillary lined by fenestrated endothelium, between plates of hepatocytes one cell thick. Sinusoids merge toward the central vein, so blood speeds up as it goes; the highlighted path runs to the central vein.';
export const SIN_FIB = 'Capillarization: the fenestrae close and collagen fills the space of Disse (pale sleeve), raising sinusoidal resistance: this is what raises HVPG in cirrhosis.';
export const SIN_CONG = 'Zone 3 sinusoids are dilated and engorged: hepatic venous outflow congestion.';
export const CV_A = 'Collects the sinusoids and drains into the hepatic veins. Zone 3 around it gets the least oxygen.';
export const CV_FIB = (x: number) => `Fibrosis around the central vein (×${fmt(x, 1)}) makes the resistance post-sinusoidal.`;
export const CV_CONG = 'Raised outflow pressure congests zone 3 first: sinusoidal dilation and hepatocyte necrosis give the “nutmeg” liver.';
export const HA_A = 'Oxygen-rich blood that empties into the first stretch of the sinusoids (zone 1).';
export const HA_BUFFER = (x: number) => `Hepatic arterial buffer response: with less portal flow, less adenosine is washed out and the arteriole dilates (arterial flow ×${fmt(x, 1)}).`;
export const BD_A = 'Bile made by hepatocytes flows in canaliculi between them, toward the triad: against the blood. Not part of the circulation, but it marks the portal tract.';
export const BS_A = 'Hepatocytes secrete bile into canaliculi, channels between neighboring hepatocytes sealed by tight junctions. Bile flows outward toward the portal tract, against the blood, and enters a canal of Hering at the limiting plate.';
export const BH_A = 'The canal of Hering joins the canaliculi to the bile ductule of the portal tract. It is lined partly by hepatocytes and partly by cholangiocytes, and harbors the progenitor cells that give rise to the ductular reaction in chronic liver injury.';
export const LV_A = 'Lymph is plasma that leaks from the sinusoids into the space of Disse, drains out through the tissue to the portal tract and leaves the liver in its lymphatics. It carries the protein that escapes the sinusoids, and returns the fluid to the blood through the thoracic duct.';
export const LV_UP = 'Higher sinusoidal pressure forces more fluid out: lymph flow rises to compensate. Beyond lymphatic capacity, the excess transudes from the liver surface as ascites.';
export const LV_DOWN = 'Less filtration than the comparison: lymph flow has fallen.';
export const SEPTUM_A = 'Bands of collagen laid down by activated stellate cells bridge triad to triad and triad to central vein, cutting the lobules into regenerative nodules and distorting the vessels.';
export const HEP_CONG = 'Hepatic venous outflow congestion: sinusoidal dilation and hepatocyte dropout around the central vein.';
export const ZONE_TEXT = ['Zone 1 (periportal) gets blood first, richest in oxygen and nutrients: the first to regenerate, the last to undergo necrosis in ischemia.', 'Zone 2 lies between: intermediate oxygen.', 'Zone 3 (centrilobular) gets blood last, poorest in oxygen: first injured in congestion, shock and drug toxicity (acetaminophen).'];
