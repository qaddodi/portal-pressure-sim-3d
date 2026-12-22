import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { readMetric, readStyle } from '../../layout-snap.ts';
import { clock, DOM } from '../../../clock/frame.ts';
import { Chart, type ChartCtx } from '../Chart.tsx';
import { pendingFrame } from '../fit.ts';
import type { ChartPainter } from '../painter.ts';
import { fitHeight, type Frame } from '../scene.ts';
import { FIT_BELOW } from '../fit-frame.ts';
import { profileFrame, type CellOpts } from './frame.ts';
import { ProfileMotion } from './glide.ts';
import { tableH } from '../../layout/chart-box.ts';
import { planOnPaper } from './inside.ts';
import { planProfile, profileWords, spansFor, layoutHeight, heldToRoom, fitType, heightFor, profileGeo, twAt, SPANS, type Fp, type ProfilePlan } from './model.ts';
import { heldType } from './held-type.ts';
import { useUi } from '../../ui-store.ts';
import { layoutOf, isSideways } from '../../layout/card-rules.ts';
import { pzhOf } from '../../layout/plan.ts';
import { profileInputs } from './data.ts';
import '../charts.css';

export interface ProfileCardProps {
  /** the state the slide shows (its fingerprint: the readings and `at.P`). The numbers glide to each new state. */
  fp: Fp | null | undefined;
  /** the healthy patient's fingerprint: the dashed line under the profile and the reference for the red blocks */
  healthy?: Fp | null;
  /** the state before this one (the slide's `from`, resolved with data.ts beforeOf): a faint dotted line */
  before?: Fp | null;
  /** its name on the line: 'Before', or a few words ('No Rx', 'Day 0'; the slide's fromLabel) */
  fromLabel?: string;
  /** the brackets the slide asks for (its tool.spans: any of 'hvpg', 'eus', 'ppg'; [] for none); absent: HVPG and PPG */
  spans?: readonly string[];
  /** a question slide's hold: no red blocks and no brackets, the line and its numbers as they are */
  hold?: boolean;
  /** the slide's catheter cannot enter a hepatic vein (Budd-Chiari): no HVPG or EUS-PPG bracket is drawn, they cannot be measured */
  blocked?: boolean;
  /** the chart's height, px; 0: the chart's own height for its width (as tall as what it draws, heightFor);
   *  absent: the stacked card's (74 % of the width up to 270, less 1.6 em), never under what the layout needs */
  height?: number;
  /** the ladder's cell variant (the instrument in a wide screen's grid cell) */
  cell?: CellOpts;
  /** the room the data card leaves the chart, px (--pz-room; 0 or absent: none measured, or a stacked card): the chart is never taller than it */
  room?: number;
  /** on paper, the case the chart is of, where the card names it beside the chart (a ladder's cell): printed over it (Chart `name`) */
  name?: string;
}


