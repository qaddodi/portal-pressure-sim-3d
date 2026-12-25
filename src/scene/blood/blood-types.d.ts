// The shapes blood.js works on. The stream chain's keys and speeds are numbers, as chain.ts hands them in.
import type { StreamChain, StreamItem } from './stream-types';

/** One vessel's stream once advanceStream has set it up; a caller's own starts with any part of it. */
export interface BloodStream {
  D: number; vd: number; vSlow: number; vFast: number; hold: number; settle: number; vm: number; v: number; vOld: number; stasis: number; drift: number; sgn: number; seed?: number;
}
export interface AdvanceOpts { phasic?: boolean; speed?: number; large?: boolean; still?: boolean; rev?: boolean; tau?: number; dt?: number }

export interface FlowEdge { id: string; kind: string; from: string; to: string; zone?: string; tone?: string }
export interface FlowNode { id: string }
/** Numbers read and written by index. */
export type Nums = number[] | Float32Array | Int8Array;
export interface OriginEnds { slosh: ArrayLike<number>; down: Nums; pe: Nums; len?: ArrayLike<number> }
export interface OxyResult { node: Nums; edge: Nums; far?: Nums; ramp: Nums }
export interface OxyMemo { Q: ArrayLike<number> | null; node: number[]; edge: number[]; far: number[]; ramp: number[] }
export interface OxyFrame { Q: ArrayLike<number>; Qf?: ArrayLike<number> | null; P: ArrayLike<number>; Pf?: ArrayLike<number> | null }

export interface ChainItem extends Pick<StreamItem, 's0' | 'sj'> {
  key: number; m: number; q: number; up: string; down: string; upPt: readonly [number, number]; downPt: readonly [number, number];
}
export interface LinkChain extends Pick<StreamChain, 'A' | 'B' | 'w' | 'ef' | 'et' | 'easing'> {
  par: number[]; root: number[];
  step: (items: ChainItem[], shareW?: number, shareB?: number) => LinkChain;
}
