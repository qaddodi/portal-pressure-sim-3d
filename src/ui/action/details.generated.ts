// First generated from the 2D app (qaddodi/portal-pressure-simulator, src/ui/inspector.js). Kept here since 3 Dec 2026: edit this file directly. Its old script is retired (docs/retired-copy-scripts.md).
// The Details face's words: what a vessel, an organ and a compartment say about themselves, as the 2D inspector says them.
export const WORDS = {
  "change": "Change this vessel from its card on the figure.",
  "aboutEdge": "About this vessel",
  "about": "About",
  "connections": "Connected vessels",
  "doppler": "Doppler here",
  "why": "Why this value?",
  "back": "Back",
  "compartment": "Compartment",
  "dirWarn": "Stagnant",
  "dirRev": "Reversed flow",
  "dirOk": "Physiological direction"
} as const;
export const EDGE_STATS = ["Pressure drop","Flow","Velocity","Diameter","Resistance","Recruitment","Healthy flow"] as const;
export const NODE_STATS = ["Pressure","Healthy","External pressure (Δ)","Transmural"] as const;
export const ABOUT_EDGE: Record<string, string> = {
  "PV_TRUNK": "Carries about 75% of hepatic blood flow (≈1.1 L/min). Normal Doppler velocity 15 to 40 cm/s, hepatopetal (the mean across the lumen is about 0.57 of that). The portal system has no valves: flow follows the pressure gradient.",
  "C1a": "The left gastric (coronary) vein feeds the esophageal submucosal plexus: the source of esophageal varices.",
  "C1b": "Esophageal varices drain to the azygos vein and SVC. Modeled wall stress follows ΔP · r / w (an educational index, not a measured stress).",
  "C2": "Short and posterior gastric veins connect the splenic vein to the fundus: the route of isolated gastric varices in splenic vein thrombosis.",
  "C3": "The recanalized paraumbilical vein runs from the left portal vein along the falciform ligament to the umbilicus (caput medusae, Cruveilhier–Baumgarten murmur).",
  "C4": "Superior rectal (portal) ↔ middle and inferior rectal (systemic) veins: anorectal varices, not hemorrhoids.",
  "C5": "Gastrorenal shunt: fundal varices → left inferior phrenic / adrenal → left renal vein. The target of BRTO.",
  "C6": "Spontaneous splenorenal shunt: large, can divert portal flow from the liver and cause hepatic encephalopathy.",
  "C7": "Retroperitoneal veins of Retzius connect mesenteric veins to lumbar and renal veins.",
  "C8": "Periportal (pericholedochal) collaterals bypass an occluded portal vein: cavernous transformation, which stays hepatopetal.",
  "C9": "The ascending lumbar–azygos route decompresses the IVC when IVC outflow resistance is high.",
  "TIPS": "A covered stent from a portal branch to a hepatic vein. Target portosystemic gradient <12 mmHg. Risks: hepatic encephalopathy, reduced hepatic perfusion, increased cardiac preload.",
  "CAUD": "The caudate lobe drains straight into the IVC through its own short veins, so it is spared (and hypertrophies) in Budd–Chiari syndrome.",
  "PRE_R": "Presinusoidal segment: portal venules in the portal tract. Resistance rises here in schistosomiasis and other non-cirrhotic portal hypertension.",
  "SIN_RR": "Sinusoids: normally low-resistance, fenestrated and compliant. In cirrhosis, collagen in the space of Disse, stellate-cell contraction and capillarization raise their resistance."
};
export const ORGAN_ABOUT: Record<string, { kicker: string; title: string; about: string; stats: readonly string[]; why: string }> = {
  "liver": {
    "kicker": "Organ",
    "title": "Liver",
    "about": "Blood crosses three resistances in series: portal venules (presinusoidal), sinusoids and central veins (postsinusoidal). Cirrhosis raises sinusoidal resistance; schistosomiasis raises it in the portal tracts; sinusoidal obstruction syndrome, in the central veins. The hepatic arterial buffer response offsets falls in portal flow.",
    "stats": [
      "Sinusoids (R)",
      "HVPG",
      "Hepatic perfusion",
      "Hepatic artery flow"
    ],
    "why": "hvpg"
  },
  "heart": {
    "kicker": "Organ",
    "title": "Right heart",
    "about": "The right atrium receives both venae cavae. Right atrial pressure (RAP) sets the downstream pressure of the whole venous system: right ventricular failure or tricuspid regurgitation raises every pressure upstream, including the FHVP, so the HVPG stays normal.",
    "stats": [
      "RAP",
      "Cardiac output",
      "MAP",
      "Heart rate"
    ],
    "why": "ra"
  },
  "varices": {
    "kicker": "Collateral bed",
    "title": "Esophageal varices",
    "about": "Submucosal veins of the lower esophagus fed by the left gastric (coronary) vein and draining to the azygos. Wall stress follows Laplace: σ = ΔP · r / w, so large thin-walled varices rupture.",
    "stats": [
      "Pressure",
      "Diameter",
      "Wall stress",
      "Grade"
    ],
    "why": "varix"
  },
  "gastric": {
    "kicker": "Collateral bed",
    "title": "Fundal varices",
    "about": "Fed by the short and posterior gastric veins, often draining through a gastrorenal shunt to the left renal vein. They bleed at lower pressures than esophageal varices; BRTO occludes the shunt.",
    "stats": [
      "Pressure",
      "Diameter",
      "Wall stress"
    ],
    "why": "varix"
  },
  "spleen": {
    "kicker": "Organ",
    "title": "Spleen",
    "about": "Portal hypertension causes congestive splenomegaly and platelet sequestration. Splenic vein thrombosis causes left-sided (sinistral) portal hypertension with fundal varices.",
    "stats": [
      "Length",
      "Platelets (illustrative)"
    ],
    "why": "spleen"
  },
  "abdomen": {
    "kicker": "Peritoneum",
    "title": "Abdomen & ascites",
    "about": "Ascites forms when filtration from the sinusoids and splanchnic capillaries exceeds lymph drainage (Starling). Sinusoidal pressure and albumin decide the balance; intra-abdominal pressure rises as it accumulates.",
    "stats": [
      "Ascites",
      "Formation",
      "IAP",
      "Hepatic lymph"
    ],
    "why": "ascites"
  }
};