/** The pressure from gut to heart through the circuit's eight stations, the healthy line dashed beneath it, the liver's stations on a tint, the HVPG and PPG (and the EUS-PPG) as brackets. */
export function ProfileCard({ fp, healthy = null, before = null, fromLabel = 'Before', spans: want, hold = false, blocked = false, height, cell, room, name }: ProfileCardProps) {
  const vpNow = useUi((st) => st.vp);   // (the ladder's height is the window's: a new height redraws it)
  const inp = useMemo(() => profileInputs(fp, healthy, before), [fp, healthy, before]);
  const spans = useMemo(() => spansFor(want, fp, blocked), [want?.join(), fp, blocked]);
  const motion = useRef<ProfileMotion | null>(null);
  if (!motion.current) motion.current = new ProfileMotion();
  const painter = useRef<ChartPainter | null>(null), ctx = useRef<ChartCtx | null>(null), plan = useRef<ProfilePlan | null>(null), planKey = useRef('');
  const loop = useRef<{ off(): void; hold: { release(): void } } | null>(null);
  const cellKey = cell ? `${cell.chCap ?? ''}|${cell.lad ?? ''}|${cell.h ?? ''}` : '';
  // The card's title is dropped (`.pz-dh.off`, TilesCard): the chart is as much taller as the title and its gap stood, so the card keeps its height (24 Nov).
  const root = useRef<HTMLDivElement>(null);
  const [freed, setFreed] = useState(0);
  // (measured only when what it reads can have changed: the dropped title itself, the cell, the window. It ran after EVERY render, and the card renders on every engine frame:
  //  each read after the frame's DOM writes was a whole layout of the page, ten of about 25 ms while a slide arrived (snapshot profile, 12 Dec))
  const measured = useRef<{ head: Element | null | undefined; vp: unknown; cell: string } | null>(null);
  useLayoutEffect(() => {
    const head = cell ? null : root.current?.closest('.pz-data')?.querySelector<HTMLElement>('.pz-dh.off');
    const was = measured.current;
    if (was && was.head === head && was.vp === vpNow && was.cell === cellKey) return;
    measured.current = { head, vp: vpNow, cell: cellKey };
    const n = head?.parentElement ? Math.round(readMetric(head, 'offsetHeight') + (parseFloat(readStyle(head.parentElement).rowGap) || 0)) : 0;
    setFreed((was) => (was === n ? was : n));
  });

  const wantRef = useRef<number | undefined>(undefined);   // (the height the chart wants when its room holds it shorter: every frame of its motion carries it)
  const draw = (now: number) => {
    const v = motion.current!.view(now);
    if (v && plan.current && ctx.current) painter.current?.show({ ...profileFrame(plan.current, v, ctx.current, { cell }), want: wantRef.current }, false);
  };
  const stop = () => { loop.current?.off(); loop.current?.hold.release(); loop.current = null; };
  const kick = () => {
    if (loop.current) return;
    const m = motion.current!, h = clock.hold('chart:profile', DOM);
    const off = clock.on('tween', (fi) => {
      // (the profile's fades and glides run on the one stall rule's time line, clock.motionAt: 19 Dec review A-1)
      const t = clock.motionAt(fi.time), busy = m.tick(t);
      draw(t);
      if (!busy) stop();
    }, 0, { name: 'ProfileCard' });
    loop.current = { off, hold: h };
  };

  const build = (c: ChartCtx): Frame => {
    ctx.current = c;
    const f0 = Math.max(12, cell ? (cell.chCap ?? c.type.sm) * (cell.lad ?? 1) : c.type.sm);
    // (the box this layout gives the ladder, as the CSS does; a cell of the six ladders has its own, and an explicit height wins)
    // (`base` is what the chart WANTS: the screen's table height (layout/card-size.ts; a phone on its side keeps its own); `own` what its card's room gives it: held to the room)
    const vp = useUi.getState().vp, lay = layoutOf(vp.w, vp.h), side = isSideways(vp.w, vp.h);
    // (under the card's fit the chart is built at the screen's width, its words at their own size (fit-frame.ts): the lengths the card gives, and the layout's height taken at the box's own width,
    //  are in the box's own pixels, so times the fit; the picture keeps the room the fit gave it, never the type)
    const k = c.fit && c.fit > 0 && c.fit < FIT_BELOW ? c.fit : 1, fh = (v: number | undefined) => (v === undefined ? v : fitHeight(v, c));
    const table = fh(tableH() ?? layoutHeight(c.w / k, f0, lay, side, pzhOf(vp)));
    const base0 = height != null ? fh(height) : (cell ? undefined : table), base = base0 == null || height != null ? base0 : base0 + fh(freed)!;
    const wide = cell ? f0 : fitType(c.w, base, f0);   // (a wide card's chart sets its words larger, up to 18 px)
    const held = (f: number) => (height != null ? fh(height) : (cell ? fh(cell.h) : heldToRoom(base, fh(room), f)));
    // (a ladder's cells are judged on the two brackets, so all six keep one size; paper keeps its pages' type)
    const f = c.paper ? wide : heldType(wide, held(wide), (x) => profileGeo(c.w, 0, x, twAt(x), false, cell ? SPANS : spans).need);
    const own = height != null ? fh(height) : (cell ? fh(cell.h) : heldToRoom(base, fh(room), f));
    // (on paper a page may ask the chart taller, its words kept: decisions.md, figures take the blank)
    const asked = c.paper && c.paperH ? c.paperH : own;
    // (readings not worked out yet: the empty box at the height the drawn chart takes, so the card is measured and locked at its full height, pendingFrame)
    // (height 0 asks for the chart's own height: the empty box stands at it too, so the card lands at its full height)
    const waitH = asked === 0 ? heightFor(c.w, f, spans) : asked ?? base ?? 0;
    if (!inp) { plan.current = null; planKey.current = ''; return pendingFrame(`profile|${cellKey}`, c.w, waitH, '', c); }
    const m = motion.current!, now = clock.motionAt();
    // (on paper the chart stands at rest: its red blocks in, its numbers at their goal, nothing mid-fade)
    m.reduce = !!c.still;
    const key = [c.w, f, asked ?? '', cellKey, spans.map(([k]) => k).join(), fromLabel, inp.goal.v.join(), inp.goal.hvpg, inp.goal.ppg, inp.goal.eus, inp.goal.top,
      inp.hl?.v.join() ?? '', inp.bf?.v.join() ?? ''].join('|');
    if (key !== planKey.current) {
      planKey.current = key;
      plan.current = (c.paper ? planOnPaper(c.w, asked ?? 0, f, inp.goal, inp.hl, inp.bf, spans, fromLabel, c.paperH) : null)
        ?? planProfile(c.w, asked ?? 0, f, inp.goal, inp.hl, inp.bf, spans, fromLabel);
      m.aim(inp.goal, plan.current, now, { held: hold });
      // a new look or width is drawn at once; a new state of the same box eases (the shown numbers follow the goal)
      m.tick(now);
      kick();
    }
    const v = m.view(now)!;
    const frame = profileFrame(plan.current!, v, c, { cell });
    wantRef.current = base != null && own != null && base > own ? base : undefined;
    return { ...frame, want: wantRef.current };
  };

  useEffect(() => {
    const m = motion.current!, now = clock.motionAt();
    m.setHold(hold, now);
    if (plan.current) { draw(now); kick(); }
  }, [hold]);
  // (a new last change: its line eases in, holds, and eases out, drawn frame by frame while it moves; the hold between asks for no frame, and the end comes as a new render)
  useEffect(() => stop, []);

  return (
    <div className="pz-prof" ref={root}>
      <Chart tag="chart:profile" glide={false} painter={painter} deps={[inp, spans, fromLabel, hold, height, room, cellKey, freed, vpNow.w, vpNow.h]} memo={`profile|${cellKey}`}
        label={inp ? profileWords(inp.goal, spans) : 'Pressure profile'} name={name} build={build} />
    </div>
  );
}
