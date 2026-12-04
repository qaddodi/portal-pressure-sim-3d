// A slide card's header (its title and readings row, .pz-dh) starts on its pressure monitor's y axis, never left of it (Mohammad, 4 Dec 2026, pick "At the axis line";
// docs/approved/monitor-y-axis.md). The monitor (tests/ir/Monitor.tsx) calls it with its drawn box; the Tests pane's own head is not touched (slide false).
import { useLayoutEffect, type RefObject } from 'react';
import { headPad } from '../tests/ir/monitor.ts';
import { readBox, readMetric, readStyle } from '../layout-snap.ts';

export function useHeadOnAxis(ref: RefObject<HTMLElement | null>, w: number, slide: boolean): void {
  // On a slide's card the card's header (its title and readings, .pz-dh) starts on the monitor's y axis, never left of it (Mohammad, 4 Dec 2026: the card's "text and graphs should
  // respect its left y axis", his pick "At the axis line"). Read and written once in layout, before the card is painted, and again when the monitor's width or the fonts change.
  useLayoutEffect(() => {
    const el = ref.current, dh = el?.closest('.pz-data')?.querySelector<HTMLElement>(':scope > .pz-dh');
    if (!slide || !el || !dh || !(w > 0)) return;
    const write = () => {
      dh.style.removeProperty('padding-left');
      const b = readBox(el), z = readBox(dh).width / Math.max(1, readMetric(dh, 'offsetWidth'));
      let left = Infinity;
      for (const c of dh.children) if (!c.classList.contains('pz-zbtn')) { const r = readBox(c); if (r.width > 0) left = Math.min(left, r.left); }
      const pad = headPad(b.left, b.width, w, left, z, parseFloat(readStyle(dh).paddingLeft) || 0);
      if (pad != null) dh.style.paddingLeft = `${pad}px`;
    };
    write();
    let alive = true;
    if (typeof document !== 'undefined' && document.fonts && document.fonts.status !== 'loaded') void document.fonts.ready.then(() => { if (alive) write(); });
    return () => { alive = false; dh.style.removeProperty('padding-left'); };
  }, [slide, w, ref]);
}
