export interface StreamItem { key: string; s0: number; sj: number; m?: boolean; down?: unknown; up?: unknown }
export interface StreamChain {
  par: (string | number)[]; root: (string | number)[]; A: number[]; B: number[]; w: number[]; ef: number[]; et: number[]; easing: boolean;
  step: (items: StreamItem[], shareW?: number, shareB?: number) => StreamChain;
}
