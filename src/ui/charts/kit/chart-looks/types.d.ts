// Shapes of the chart looks written in code (dsl.js makes them, resolve.js reads them). Types only.

/** A value in a look entry: plain, or a node dsl.js makes; an array is a list of values (a dash list). */
export type Val = string | number | boolean | null | Val[] | Node;
export type Node =
  | { k: 'tok'; n: string } | { k: 'param'; n: string; ink: boolean } | { k: 'mix'; space: string; a: Val; pct?: number; b: Val; pctB?: number }
  | { k: 'px'; n: number } | { k: 'em'; n: number } | { k: 'own'; n: number } | { k: 'svk'; x: Val } | { k: 'scale'; name: string; m: number }
  | { k: 'fn'; f: 'max' | 'min' | 'clamp'; a: Val[] } | { k: 'ease'; kind: 'flip' | 'small' | 'surface' | number; curve?: string; delay: number };
/** What an entry writes: a prop name → its value; `font` is [weight, size], `halo` and `ease` are objects of values (null turns one off). */
export type Props = Record<string, Val | Record<string, Val | undefined> | undefined>;
/** A look entry: its base props and the rows ([condition, props]) that apply when every condition holds (a later row wins). `state` names the attributes read. */
export type Entry = { state?: Record<string, string>; base?: Props; when?: object[][] };
/** One `when` row, as resolveProps reads it. */
export type Row = [Record<string, unknown>, Props];
/** What a chart is drawn in (resolve.js makeCtx). */
export type Ctx = {
  theme: string; dark: boolean; palette: string; view: string; motion: string; host: string; layout: string; in: string; boxW: number;
  scale: Record<string, number>; svk: number; fit: number; dk: number; lad: number; hostPx: number; sig: string;
};
/** What a chart hands over to makeCtx. */
export type Local = { view?: string; host?: string; layout?: string; in?: string; boxW?: number; scale?: Record<string, number>; svk?: number; fit?: number; dk?: number;
  lad?: number; px?: number };
