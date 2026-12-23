// The ascites talk's "Where the pressure is" slides (owner, 8 Dec 2026: "do it", "update the talk", on the recommendations in
// /mnt/project-files/ascites-talk-recs-8dec/RECS.md, and his card "Less often, not from sinusoids"). Four patients with a similar portal
// vein pressure, read at the lobule, the sinusoid and the whole figure, then side by side in a table: ascites follows the sinusoidal pressure.
// Laid into the copied deck after its fluid-balance slide (ascites.ts).
import type { CopiedDeck } from './types.ts';

type Slide = CopiedDeck['slides'][number];

export const WHERE_SLIDES: Slide[] = [
  {
    id: "where",
    terms: {
      "portal tracts": "lobule:triad",
      sinusoids: "lobule:sinusoid",
    },
    preset: "schisto",
    cam: "lobule",
    layers: ["lymph"],
    // the three readings down the path of the blood, the central vein's among them: it is what separates Budd–Chiari from cirrhosis
    reads: ["triad", "sin", "cv"],
    compare: [
      {
        label: "Portal vein thrombosis",
        short: "PVT",
        preset: "pvt-chronic",
        title: "In portal vein thrombosis (PVT) the block lies before the liver",
        line:
          "Upstream of the clot the portal vein is at {pv}, but the cavernoma brings blood to the lobule at near-normal " +
          "pressure. The sinusoids stay at {sin}, and no ascites forms.",
      },
      {
        label: "Schistosomiasis",
        short: "Schisto",
        own: true,
      },
      {
        label: "Cirrhosis",
        preset: "cirr-decomp",
        title: "In cirrhosis the resistance is in the sinusoids themselves",
        line:
          "The portal vein is at {pv}, and the sinusoids carry almost all of it, at {sin}. The liver leaks lymph faster " +
          "than the lymphatics drain it, and the ascites is {asc} even on diuretics.",
      },
      {
        label: "Budd–Chiari syndrome",
        short: "Budd–Chiari",
        preset: "budd-chiari",
        title: "In Budd–Chiari syndrome the block lies beyond the sinusoids",
        line:
          "The blocked hepatic veins hold the sinusoids at {sin}, close to the portal vein's {pv}. The congested liver " +
          "pours out lymph, and the ascites is {asc}.",
      },
    ],
    // the fluid balance card in place of the ladder, following each patient the buttons pick (Mohammad, 9 Dec 2026: "instead of the ladder, show the
    // fluid balance card we just built and change it with every disease process"); it prints the sinusoid's pressure, so the header keeps the portal vein and the ascites
    tool: {
      kind: "fluid",
      window: true,
      forces: true,
    },
    data: "tiles",
    tiles: ["pv", "sin", "asc"],
    key: ["sin"],
    kicker: "Where the pressure is",
    site: "presin",
    title: "Why is ascites uncommon in schistosomiasis?",
    line:
      "The portal vein is at {pv}, but the resistance lies in the portal tracts, before the " +
      "sinusoids. The sinusoids stay at {sin}, so the liver makes little extra lymph and no ascites forms.",
    notes:
      "The four buttons are four patients with a similar portal vein pressure. Press each in turn and read the lobule: the " +
      "pressure falls at a different point along the path of the blood in each. Ascites forms where the sinusoids" +
      " are under pressure, because the liver's lymph is made at the sinusoidal wall. Prehepatic and presinusoidal portal " +
      "hypertension cause ascites less often, and when ascites does occur in them the near-normal sinusoidal pressure" +
      " does not explain it, so another cause should be sought. About a quarter of patients with portal vein thrombosis without cirrhosis have ascites at diagnosis (29 " +
      "of 103; Spaander, Aliment Pharmacol Ther 2010), and about a fifth of patients with porto-sinusoidal vascular disorder " +
      "and signs of portal hypertension (117 of 587; Magaz, J Hepatol 2025). Porto-sinusoidal vascular disorder behaves like schistosomiasis " +
      "in the model.",
    ask: [
      "Schistosomiasis and cirrhosis can give the same portal vein pressure. Why is ascites far more common in cirrhosis?",
      "In schistosomiasis the resistance is before the sinusoids, which stay near normal pressure. In cirrhosis the " +
        "sinusoids carry the portal pressure and make more lymph than the lymphatics can drain.",
    ],
  },
  {
    id: "where-sin",
    terms: {
      "space of Disse": "sinusoid:disse",
      lymphatics: "sinusoid:lymph",
    },
    preset: "schisto",
    cam: "sinusoid",
    compare: [
      {
        label: "Schistosomiasis",
        short: "Schisto",
        own: true,
      },
      {
        label: "Cirrhosis",
        preset: "cirr-decomp",
        title: "In cirrhosis filtration exceeds lymphatic drainage",
        line:
          "At {sin} filtration into the space of Disse exceeds lymphatic drainage, and the rest weeps from the liver into " +
          "the peritoneal cavity.",
      },
    ],
    tool: {
      kind: "fluid",
      window: true,
      forces: true,
    },
    data: "tiles",
    tiles: ["sin", "asc"],
    key: ["sin"],
    kicker: "Where the pressure is",
    site: "presin",
    title: "What do the lymphatics do after a presinusoidal block?",
    line:
      "Downstream of the portal tract the sinusoid is at {sin}. Filtration into the space of Disse rises only a " +
      "little, and the lymphatics carry all of it.",
    notes:
      "The card's lymph gauge sets the lymph the liver and the gut make against what the lymphatics can carry. In the" +
      " model a healthy liver makes about 0.5 mL/min of lymph, the liver in schistosomiasis about 2 and the " +
      "decompensated cirrhotic liver about 3.7; only in cirrhosis do the liver and the gut together pass the " +
      "lymphatics' capacity. The gut's capillaries are exposed to the portal pressure in both patients, but their continuous " +
      "wall holds protein back (the next section).",
    ask: [
      "The lymph gauge reads well under capacity in schistosomiasis. What would have to rise for ascites to form?",
      "The sinusoidal pressure, which drives the liver's lymph; the portal pressure upstream of the block does not reach the sinusoids.",
    ],
  },
  {
    id: "where-fig",
    preset: "cirr-decomp",
    cam: "fit",
    glow: ["liver"],
    mark: {
      organ: "ascites",
      label: "Ascites {asc}",
    },
    data: "tiles",
    tiles: ["pv", "sin", "asc"],
    key: ["asc"],
    kicker: "Where the pressure is",
    site: "sin",
    title: "Which of the two patients develops ascites?",
    line:
      "Both patients have a high portal vein pressure. Only the cirrhotic liver, its sinusoids at {sin}, makes more " +
      "lymph than the lymphatics carry, and the ascites is {asc}.",
    notes:
      "Left, the schistosomiasis patient of the lobule slide; right, decompensated cirrhosis on diuretics. No " +
      "ascites despite varices and a large spleen points to resistance before the sinusoids: a portal vein clot, schistosomiasis or " +
      "porto-sinusoidal vascular disorder. Those patients can still develop ascites, less often, and when they do the search " +
      "should include another cause as well.",
    ask: [
      "Varices, a 17 cm spleen, normal liver tests and no ascites. Where is the resistance likely to be?",
      "Before the sinusoids: a portal vein clot, schistosomiasis or porto-sinusoidal vascular disorder. Doppler ultrasound or CT first.",
    ],
  },
  {
    id: "ladder",
    visual: "table",
    cols: ["pv", "sin", "asc"],
    asc: false,
    note: "Where the resistance is",
    rowHead: "Site of the block",
    of: [
      {
        preset: "healthy",
        kicker: "Reference",
        title: "Healthy",
        note: "No added resistance",
        ref: true,
      },
      {
        preset: "pvt-chronic",
        kicker: "Prehepatic",
        title: "Portal vein thrombosis",
        note: "Clot in the portal vein; sinusoids near normal",
      },
      {
        id: "where",
        kicker: "Presinusoidal",
        title: "Schistosomiasis",
        note: "Portal venules; sinusoids near normal",
      },
      {
        id: "where-fig",
        kicker: "Sinusoidal",
        title: "Decompensated cirrhosis",
        note: "In the sinusoids; they carry the portal pressure",
      },
      {
        preset: "budd-chiari",
        kicker: "Posthepatic",
        title: "Budd–Chiari syndrome",
        note: "Hepatic veins; sinusoids congested",
      },
    ],
    kicker: "Where the pressure is",
    title: "Where along the path of the blood does ascites form?",
    line:
      "The portal vein pressure is high in every patient below the first row. Only a block in or beyond the sinusoids" +
      " raises the sinusoidal pressure, and in the model only those patients develop ascites.",
    notes:
      "Read down the rows as the blood flows: before the liver, at the portal tract, in the sinusoids, beyond the " +
      "central vein. The wedged hepatic venous pressure reflects the sinusoids, which is why the HVPG is normal in " +
      "the first three rows. Prehepatic and presinusoidal portal hypertension cause ascites less often, and not through" +
      " the sinusoids; when they do, ascites at diagnosis predicts a worse long-term survival in portal vein " +
      "thrombosis without cirrhosis (Spaander 2010).",
    ask: [
      "Which two sites of resistance raise the sinusoidal pressure?",
      "In the sinusoids (cirrhosis) and beyond them (Budd–Chiari syndrome, right heart failure).",
    ],
  },
];
