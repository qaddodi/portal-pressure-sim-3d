// What the page itself says about a card's size after it showed: every frame the audit reads each standing card's drawn height, and a card that is
// not the height it first showed at (same screen size, not tucked)
// is a finding. This is the real card in the real page, so it also sees what the box lock cannot: a plan that hands a landed card a new height, a card swapped for another of its slot, a glide.
// Pure (no page): the audit passes in what it read; tests/card-life.test.ts drives it.
import type { AuditFinding } from '../debug/audit/judge.ts';

/** One standing card as read in one frame. `el` is its identity (the element), `phase` its data-phase, `vp` the screen it stands on (a real resize is not a change). */
export interface CardRead { el: unknown; card: string; slot: string; phase: string; h: number; vp: string; tucked: boolean;
  /** where the page stood when it was read: the other cards' heights and this card's own style, for a finding to name */ note?: string }
export interface Change { card: string; slot: string; from: number; to: number; note: string }
interface Seen { h: number; vp: string }
export interface Life { seen: Map<unknown, Seen>; log: Change[] }

/** A change of a pixel or less is a rounding of the page's measure, not a size change. */
export const TOLERANCE = 1;

export const newLife = (): Life => ({ seen: new Map(), log: [] });

/** Take one frame's reads. A card is first seen when it is `in` and not tucked; from then on its height may not change while its screen stays the same. */
export function stepLife(l: Life, reads: readonly CardRead[]): void {
  const alive = new Set<unknown>();
  for (const r of reads) {
    alive.add(r.el);
    if (r.phase !== 'in' || r.tucked || !(r.h > 0)) { if (l.seen.has(r.el) && (r.tucked || r.phase === 'out')) l.seen.delete(r.el); continue; }
    const s = l.seen.get(r.el);
    if (!s || s.vp !== r.vp) { l.seen.set(r.el, { h: r.h, vp: r.vp }); continue; }
    if (Math.abs(r.h - s.h) > TOLERANCE) { l.log.push({ card: r.card, slot: r.slot, from: s.h, to: r.h, note: r.note ?? '' }); s.h = r.h; }
  }
  for (const e of [...l.seen.keys()]) if (!alive.has(e)) l.seen.delete(e);
}

export const clearLife = (l: Life): void => { l.log = []; };

export const lifeFindings = (l: Life): AuditFinding[] => l.log.map((c) => ({
  kind: 'card-size-changed', sev: 'fail' as const,
  what: `the ${c.card} card (${c.slot}) changed size on screen, ${c.from} px to ${c.to} px (a card lands at its final size and keeps it until the screen changes)`,
  where: `${c.card}/${c.slot} ${c.note}`.trim(),
}));
