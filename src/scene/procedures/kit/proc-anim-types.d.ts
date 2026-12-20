export type ProcFrame = {
  u: number; balloon: number; column: number; opacity: number; step: number; shot: string; needle: number; wire: number; flash: number; aim: number;
  tgt: number; fan: number; read: number; coil?: number; fade?: number; plug?: number;
};
/** The route's stretches as u (stage.cathStops), each [u0, u1]. */
export type ProcStops = Record<string, number[]>;
export interface ProcCatheter {
  route: string; u: number; needle: number; wire: number; flash: number; coil: number; balloon: number; balloonSpan: string | undefined; column: number; columnColor: string;
  aim: number; tgt: number; fan: number; read: number; fade: number; ring: string | null; clock: number; opacity: number; labels: object[]; keep: boolean; follow: string | false;
}
/** The stage a procedure plays on (the scene's api). */
export interface ProcStage {
  setCatheter(c: ProcCatheter | null): void;
  cathStops?(): ProcStops | null;
  cathFocus(shot: string, ms: number, opt: object): boolean;
  gliding?(): boolean;
  cathForget?(): void;
}
export interface PlayOpts {
  stepped?: boolean; to?: number; apply?: (() => void) | null; unapply?: (() => void) | null;
  onFrame?: ((f: ProcFrame, t: number) => void) | null; onStep?: ((step: number) => void) | null;
  onMark?: ((mark: object | false | null, names: string[] | null, marks?: object[]) => void) | null;
  onEnd?: ((end: { done: boolean; rewound: boolean }) => void) | null; read?: (() => object) | null;
  hold?: boolean; onHold?: (() => void) | null; from?: number; park?: boolean; quiet?: boolean;
}
