// A ladder cell's fit (2D presenter-question.js fitChart), split into its read and its write so the six cells can all read before any writes (LaddersCard.tsx fitTogether).
import { chartScale } from '../profile/model.ts';

/** 2D presenter-question.js fitChart: the cell's chart is the data card's instrument drawn once at its own size and scaled down as one piece to the room the cell has
 *  (`--lad-k`, never above 1), its words never under 12 px on the screen (`--lad-s`). */
export function fitLadderChart(cc: HTMLElement): number | null {
  const r = readLadderFit(cc);
  return r ? writeLadderFit(cc, r) : null;
}
/** What a cell's fit finds, read and not yet written: the scale and the type to give it (null: nothing to fit). */
export function readLadderFit(cc: HTMLElement): { ks: string; ss: string; s: number } | null {
  const p = cc.firstElementChild as HTMLElement | null;
  if (!p) return null;
  const s0 = parseFloat(cc.style.getPropertyValue('--lad-s')) || 1, W = cc.clientWidth, w0 = p.offsetWidth, f0 = (parseFloat(getComputedStyle(p).fontSize) || 0) / s0;
  if (!(W > 0 && w0 > 0 && f0 > 0)) return null;
  const { k, s } = chartScale(W, w0, f0);
  return { ks: k.toFixed(4), ss: s.toFixed(4), s: +s.toFixed(4) };
}
/** Writes what `readLadderFit` found onto the cell's holder and gives the type's scale the cell draws its chart at. */
export function writeLadderFit(cc: HTMLElement, r: { ks: string; ss: string; s: number }): number {
  if (cc.style.getPropertyValue('--lad-k') !== r.ks) cc.style.setProperty('--lad-k', r.ks);
  if (cc.style.getPropertyValue('--lad-s') !== r.ss) cc.style.setProperty('--lad-s', r.ss);
  return r.s;
}

