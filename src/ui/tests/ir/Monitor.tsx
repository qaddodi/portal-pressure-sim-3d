// The one pressure monitor on the card: the 2D monitor's frame (monitor.ts) in a box, redrawn on the clock's tween phase while its measurement plays and when its words change. The recorded trace
// belongs to the source, not to this component, so the pane coming and going never redraws a trace differently.
import { useContext, useEffect, useLayoutEffect, useRef, type Ref } from 'react';
import { clock } from '../../../clock/frame.ts';
import { Chart, ChartEnv, type ChartCtx } from '../../charts/Chart.tsx';
import { onPaper } from './ir-shims.js';
import type { ChartPainter } from '../../charts/painter.ts';
import type { Frame } from '../../charts/scene.ts';
import { Cv, useCv, usePaneHost } from '../Cv.tsx';
import { headPad } from './monitor.ts';
import { readBox, readMetric, readStyle } from '../../layout-snap.ts';
import './ir.css';

/** A monitor's frame is laid out on time (the waves sweep): never blended with the one before it (scene.ts `scrolls`). */
const onTime = (f: Frame): Frame => (f.scrolls ? f : { ...f, scrolls: true });

export interface MonSource {
  /** the name the clock shows in ?perf */
  id: string;
  /** the monitor in a sentence, for a screen reader */
  label(): string;
  /** a frame for this box; `sweeping`: the clock is running it (the one draw that moves the waves on) */
  frame(w: number, h: number, sweeping: boolean): Frame;
  /** the clock is moving it (every tween frame draws) */
  active(): boolean;
}

/** `h` is the height it is drawn at before its box has one; the box (.chart-box.hvpg-box) is styled by the IR's one sheet, ir.css: in the Tests card (`data-fit`) it keeps
 *  the tracing's shape, on a slide the slide's card gives it a height; the tracing is drawn at the size that gives (Cv.tsx).
 *  `boxRef`: the box's element, for a hand-over's fade. */
export function Monitor({ src, h: h0, deps, onClick, className = 'chart-box hvpg-box', boxRef }: { src: MonSource; h: number; deps: readonly unknown[]; onClick?: () => void; className?: string; boxRef?: Ref<HTMLDivElement> }) {
  const painter = useRef<ChartPainter | null>(null), ctx = useRef<ChartCtx | null>(null);
  const cv = useCv(h0), h = cv.h, host = usePaneHost(), paper = !!useContext(ChartEnv)?.print;
  useEffect(() => clock.on('tween', () => {
    const c = ctx.current, p = painter.current;
    if (c && p && src.active()) p.show(onTime(src.frame(c.w, h, true)), false);
  }, 0, { name: 'Monitor' }), [src, h]);
  // On a slide's card the card's header (its title and readings, .pz-dh) starts on the monitor's y axis, never left of it (Mohammad, 4 Dec 2026: the card's "text and graphs should
  // respect its left y axis", his pick "At the axis line"). Read and written once in layout, before the card is painted, and again when the monitor's width or the fonts change.
  useLayoutEffect(() => {
    const el = cv.ref.current, dh = el?.closest('.pz-data')?.querySelector<HTMLElement>(':scope > .pz-dh');
    if (!host.slide || !el || !dh || !(cv.w > 0)) return;
    const write = () => {
      dh.style.removeProperty('padding-left');
      const b = readBox(el), z = readBox(dh).width / Math.max(1, readMetric(dh, 'offsetWidth'));
      let left = Infinity;
      for (const c of dh.children) if (!c.classList.contains('pz-zbtn')) { const r = readBox(c); if (r.width > 0) left = Math.min(left, r.left); }
      const pad = headPad(b.left, b.width, cv.w, left, z, parseFloat(readStyle(dh).paddingLeft) || 0);
      if (pad != null) dh.style.paddingLeft = `${pad}px`;
    };
    write();
    let alive = true;
    if (typeof document !== 'undefined' && document.fonts && document.fonts.status !== 'loaded') void document.fonts.ready.then(() => { if (alive) write(); });
    return () => { alive = false; dh.style.removeProperty('padding-left'); };
  }, [host.slide, cv.w, cv.ref]);
  return (
    <div ref={boxRef} className={className} style={host.box(h0)} data-fit={host.slide ? undefined : ''} onClick={onClick}>
      <Cv at={cv.ref}>
        <Chart tag={src.id} painter={painter} deps={[h, ...deps]} label={src.label()}
          build={(c) => { ctx.current = c; return onTime(paper ? onPaper(() => src.frame(c.w, h, false)) : src.frame(c.w, h, false)); }} />
      </Cv>
    </div>
  );
}
