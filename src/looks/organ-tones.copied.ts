// Copied from styles/tokens.css and styles/app*.css of qaddodi/portal-pressure-simulator at b3058ef392. Kept here since 28 Nov 2026: edit this file directly.
export type Rgba = readonly [number, number, number, number];
export interface OrganTones2D { tones: Record<'liver' | 'stomach' | 'eso' | 'spleen' | 'kidney' | 'gut' | 'heart' | 'ra', readonly [string, string, string]>; light: Rgba; dark: Rgba; volShade: Rgba; gutA: number; /** the soft AO seat (.org-ao: --og-ao, its stroke's width) */ ao: Rgba; aoW: number; /** #ogVol: centre, radius, --light-ink with the first stop's opacity, where the light ends and the shade starts, the shade's opacity */ vol: { cx: number; cy: number; r: number; light: Rgba; lightEnd: number; shadeStart: number; shadeA: number }; /** the inner shade's three strokes' opacities, the rim light's, and the right atrium's own */ shade: readonly [number, number, number]; rim: number; raShade: number; raRim: number; /** the liver's capsule sheen (#lvSheen): its ellipses (cx, cy, rx, ry, turn, turn about x, y; the figure's units) and its stops */ gloss: { ellipses: readonly (readonly number[])[]; stops: readonly { off: number; a: number }[] }; /** the organ layer's opacity (#organs > .organ) */ layer: number; /** the kidney's own (.organ-kidney-l) */ kidney: number }
export const ORGAN_TONES_2D: Record<'light' | 'soft' | 'dark' | 'navy' | 'black', OrganTones2D> = {
 "light": {
  "tones": {
   "liver": [
    "#E3B8A7",
    "#C6826D",
    "#97513E"
   ],
   "stomach": [
    "#EDCEC2",
    "#D9A08C",
    "#A46854"
   ],
   "eso": [
    "#EAC7B8",
    "#D59C88",
    "#A16B5B"
   ],
   "spleen": [
    "#D2B2C7",
    "#A57695",
    "#754B67"
   ],
   "kidney": [
    "#D9A4BC",
    "#A55E85",
    "#6A3154"
   ],
   "gut": [
    "#F4CFC1",
    "#E5A893",
    "#AF745E"
   ],
   "heart": [
    "#E9ACA1",
    "#CA7768",
    "#94483D"
   ],
   "ra": [
    "#E1998F",
    "#C06456",
    "#893C33"
   ]
  },
  "light": [
   255,
   255,
   255,
   0.55
  ],
  "dark": [
   60,
   22,
   18,
   0.26
  ],
  "volShade": [
   42,
   20,
   16,
   1
  ],
  "gutA": 0.66,
  "ao": [
   70,
   40,
   30,
   0.09
  ],
  "aoW": 9,
  "vol": {
   "cx": 0.34,
   "cy": 0.26,
   "r": 0.92,
   "light": [
    255,
    255,
    255,
    0.22
   ],
   "lightEnd": 0.5,
   "shadeStart": 0.8,
   "shadeA": 0.17
  },
  "shade": [
   0.09,
   0.15,
   0.24
  ],
  "rim": 0.58,
  "raShade": 0.05,
  "raRim": 0.2,
  "gloss": {
   "ellipses": [
    [
     468,
     236,
     118,
     34,
     -6,
     468,
     236
    ],
    [
     752,
     262,
     66,
     16,
     22,
     752,
     262
    ]
   ],
   "stops": [
    {
     "off": 0,
     "a": 0.85
    },
    {
     "off": 0.55,
     "a": 0.28
    },
    {
     "off": 1,
     "a": 0
    }
   ]
  },
  "layer": 0.55,
  "kidney": 0.85
 },
 "soft": {
  "tones": {
   "liver": [
    "#BB7C61",
    "#9E5331",
    "#6B3115"
   ],
   "stomach": [
    "#B38068",
    "#96583B",
    "#65351D"
   ],
   "eso": [
    "#B38068",
    "#96583B",
    "#65351D"
   ],
   "spleen": [
    "#AA7E9B",
    "#8C557A",
    "#5D3350"
   ],
   "kidney": [
    "#B37996",
    "#964F75",
    "#642F4C"
   ],
   "gut": [
    "#CFAE9F",
    "#B58873",
    "#825844"
   ],
   "heart": [
    "#B78373",
    "#985C49",
    "#66392B"
   ],
   "ra": [
    "#BA8272",
    "#9A5A49",
    "#68372A"
   ]
  },
  "light": [
   255,
   255,
   255,
   0.55
  ],
  "dark": [
   60,
   22,
   18,
   0.22
  ],
  "volShade": [
   42,
   20,
   16,
   1
  ],
  "gutA": 0.7,
  "ao": [
   70,
   40,
   30,
   0.09
  ],
  "aoW": 9,
  "vol": {
   "cx": 0.34,
   "cy": 0.26,
   "r": 0.92,
   "light": [
    255,
    255,
    255,
    0.22
   ],
   "lightEnd": 0.5,
   "shadeStart": 0.8,
   "shadeA": 0.17
  },
  "shade": [
   0.09,
   0.15,
   0.24
  ],
  "rim": 0.58,
  "raShade": 0.05,
  "raRim": 0.2,
  "gloss": {
   "ellipses": [
    [
     468,
     236,
     118,
     34,
     -6,
     468,
     236
    ],
    [
     752,
     262,
     66,
     16,
     22,
     752,
     262
    ]
   ],
   "stops": [
    {
     "off": 0,
     "a": 0.85
    },
    {
     "off": 0.55,
     "a": 0.28
    },
    {
     "off": 1,
     "a": 0
    }
   ]
  },
  "layer": 0.72,
  "kidney": 0.88
 },
 "dark": {
  "tones": {
   "liver": [
    "#885B4C",
    "#6F3425",
    "#C1998B"
   ],
   "stomach": [
    "#907065",
    "#825040",
    "#CBAFA4"
   ],
   "eso": [
    "#8D6A5C",
    "#7E4D3D",
    "#C7A89B"
   ],
   "spleen": [
    "#76576E",
    "#522C48",
    "#B094A8"
   ],
   "kidney": [
    "#7D4864",
    "#50133B",
    "#B5869E"
   ],
   "gut": [
    "#967164",
    "#8C5847",
    "#D1B1A4"
   ],
   "heart": [
    "#8D4F47",
    "#712820",
    "#C58E86"
   ],
   "ra": [
    "#853C37",
    "#67130F",
    "#BD7C75"
   ]
  },
  "light": [
   255,
   238,
   226,
   0.14
  ],
  "dark": [
   24,
   10,
   6,
   0.35
  ],
  "volShade": [
   42,
   20,
   16,
   1
  ],
  "gutA": 0.55,
  "ao": [
   10,
   4,
   2,
   0.3
  ],
  "aoW": 9,
  "vol": {
   "cx": 0.34,
   "cy": 0.26,
   "r": 0.92,
   "light": [
    255,
    255,
    255,
    0.22
   ],
   "lightEnd": 0.5,
   "shadeStart": 0.8,
   "shadeA": 0.17
  },
  "shade": [
   0.09,
   0.15,
   0.24
  ],
  "rim": 0.58,
  "raShade": 0.05,
  "raRim": 0.2,
  "gloss": {
   "ellipses": [
    [
     468,
     236,
     118,
     34,
     -6,
     468,
     236
    ],
    [
     752,
     262,
     66,
     16,
     22,
     752,
     262
    ]
   ],
   "stops": [
    {
     "off": 0,
     "a": 0.14
    },
    {
     "off": 0.55,
     "a": 0.04
    },
    {
     "off": 1,
     "a": 0
    }
   ]
  },
  "layer": 0.55,
  "kidney": 0.85
 },
 "navy": {
  "tones": {
   "liver": [
    "#85514F",
    "#5A3440",
    "#C48A86"
   ],
   "stomach": [
    "#82585F",
    "#573846",
    "#C09098"
   ],
   "eso": [
    "#7A5559",
    "#523544",
    "#B88A90"
   ],
   "spleen": [
    "#6E4F78",
    "#483456",
    "#A98BB6"
   ],
   "kidney": [
    "#7A4766",
    "#4E2C46",
    "#D9B3CC"
   ],
   "gut": [
    "#7F5B62",
    "#563E4A",
    "#BA989C"
   ],
   "heart": [
    "#8E4A52",
    "#5E2E3C",
    "#CE8C92"
   ],
   "ra": [
    "#964650",
    "#632B3A",
    "#D48F96"
   ]
  },
  "light": [
   255,
   235,
   225,
   0.14
  ],
  "dark": [
   0,
   0,
   0,
   0.35
  ],
  "volShade": [
   42,
   20,
   16,
   1
  ],
  "gutA": 0.55,
  "ao": [
   0,
   0,
   0,
   0.3
  ],
  "aoW": 9,
  "vol": {
   "cx": 0.34,
   "cy": 0.26,
   "r": 0.92,
   "light": [
    255,
    255,
    255,
    0.22
   ],
   "lightEnd": 0.5,
   "shadeStart": 0.8,
   "shadeA": 0.17
  },
  "shade": [
   0.09,
   0.15,
   0.24
  ],
  "rim": 0.58,
  "raShade": 0.05,
  "raRim": 0.2,
  "gloss": {
   "ellipses": [
    [
     468,
     236,
     118,
     34,
     -6,
     468,
     236
    ],
    [
     752,
     262,
     66,
     16,
     22,
     752,
     262
    ]
   ],
   "stops": [
    {
     "off": 0,
     "a": 0.14
    },
    {
     "off": 0.55,
     "a": 0.04
    },
    {
     "off": 1,
     "a": 0
    }
   ]
  },
  "layer": 0.55,
  "kidney": 0.85
 },
 "black": {
  "tones": {
   "liver": [
    "#885B4C",
    "#6F3425",
    "#C1998B"
   ],
   "stomach": [
    "#907065",
    "#825040",
    "#CBAFA4"
   ],
   "eso": [
    "#8D6A5C",
    "#7E4D3D",
    "#C7A89B"
   ],
   "spleen": [
    "#76576E",
    "#522C48",
    "#B094A8"
   ],
   "kidney": [
    "#7D4864",
    "#50133B",
    "#B5869E"
   ],
   "gut": [
    "#967164",
    "#8C5847",
    "#D1B1A4"
   ],
   "heart": [
    "#8D4F47",
    "#712820",
    "#C58E86"
   ],
   "ra": [
    "#853C37",
    "#67130F",
    "#BD7C75"
   ]
  },
  "light": [
   255,
   238,
   226,
   0.14
  ],
  "dark": [
   24,
   10,
   6,
   0.35
  ],
  "volShade": [
   42,
   20,
   16,
   1
  ],
  "gutA": 0.55,
  "ao": [
   10,
   4,
   2,
   0.3
  ],
  "aoW": 9,
  "vol": {
   "cx": 0.34,
   "cy": 0.26,
   "r": 0.92,
   "light": [
    255,
    255,
    255,
    0.22
   ],
   "lightEnd": 0.5,
   "shadeStart": 0.8,
   "shadeA": 0.17
  },
  "shade": [
   0.09,
   0.15,
   0.24
  ],
  "rim": 0.58,
  "raShade": 0.05,
  "raRim": 0.2,
  "gloss": {
   "ellipses": [
    [
     468,
     236,
     118,
     34,
     -6,
     468,
     236
    ],
    [
     752,
     262,
     66,
     16,
     22,
     752,
     262
    ]
   ],
   "stops": [
    {
     "off": 0,
     "a": 0.14
    },
    {
     "off": 0.55,
     "a": 0.04
    },
    {
     "off": 1,
     "a": 0
    }
   ]
  },
  "layer": 0.55,
  "kidney": 0.85
 }
};
