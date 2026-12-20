// A phone held sideways: reads the dock's and the view pill's own widths and arranges them (dock-fit.ts): in one row, or the pill over the dock, or over a dock that has given up its readings.
// It reads layout in a task after a change, never in a frame (as use-bar-fit.ts); the arrangement is two marks on .app and the dock's left, written in the same task.
import { useLayoutEffect, type RefObject } from 'react';
import { clock, type TimerId } from '../../clock/frame.ts';
import { observeThenFit } from '../layout/fit-later.ts';
import { useUi } from '../ui-store.ts';
import { useLayout } from '../layout/layout-class.ts';
import { holdMark } from './marks.ts';
import { readMetric } from '../layout-snap.ts';
import { planDock, type DockPlan } from './dock-fit.ts';
import { useDockPlan } from './dock-plan.ts';

const MARKS = { stack: 'dock-stack', compact: 'dock-compact' } as const;

export function useDockFit(dock: RefObject<HTMLElement | null>): void {
  const sideways = useLayout() === 'phone-side';
  useLayoutEffect(() => {
    const el = dock.current, app = el?.closest<HTMLElement>('.app');
    if (!el || !app || !sideways) { useDockPlan.getState().set(null); return; }
    let held: Array<() => void> = [], t: TimerId | null = null;
    const drop = () => { for (const off of held) off(); held = []; };
    const measure = () => {
      t = null;
      const pill = el.querySelector<HTMLElement>(':scope > .nb-views:not(.nb-stain)');
      // (a talk and a card standing beside the dock arrange it themselves; what was measured before stays until they go)
      if (!pill || app.classList.contains('presenting') || app.classList.contains('dock-side')) return;
      drop();   // (the natural widths are read in the row, where the dock is as wide as it wants to be)
      const plan: DockPlan = planDock(useUi.getState().vp, { dock: readMetric(el, 'offsetWidth'), pill: readMetric(pill, 'offsetWidth') });
      if (plan.mode !== 'pair') held.push(holdMark(app, MARKS.stack));
      if (plan.mode === 'compact') held.push(holdMark(app, MARKS.compact));
      if (plan.mode === 'pair') el.style.setProperty('--dock-pair-l', `${plan.dock.x}px`); else el.style.removeProperty('--dock-pair-l');
      useDockPlan.getState().set(plan);
    };
    const soon = () => { if (!t) t = clock.after(measure, 0); };
    measure();
    const unwatch = observeThenFit([el, el.querySelector('.nb-views'), el.querySelector('.tl-time'), el.querySelector('.readouts')], measure);
    const off = useUi.subscribe((s, was) => { if (s.vp !== was.vp) soon(); });
    void document.fonts?.ready.then(soon, () => undefined);
    return () => { unwatch(); off(); clock.cancel(t); drop(); el.style.removeProperty('--dock-pair-l'); useDockPlan.getState().set(null); };
  }, [dock, sideways]);
}
