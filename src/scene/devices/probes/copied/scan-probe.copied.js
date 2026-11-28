// Copied from the 2D app at b3058ef3 (stage-scan.js, styles/tokens.css). Kept here since 28 Nov 2026: edit this file directly.
// The FibroScan probe (screen furniture in 2D, in a 220 x 96 px frame whose tip is TIP): its shapes (x, y, width, height, radius), the shear wave's arc and pace, the turn at each organ and where on the organ's box
// the tip stands (the fractions of the box from its left and its top), and the two map colours.
export const SCAN = {
  EDGE: 8, TIP: [66, 48], SPAN: 150, EVERY: 1 / 3, N: 12, HALF: 0.5, GAP: 6,
  BODY: [-10,35,68,26,11], PAD: [54,39,10,18,3], SCREEN: [-3,39.5,54,17,4], CABLE: 'M-26 48 C-18 48 -14 48 -8 48',
  AT: { liver: [0.13, 0.09], spleen: [0.8, 0.16] },
  TURN: { liver: 45, spleen: 180 - 45 },
  SPEED: { base: 35, ref: 5, lo: 4, hi: 40, pow: 1.3, dflt: 5 },
  COLOUR: { liver: '#f0924a', spleen: '#b474f4' },
};
