// The vitals dock, on index.html #vdock: the view pill (.nb-views, which main.js prepends), the timeline row (.stage-bar.bottom > .timeline), the readout strip and, on thumb, the tab row.
import { ViewPills, StainPill } from './TopBar.tsx';
import { Timeline, Readouts } from './PlayBar.tsx';
import { ThumbBar } from './ThumbBar.tsx';
import { useRef } from 'react';
import { VIEW_PILL_VARS, useReaderVars } from './foot-note.ts';
import { useDockFit } from './use-dock-fit.ts';

export function Dock({ thumb, caseOn }: { thumb: boolean; caseOn: boolean }) {
  const views = useRef<HTMLDivElement>(null), dock = useRef<HTMLDivElement>(null);
  useDockFit(dock);
  useReaderVars(views, VIEW_PILL_VARS);   // (the case bar's lift is written on the view pill, which reads it, never on <html>: foot-note.ts)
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
