// Use the existing 12 px edge fades only while a pane has more content in that direction.
// The viewport can stay the same size when a lazy instrument arrives or a treatment tab changes.
import { useEffect, type RefObject } from 'react';
import { readMetric, readStyle } from '../layout-snap.ts';

export function scrollEdges(top: number, visible: number, total: number) {
  const range = total - visible;
  if (visible <= 0 || range <= 1) return [false, false] as const;
  return [top > 1, top < range - 1] as const;
}

export function useScrollEdges(ref: RefObject<HTMLElement | null>, enabled = true) {
  useEffect(() => {
    const el = ref.current;
    if (!el || !enabled || typeof ResizeObserver === 'undefined') return;
    let last = '';
    const update = () => {
      const [above, below] = scrollEdges(readMetric(el, 'scrollTop'), readMetric(el, 'clientHeight'), readMetric(el, 'scrollHeight'));
      const active = (above || below) && /^(auto|scroll)$/.test(readStyle(el).overflowY);
      const key = active ? (above ? 't' : '') + (below ? 'b' : '') : '';
      if (key === last) return;
      last = key;
      el.toggleAttribute('data-scroll-edges', active);
      el.style.setProperty('--sedge-t', active && above ? '1' : '0');
      el.style.setProperty('--sedge-b', active && below ? '1' : '0');
    };
    const sizes = new ResizeObserver(update);
    const observe = () => {
      sizes.disconnect();
      sizes.observe(el);
      for (const child of el.children) sizes.observe(child);
    };
    const children = new MutationObserver(observe);
    children.observe(el, { childList: true });
    observe();
    el.addEventListener('scroll', update, { passive: true });
    return () => {
      sizes.disconnect();
      children.disconnect();
      el.removeEventListener('scroll', update);
      el.removeAttribute('data-scroll-edges');
      el.style.removeProperty('--sedge-t');
      el.style.removeProperty('--sedge-b');
    };
  }, [ref, enabled]);
}
