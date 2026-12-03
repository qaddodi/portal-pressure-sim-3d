// The case bar (docs/approved/play-the-case.md, "The bar"): it stands in the play bar's place while a case plays. Previous stop, Play or Pause, next stop; the day and where the case is;
// History's strip, the course already played in full ink and the rest faint; Leave the case. Dragging the strip moves the playhead; letting go goes to the stop nearest it.
// A Mac and an iPad on its side: one row at the foot. The thumb dock (iPhone, upright iPad): two rows, the strip under the buttons,
// the bar flush on the tab row as one dock. The playhead and the played rail are two layers written by transform on the
// one clock, from one fraction (case/played.ts) (History's strip does the same), so the days running never rebuild the chart.
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { Chart } from '../charts/Chart.tsx';
import { clock, DOM } from '../../clock/frame.ts';
import { easeArrive, linear } from '../../clock/tween.ts';
import { Ease } from '../../clock/ease.ts';
import { I, Icon } from '../shell/icons.tsx';
import { Button } from '../surface/Button.tsx';
import { useCase } from './store.ts';
import { continueCase, goStop, leaveCase, nextStop, pauseCase, resumeCase } from './run.ts';
import { caseAxis, caseStripScene, railY, stopAtFrac, CASE_STRIP } from './strip.ts';
import { fillTransform, headTransform } from './played.ts';
import { barWords, dragWords, CASE } from './words.ts';
import { nearestStop } from './stops.ts';
import { CASE_BAR_ROWS, CASE_BAR_THUMB_H, CASE_STRIP_H } from './room.ts';
import type { CaseView } from './view.ts';
import { useScrub, type TrackKey } from '../surface/gesture.ts';

