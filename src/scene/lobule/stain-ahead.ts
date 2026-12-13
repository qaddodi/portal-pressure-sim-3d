// The other stains' pictures, painted ahead (Mohammad, 5 Dec 2026: "why do the stains take a long time to load?" ... "do 1 and 3"). A stain switch repaints the whole tissue picture (and the strands'
// stain half) in the worker, so the click waited for it. Once the Lobule has been still a moment, the worker paints the stains not shown, one at a time, and the lobule keeps the finished
// pictures here; a click then takes the one it needs and only has to send it to the GPU and fade it in. Painting ahead changes no picture: the same worker paints the same ask.
// What is kept is bounded (a phone keeps two), dropped whole when the state it was painted for moves on (a slider, a look) and when the rasters are let go. Pure bookkeeping: no browser needed.
import { STAIN_KINDS, stainSuffix, type StainKind } from './trichrome.ts';
import type { PlatePic } from './plate-client.ts';

/** A finished picture kept for a stain: the tissue, and the strands when their stain half had to change for it (each with its lower levels, plate-client.ts PlatePic). Closed when dropped. */
export interface AheadEntry<B extends { close(): void } = PlatePic> {
  key: string; stain: StainKind | null; bmp: B; strands: B | null; ms: number;
}

/** The most stains kept ahead: a phone two (each is a 2048 px tissue picture and, for a stain the strands do not wear yet, a 4096 x 2048 strands picture, about 50 MB held), anything else all three;
 *  a device that says it has 2 GB or less of memory keeps one. */
export const aheadCap = (phone: boolean, memoryGb?: number): number => (memoryGb !== undefined && memoryGb <= 2 ? 1 : phone ? 2 : STAIN_KINDS.length);

/** The stains to paint ahead, most likely next first: the ones after the stain shown in the pill's order (H&E, Trichrome, Reticulin) and round,
 *  never the one shown. With no stain shown (Gross), all in order. */
export function stainsAhead(shown: StainKind | null, cap: number): StainKind[] {
  const i = shown ? STAIN_KINDS.indexOf(shown) : -1;
  const order = shown ? [...STAIN_KINDS.slice(i + 1), ...STAIN_KINDS.slice(0, i)] : [...STAIN_KINDS];
  return order.slice(0, Math.max(0, cap));
}

/** What a kept picture was painted for, with nothing of the page's own state in it: the tissue's state and look (plateKey), zones, the stain (none: the Gross),
 *  and the stain the strands were painted in. */
export const aheadKey = (base: string, zones: boolean, stain: StainKind | null, strandWant: StainKind): string => `${aheadBase(base, zones)}|${stainSuffix(stain)}|w${stainSuffix(strandWant)}`;
/** The part of a key that says which tissue state it is for (the plate key and zones), so a state that moved on is told from a stain that changed. */
export const aheadBase = (base: string, zones: boolean): string => `${base}|${zones ? 'z' : ''}`;

export class StainAhead<B extends { close(): void } = PlatePic> {
  private readonly kept = new Map<string, AheadEntry<B>>();
  get size(): number { return this.kept.size; }
  has(key: string): boolean { return this.kept.has(key); }
  /** Whether the picture kept for a key carries the strands (a stain whose strands were not asked for cannot take them later). */
  hasStrands(key: string): boolean { return !!this.kept.get(key)?.strands; }
  keys(): string[] { return [...this.kept.keys()]; }
  /** Keeps a finished picture; one already kept for the key is closed in its place. */
  put(e: AheadEntry<B>): void { const was = this.kept.get(e.key); if (was) this.close(was); this.kept.set(e.key, e); }
  /** Hands over the picture for a key (the caller now owns it and closes it), or null. */
  take(key: string): AheadEntry<B> | null { const e = this.kept.get(key) ?? null; if (e) this.kept.delete(key); return e; }
  /** Closes every picture not painted for one of these tissue states (their `base`, aheadBase; the state shown and the next slide's): the state moved on, and a stale picture is never laid in. */
  dropStale(...bases: string[]): number {
    let n = 0;
    for (const [k, e] of this.kept) if (!bases.some((b) => k.startsWith(`${b}|`))) { this.close(e); this.kept.delete(k); n++; }
    return n;
  }
  /** Closes every picture, and the oldest beyond `cap`. */
  trim(cap: number): void { for (const [k, e] of this.kept) { if (this.kept.size <= cap) break; this.close(e); this.kept.delete(k); } }
  clear(): void { for (const e of this.kept.values()) this.close(e); this.kept.clear(); }
  private close(e: AheadEntry<B>): void { e.bmp.close(); e.strands?.close(); }
}
