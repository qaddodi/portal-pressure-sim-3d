// The vitals dock, on index.html #vdock: the view pill (.nb-views, which main.js prepends), the timeline row (.stage-bar.bottom > .timeline), the readout strip and, on thumb, the tab row.
import { ViewPills, StainPill } from './TopBar.tsx';
import { Timeline, Readouts } from './PlayBar.tsx';
import { ThumbBar } from './ThumbBar.tsx';
import { useLayoutEffect, useRef } from 'react';
import { readRect, readMetric } from '../layout-snap.ts';
import { barRoom, viewsInBar } from './views-place.ts';
import { observeThenFit } from '../layout/fit-later.ts';
import { VIEW_PILL_VARS, useReaderVars } from './foot-note.ts';

export function Dock({ thumb, caseOn }: { thumb: boolean; caseOn: boolean }) {
  const views = useRef<HTMLDivElement>(null);
  useReaderVars(views, VIEW_PILL_VARS);   // (the case bar's lift is written on the view pill, which reads it, never on <html>: foot-note.ts)
  // (a phone on its side stands the view pill in the top bar's free middle, 8 px left of the Show pill: app-11-deck-visuals.css. The dock is a box of its own (it is centred by a transform),
  // so the pill's place is written relative to it, again whenever the bar or the dock changes size)
  const dock = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const el = views.current, box = dock.current, bar = document.getElementById('topbar'), right = bar?.querySelector('.sb-right');
    if (!el || !box || !bar || !right) return;
    const put = () => {
      const d = readRect(box), r = readRect(right), t = readRect(bar), id = bar.querySelector('.tb-id');
      // (it stands in the bar only where the gap between the patient pill and the Show pill holds it; narrower, it keeps its place above the dock)
      const room = barRoom(id ? readRect(id).right : -8, r.left);
      if (viewsInBar(room, readMetric(el, 'offsetWidth'))) el.dataset.views = 'top'; else delete el.dataset.views;
      el.style.setProperty('--views-r', `${Math.round(d.right - r.left + 8)}px`);
      el.style.setProperty('--views-t', `${Math.round(t.top + 8 - d.top)}px`);
    };
    put();
    return observeThenFit([bar, right, box], put);
  }, []);
  return (
    <div className="vdock float-ui stage-blocker" id="vdock" data-safe="bottom" ref={dock}>
      <span className="vd-face" data-glass aria-hidden="true" />
      <div ref={views} className="nb-views" id="nbViews" data-safe="bottom" data-safe-pad="12"><span className="vp-face" data-glass aria-hidden="true" /><ViewPills /></div>
      <StainPill />
      <div className="stage-bar bottom" id="stageBottom"><Timeline phone={thumb} /></div>
      <Readouts />
      {thumb && <ThumbBar glass={caseOn} />}
    </div>
  );
}
