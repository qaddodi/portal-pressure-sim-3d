// The stain pill's tiles (owner, 2 Dec 2026: "Stain switcher: A", docs/approved/stain-pill.md): a tiny micrograph of each stain before its word, drawn in the stain's own hexes.
// The colours are the figure's (trichrome.ts TRI_HEX, HNE_HEX, RET_HEX): copied here as plain strings so the shell does not import the scene's stain module, and held to them by
// tests/stain-pill.test.ts, one source. Gross has no stain and no hex in the figure yet: the tan is the mock's own (mocks/stain-switcher/render.py), a placeholder.
export type TileShape =
  | { k: 'rect'; fill: string; o?: number }
  | { k: 'circle'; x: number; y: number; r: number; fill: string; o?: number }
  | { k: 'poly'; pts: string; fill: string }
  | { k: 'line'; x1: number; y1: number; x2: number; y2: number; stroke: string; w: number }
  | { k: 'ring'; x: number; y: number; r: number; stroke: string; w: number };

const circles = (pts: readonly (readonly [number, number])[], r: number, fill: string): TileShape[] => pts.map(([x, y]) => ({ k: 'circle', x, y, r, fill }));

export const TILE_HEX = {
  gross: '#B9806B', grossLight: '#C48E78', grossDark: '#AB725D',
  hneCyto: '#EFA3C0', hneCyto3: '#E58DB1', hneNucleus: '#4A2C7A',
  triCyto: '#D27C90', triCyto3: '#B44E68', triCollagen: '#4F7DB8', triDense: '#28508F', triNucleus: '#2C2850',
  retCyto: '#EBB4C8', retLumen: '#FAF0F3', retFibre: '#14110F',
} as const;
const H = TILE_HEX;

/** Each stain's tile on a 100 x 100 square (drawn by StainPill.tsx, clipped to a rounded square by the stylesheet). */
export const TILES: Record<'gross' | 'hne' | 'trichrome' | 'reticulin', readonly TileShape[]> = {
  gross: [{ k: 'rect', fill: H.gross }, { k: 'circle', x: 28, y: 30, r: 26, fill: H.grossLight }, { k: 'circle', x: 74, y: 62, r: 30, fill: H.grossDark },
    { k: 'circle', x: 40, y: 82, r: 22, fill: H.grossLight }, { k: 'circle', x: 80, y: 18, r: 18, fill: H.gross }],
  hne: [{ k: 'rect', fill: H.hneCyto }, { k: 'circle', x: 50, y: 50, r: 40, fill: H.hneCyto3, o: 0.5 },
    ...circles([[24, 28], [62, 22], [80, 56], [42, 60], [22, 78], [68, 84]], 8.5, H.hneNucleus)],
  trichrome: [{ k: 'rect', fill: H.triCyto }, { k: 'circle', x: 50, y: 50, r: 38, fill: H.triCyto3, o: 0.5 },
    { k: 'poly', pts: '-5,66 60,-5 105,-5 105,18 32,105 -5,105', fill: H.triCollagen }, { k: 'poly', pts: '-5,76 52,10 70,10 -5,96', fill: H.triDense },
    ...circles([[78, 48], [62, 72], [86, 80], [26, 20]], 7.5, H.triNucleus)],
  reticulin: [{ k: 'rect', fill: H.retCyto },
    { k: 'line', x1: -5, y1: 25, x2: 105, y2: 35, stroke: H.retFibre, w: 4.5 }, { k: 'line', x1: -5, y1: 62, x2: 105, y2: 52, stroke: H.retFibre, w: 4.5 },
    { k: 'line', x1: 30, y1: -5, x2: 40, y2: 105, stroke: H.retFibre, w: 4.5 }, { k: 'line', x1: 72, y1: -5, x2: 66, y2: 105, stroke: H.retFibre, w: 4.5 },
    { k: 'circle', x: 50, y: 44, r: 12, fill: H.retLumen }, { k: 'ring', x: 50, y: 44, r: 12, stroke: H.retFibre, w: 4.5 }],
};