/** The strip with its playhead: drawn once per stop (the names' weights), the playhead and the played rail moved on the clock, a drag surface over it. */
function CaseStrip({ cv, at, day, h, names, onDrag, onBuilt }: { cv: CaseView; at: number; day: number; h: number; names: boolean; onDrag(d: number | null): void; onBuilt(): void }) {
  const { v } = cv, stops = useCase((s) => s.stops);
  const axis = useMemo(() => caseAxis(v.marks.map((k) => k.day), v.full), [v]);
  const head = useRef<HTMLDivElement>(null), fill = useRef<HTMLElement>(null), surf = useRef<HTMLDivElement>(null), host = useRef<HTMLDivElement>(null);
  const pos = useRef<Ease | null>(null), writer = useRef<(() => void) | null>(null), width = useRef(0), drag = useRef<{ id: number; f: number } | null>(null);
  const travel = useCase((s) => s.phase === 'travel' && !s.paused);
  useEffect(() => () => { pos.current?.dispose(); writer.current?.(); }, []);
  // the playhead and the played rail: one fraction, two transforms (case/played.ts), eased to the day (the days running: a short linear step each tick, so it runs on smoothly)
  const glide = (f: number, ms: number, ease = easeArrive) => {
    const el = head.current;
    if (!el) return;
    const p = (pos.current ??= new Ease(f, 'case-playhead', undefined, undefined, DOM));
    const apply = () => { el.style.transform = headTransform(p.value); if (fill.current) fill.current.style.transform = fillTransform(p.value); };
    if (!p.moving && Math.abs(p.value - f) < 1e-4) { apply(); return; }
    // (one writer at a time: a new day while the playhead still glides takes over the writer, so none is left on the clock)
    writer.current?.();
    const off = clock.on('tween', apply, 5, { name: 'CaseBar' });
    writer.current = off;
    p.to(f, { ms, curve: ease, done: () => { apply(); off(); if (writer.current === off) writer.current = null; } });
  };
  useLayoutEffect(() => { if (!drag.current) glide(axis.frac(day), travel ? 170 : 420, travel ? linear : easeArrive); }, [axis, day, travel]);
  useEffect(() => {
    const el = surf.current;
    if (!el || typeof ResizeObserver !== 'function') return;
    const ro = new ResizeObserver((es) => { const b = es[0]?.borderBoxSize?.[0]; width.current = b ? b.inlineSize : es[0]?.contentRect.width ?? 0; });
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  useEffect(() => {
    const el = host.current;
    if (!el) return;
    const built = () => onBuilt();
    if (el.querySelector('[data-built]')) onBuilt();
    el.addEventListener('pz-chart-built', built);
    return () => el.removeEventListener('pz-chart-built', built);
  }, [onBuilt]);
  const fracOf = (e: PointerEvent) => (width.current > 0 ? Math.max(0, Math.min(1, (e.offsetX - CASE_STRIP.PAD) / Math.max(1, width.current - 2 * CASE_STRIP.PAD))) : 0);
  const down = (e: PointerEvent) => {
    const f = fracOf(e);
    drag.current = { id: e.pointerId, f };
    glide(f, 90);
    onDrag(axis.dayAt(f));
  };
  const move = (e: PointerEvent) => {
    if (drag.current?.id !== e.pointerId) return;
    const f = fracOf(e);
    drag.current.f = f;
    glide(f, 60);
    onDrag(axis.dayAt(f));
  };
  // (a let-go goes to the nearest stop; a cancelled or lost touch goes back where it was)
  const up = (e: PointerEvent, done: boolean) => {
    const d = drag.current;
    if (d?.id !== e.pointerId) return;
    if (!done) { cancel(); return; }
    drag.current = null;
    onDrag(null);
    const i = stopAtFrac(stops, axis, d.f);
    // (the playhead eases onto the stop it goes to; the stop's own day follows from the store)
    glide(axis.frac(stops[i]!.day), 320);
    goStop(i);
  };
  const cancel = () => { drag.current = null; onDrag(null); glide(axis.frac(day), 320); };
  // (the keys a slider has, surface/gesture.ts trackKey: the arrows a stop, Page Up and Down three, Home and End the first and the last stop)
  const keys = (_e: KeyboardEvent, k: TrackKey): boolean => {
    const i = useCase.getState().at, last = stops.length - 1;
    if (!k) return false;
    const to = k.kind === 'start' ? 0 : k.kind === 'end' ? last : Math.max(0, Math.min(last, i + k.by * (k.kind === 'page' ? 3 : 1)));
    if (to !== i) goStop(to);
    return true;
  };
  const surfRef = useCallback((el: HTMLDivElement | null) => { surf.current = el; }, []);
  const track = useScrub<HTMLDivElement>({ down, move, up, key: keys }, {}, surfRef);
  // (the played rail and the playhead: two layers over the rail's span, the rail grown from the span's start, the playhead moved along it, their middle on the rail's)
  const top = railY(names) - CASE_STRIP.NOTCH / 2 - 3;
  return (
    <div className="cb-strip" ref={host}>
      <Chart tag="case-strip" deps={[v, at, h, names, cv.tones]} label={`${CASE.strip}`}
        build={(c) => caseStripScene({
          chapters: v.chapters, keyDays: v.marks.map((k) => k.day), full: v.full, at, h, names,
          stops: stops.map((s, i) => ({ day: s.day, tone: cv.tones[i] ?? 'info', short: cv.shorts[i] ?? '' })),
        }, c)} />
      <div className="cb-ph-span" aria-hidden="true" style={{ top: `${top}px` }}><i ref={fill} className="cb-fill" /><div ref={head} className="cb-ph"><i className="cb-head" /></div></div>
      <div ref={track} className="cb-drag" role="slider" tabIndex={0} aria-label={CASE.strip}
        aria-valuemin={1} aria-valuemax={stops.length} aria-valuenow={at + 1} aria-valuetext={barWords(useCase.getState()).small}
 />
    </div>
  );
}

export function CaseBar({ cv, thumb, exploring, on }: { cv: CaseView | null; thumb: boolean; exploring: boolean; on: boolean }) {
  const s = useCase();
  const [dragDay, setDragDay] = useState<number | null>(null);
  const [built, setBuilt] = useState(false);
  const onBuilt = useMemo(() => () => setBuilt(true), []);
  const last = s.at >= s.stops.length - 1;
  const travel = s.phase === 'travel';
  const running = travel && !s.paused;
  const words = dragDay != null ? dragWords(dragDay, s.stops, nearestStop(s.stops, dragDay)) : barWords(s, exploring);
  const prev = () => { if (travel) goStop(s.at); else if (s.at > 0) goStop(s.at - 1); };
  const play = () => { if (travel) { if (s.paused) resumeCase(); else pauseCase(); } else continueCase(); };
  const ctl = (
    <div className="cb-ctl">
      <button type="button" className="cb-ib" aria-label={CASE.prev} title={CASE.prev} disabled={!travel && s.at === 0} onClick={prev}><Icon n="skip-back" /></button>
      <button type="button" className="cb-ib cb-play" aria-label={running ? CASE.pause : CASE.play} title={running ? CASE.pause : CASE.play} disabled={!travel && last} onClick={play}>
        <I n={running ? 'pause' : 'play'} />
      </button>
      <button type="button" className="cb-ib" aria-label={CASE.next} title={CASE.next} disabled={!travel && last} onClick={() => nextStop()}><Icon n="skip-next" /></button>
    </div>
  );
  const when = <div className="cb-when" aria-live="off"><b>{words.day}</b><small>{words.small}</small></div>;
  // (Leave is words, never the X, which only closes a surface: the UI audit's W5)
  const leave = <Button kind="text" quiet className="cb-leave" onClick={() => leaveCase()}>{thumb ? CASE.leaveShort : CASE.leave}</Button>;
  // (the thumb bar, phone and upright iPad: two rows, the strip without the stops' names, its height from the one sum, case/room.ts)
  const strip = cv && <CaseStrip cv={cv} at={s.at} day={dragDay ?? s.day} h={thumb ? CASE_STRIP_H.bare : CASE_STRIP_H.names} names={!thumb} onDrag={setDragDay} onBuilt={onBuilt} />;
  const rows = thumb ? { height: CASE_BAR_THUMB_H, paddingTop: CASE_BAR_ROWS.PAD_T, paddingBottom: CASE_BAR_ROWS.PAD_B, rowGap: CASE_BAR_ROWS.GAP } : undefined;
  return (
    <div className="case-bar stage-blocker" data-glass data-on={on && built} data-rows={thumb || undefined} style={rows} role="group" aria-label="The case" inert={!on}>
      {thumb ? <><div className="cb-row" style={{ height: CASE_BAR_ROWS.ROW }}>{ctl}{when}{leave}</div>{strip}</> : <>{ctl}{when}{strip}{leave}</>}
    </div>
  );
}
