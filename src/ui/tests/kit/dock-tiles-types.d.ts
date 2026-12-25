// What the dock's tiles (dock-tiles.js) read of the engine's metrics, and what one tile is. Types only.
export type TileMetrics = {
  hvpg: number; ppg: number; pv: number; rpp: number; pvFlow: number; pvFlowMean?: number; pvVel: number; pvVelMean?: number;
  liverPerfPct: number; shuntFraction: number; varix: { d: number; present: boolean; redWale: boolean; grade: { label: string }; ratioMean?: number; ratioShown?: number };
  ascites: { volume: number; grade: number }; spleen: { length: number };
};
/** One tile. `m` may be left out only for the tiles whose rating and words are the value's own (pressures, shunt, spleen). */
export type DockTile = {
  id: string; group: string; k: string; ks?: string; u: string; ux?: string; d: number; title?: string; why: string; pane?: string; hideKey?: string;
  scale: number[]; ticks: number[]; measured?: () => { fhvp: number; whvp: number; hvpg: number } | null;
  v(m: TileMetrics): number; st(v: number, m?: TileMetrics): string; s(v: number, m?: TileMetrics): string; ss?(v: number, m?: TileMetrics): string;
};
