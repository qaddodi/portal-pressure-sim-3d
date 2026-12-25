import type { PrintStep } from './print-step.ts';
import { createContext, useContext, useEffect, useId, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { flushSync } from 'react-dom';
import { LOOK_IDS, type LookId } from '../../looks/looks.ts';
import { useLookId as useAppLook } from '../../looks/use-look.ts';
import { useUi } from '../ui-store.ts';
import type { DeviceClass } from '../layout/device.ts';
import { chartType, panelType, slideType, toolType, type ChartType } from './type.ts';
import { fitOf, ownWidth, readThenWrite, rememberBox, sizeStyleMoved, WAITING_ATTR } from './fit.ts';
import { paletteOf, type Palette } from './palette.ts';
import { paperCapped, paperPalette } from './paper-ink.ts';
import { ChartPainter } from './painter.ts';
import type { Frame } from './scene.ts';
import { frameTable, tableFollower, tableKey, type DataTable, type TableFollower } from './table.ts';
import { frameSvg } from './svg.ts';
import { backScale, builtCtx, builtScale } from './fit-frame.ts';
import { observeThenFit } from '../layout/fit-later.ts';
import { onResync } from '../layout/resync.ts';
import { useStanding } from '../live/standing.ts';

import { clock, type TimerId } from '../../clock/frame.ts';
/** What a chart's model gets: the box's width, the colours of the look, the type of the device. */
export interface ChartCtx {
  w: number; pal: Palette; type: ChartType; look: LookId;
  /** the chart drawn at rest, every fade and glide at its end (paper: the speaker notes) */
  still?: boolean;
  /** on paper (the notes): a card with a printed form of its own draws that (the trial card is a textbook table) */
  paper?: boolean;
  /** the zoom the box lives under (the card's fit, 1 when none). The host builds a chart under a fit at the screen's width (`w × fit`) and scales the frame back by 1 / fit (fit-frame.ts),
   *  so no family's words ever shrink with the card; `w` is then the screen's width, and a length the card gives in the box's own pixels (a height, a room) is times this (fitHeight). */
  fit?: number;
  /** on paper, the height asked of the chart, px at its layout width: a family that can draw taller with its words kept does (decisions.md, figures take the blank) */
  paperH?: number;
}

/** A look and a device class forced on the charts below (the ?charts gallery shows every look at every width at once). Absent: the app's own.
 *  `print`: the charts below are written as SVG pictures `w` px wide, from the same build, instead of drawn on a canvas (the speaker notes, rendered to markup: deck/notes-charts.ts). */
export const ChartEnv = createContext<{ look?: LookId; device?: DeviceClass; print?: { w: number; step?: PrintStep; h?: number } } | null>(null);

/** The look in force now ('system' follows the device): the one the page and the figure wear, so a chart changes with them (looks/use-look.ts). */
export function useLookId(): LookId { const id = useAppLook(); return LOOK_IDS.includes(id) ? id : 'light'; }

interface Props {
  /** The chart as a frame for this box. A pure function: the same inputs give the same frame. It runs again when `deps` or the width or the look changes. */
  build(c: ChartCtx): Frame;
  deps: readonly unknown[];
  /** the chart in a sentence (the picture itself is hidden from a screen reader) */
  label: string;
  /** a name the clock shows in ?perf */
  tag?: string;
  className?: string;
  /** the chart's painter, for a card that moves its picture itself every frame (the cross-section follows the model) */
  painter?: { current: ChartPainter | null };
  /** false: a new frame for the same box is set at once (a card that eases its own numbers every frame, the profile) */
  glide?: boolean;
  /** the name this chart's drawn height is remembered under, for the empty box a pending card draws (pendingFrame) */
  memo?: string;
  /** the instrument's own readings (name, value) a Tests pane shows beside its picture: written after the picture's words in the same hidden table (tests/readings-rows.ts) */
  readings?: readonly (readonly [string, string])[];
  /** a chart that follows a live source: redrawn on the clock every `every` ms with the build it was last given; its hidden table is rewritten every TABLE_MS (table.ts). 0: off */
  every?: number;
  /** on paper, the case the picture is of where the card names it beside the picture, not in it (a ladder's cell): printed over the picture (svg.ts frameSvg `data-name`) */
  name?: string;
}

// The charts ask to be measured when something around them changes (a box's size, a style on the card), a few at a time: fourteen on the ladders slide, each asking about
// five times as the cells fit. A measure
// walks the zoom of every ancestor, and that read comes after the writes of everything before it, so each one made the page recalculate its styles (3.6 s of the 4.9 s of
// that slide's layout effects, throttled,
// 3 Dec). The charts that ask in the same frame now all read, then all set what they read: one recalculation for the lot. (A chart's first measure stays in its own layout effect.)
const asked = new Map<Element, () => () => void>();
let askedPass: TimerId | null = null;
function measureTogether(el: Element, read: () => () => void): void {
  asked.set(el, read);
  if (askedPass) return;
  askedPass = clock.after(() => {
    askedPass = null;
    const jobs = [...asked].filter(([e]) => e.isConnected).map(([, r]) => r);
    asked.clear();
    readThenWrite(jobs);
  }, 0);
}

// A chart's first measure waits for the rest of the commit it mounted in (every chart of a card mounts in one), and runs before the next paint: each chart's layout effect
// had put its own picture's box
// in the page, so the read that followed it recalculated the whole page's styles and layout again, once for each chart (14 on the ladders slide: about 3.6 s of its 4.9 s of
// layout effects throttled, 3 Dec).
// They all read once, then every chart takes its width in one synchronous render.
const mounted: (() => () => void)[] = [];
let mountedPass = false;
function measureOnMount(read: () => () => void): void {
  mounted.push(read);
  if (mountedPass) return;
  mountedPass = true;
  queueMicrotask(() => {
    mountedPass = false;
    const jobs = mounted.splice(0);
    flushSync(() => readThenWrite(jobs));
  });
}

/** One chart: a box that takes its width from the card, a GPU canvas for the shapes and a text layer for the words. */
export function Chart({ build, deps, label, tag = 'chart', className, painter: painterOut, glide = true, memo, readings, every = 0, name = '' }: Props) {
  const host = useRef<HTMLDivElement>(null);
  const painter = useRef<ChartPainter | null>(null);
  const [w, setW] = useState(0);
  const [table, setTable] = useState<DataTable | null>(null);
  const [fit, setFit] = useState(1);   // (the zoom the box lives under, 2 decimals: it moves with the window, never with a frame)
  const env = useContext(ChartEnv);
  const appLook = useLookId();
  const appDevice = useUi((s) => s.device);
  const look = env?.look ?? appLook, device = env?.device ?? appDevice;
  const vp = useUi((s) => s.vp);
  const [tool, setTool] = useState(false);   // the chart stands in the Tests card (`.instrument-workspace`): its words are the tool-card size
  const [panel, setPanel] = useState(false);   // the chart stands in a full-screen panel (`.pz-panel`): its words are the panel's caption size
  const [slide, setSlide] = useState(false);   // the chart stands on a slide card (`.pz`): its words are the screen's data size on a Mac or an iPad (slideType, I-15)
  const type = useMemo(() => (panel && !env?.device ? panelType(vp.w, vp.h, chartType(device)) : tool && !env?.device ? toolType(vp.w, vp.h)
    : slide && !env?.device ? slideType(vp.w, vp.h, device) : chartType(device)), [device, panel, tool, slide, vp.w, vp.h, env?.device]);
  const first = useRef(true);
  const uid = useId();   // (a printed picture's clips and gradients are named apart from every other picture on the page)

  useLayoutEffect(() => {
    const el = host.current;
    if (!el) return;
    void import('./link-wire.ts').then((m) => m.startLinks(), () => undefined);   // (rec 84: the card and the figure point at each other; once, for every chart)
    const p = new ChartPainter(tag);
    painter.current = p;
    if (painterOut) painterOut.current = p;
    el.append(p.box);
    setPanel(!!el.closest('.pz-panel'));
    setTool(!!el.closest('.t-card'));
    setSlide(!!el.closest('.pz'));
    // The box's width in its own pixels. A card's fit (`--pz-fit`, `.pz-panel > *`: `zoom`) lays the contents out wider and zooms them down, and a rect is in screen pixels: drawn at
    // the rect's width the chart came out the zoom's share of the card (left-aligned, half empty) and then was zoomed down again, its words with it. Divide the zoom out.
    // (scaleOf: a card zoom is a transform: the rect is its multiple, the box's own width is not)
    const read = () => { const z = fitOf(el), w = ownWidth(el, z); return () => { setW(w); setFit(Math.round(z * 100) / 100); }; };
    const measure = () => { read()(); };
    let alive = true;
    measureOnMount(() => (alive ? read() : () => undefined));
    const offSync = onResync(measure);   // (a card that eases its pictures to a new size has every chart measure now, in the same task: layout/resync.ts)
    // (a new width redraws the chart, which changes the height of the card around it: after the observer's delivery, never inside it)
    const off = observeThenFit([el], () => measureTogether(el, read));
    // The card's fit (`--pz-fit`, written on the card's style) changes the zoom the box lives under WITHOUT changing the box's own size (the card's width is fixed): the observer above never fires, and a chart
    // measured under a zoom of 0.88 stayed laid out 1.13 times too wide after the fit went (cut at the right edge, its height overblown, the card sized to it). Look again when the card's style changes.
    const card = el.closest('.dk-card');
    let again: TimerId | null = null;
    const mo = card && typeof MutationObserver === 'function' ? new MutationObserver((recs) => { if (!again && sizeStyleMoved(recs, el)) again = clock.after(() => { again = null; measureTogether(el, read); }, 0); }) : null;
    mo?.observe(card!, { attributes: true, attributeFilter: ['style', 'class'], attributeOldValue: true, subtree: true });
    return () => { mo?.disconnect(); clock.cancel(again); off(); offSync(); asked.delete(el); alive = false; p.dispose(); painter.current = null; if (painterOut) painterOut.current = null; first.current = true; };
  }, [tag]);

  const standing = useStanding();   // (false while the card leaves: the picture and its hidden table stay as they are)
  const lastKey = useRef('');
  // the live redraw's hold on the hidden table (a render's own frame is newer than anything it still holds)
  const follower = useRef<TableFollower | null>(null);
  const say = (frame: Frame) => {
    const t = frameTable(frame.tableOf ?? frame), tk = tableKey(t);
    setTable((o) => (o && tableKey(o) === tk && o.caption === t.caption ? o : t));
  };
  useLayoutEffect(() => {
    const p = painter.current;
    if (!p || w <= 0) return;
    p.still = !standing;
    if (!standing && !first.current) return;
    // (under a card fit the chart is built at the screen's width and shown scaled back by 1 / fit: fit-frame.ts; the painter scales every frame a card draws)
    const k = builtScale(fit), bc = builtCtx({ w, pal: paletteOf(look), type, look, fit });
    const frame = build(bc);
    p.setFit(k, bc.w);
    // a new width or look is set at once; the same chart with new numbers glides
    const key = `${w}|${look}|${device}|${type.sm}|${fit}`;
    p.show(frame, glide && !first.current && key === lastKey.current);
    if (memo && frame.shapes.length) rememberBox(memo, w, frame.h * backScale(k, bc.w, frame.w));
    follower.current?.forget();
    say(frame);
    first.current = false;
    lastKey.current = key;
    if (host.current && !host.current.hasAttribute('data-built')) { host.current.setAttribute('data-built', ''); host.current.dispatchEvent(new CustomEvent('pz-chart-built', { bubbles: true })); }   // (a card that holds this chart comes in only once it is drawn at its final box: cards/card-want.ts openCharts)
    // (numbers still being worked out: the host says so, and says again when they come, so a card waiting for them looks again: card-want.ts WAITING_CHARTS, review #7)
    const hostEl = host.current;
    if (hostEl && hostEl.hasAttribute(WAITING_ATTR) !== !!frame.pending) {
      hostEl.toggleAttribute(WAITING_ATTR, !!frame.pending);
      if (!frame.pending) hostEl.dispatchEvent(new CustomEvent('pz-chart-built', { bubbles: true }));
    }
  }, [w, fit, look, type, device, standing, ...deps]);

  // a live chart between renders: the newest build, at the newest numbers, on the clock (the same box, look and type; a new one of those re-runs the effect above first)
  const buildNow = useRef(build);
  buildNow.current = build;
  useEffect(() => {
    if (!every || w <= 0) return;
    const table = tableFollower(say, () => clock.now());
    follower.current = table;
    const id = clock.every(() => {
      const p = painter.current, bc = builtCtx({ w, pal: paletteOf(look), type, look, fit });
      if (!p || p.still) return;
      const frame = buildNow.current(bc);
      p.setFit(builtScale(fit), bc.w);
      p.show(frame, false);
      table.drew(frame);
    }, every, `${tag}-live`);
    return () => { clock.cancel(id); table.stop(); };
  }, [every, w, fit, look, type, tag]);

  // The numbers beside the picture, for a screen reader (table.ts): the image role would hide them, so they are its sibling, out of the way, never in the Tab order.
  // (Every hook is called before the paper branch below returns: a hook after an early return changes the hook count if `env.print` ever changes for a mounted chart.)
  const rows = useMemo(() => [...(table?.rows ?? []), ...(readings ?? []).map((r) => [r[0], r[1]])], [table, readings]);

  // On paper (rendered to markup, no effect runs): the frame the card would draw, at the print width, as one SVG picture, in the light look throughout (a monitor's bedside black too: paper-ink.ts).
  if (env?.print) {
    const pw = env.print.w, ctx: ChartCtx = { w: pw, pal: paperPalette(paletteOf(look)), type: chartType(device), look, fit: 1, still: true, paper: true, paperH: env.print.h };
    const frame = paperCapped(build(ctx), pw);
    // (the card's own drawing: its rounded corners, its words at the card's sizes, so nothing on paper looks worse than in the app; svg.ts)
    return frame.shapes.length ? <div data-print-chart="" dangerouslySetInnerHTML={{ __html: frameSvg(frame, `p${uid.replace(/\W+/g, '')}`, name) }} /> : null;
  }
  return (
    <>
      <div ref={host} data-chart="" className={className} role="img" aria-label={label} style={{ position: 'relative', width: '100%' }} />
      {rows.length > 0 ? (
        <table className="sr-only" data-chart-data="">
          <caption>{table?.caption || label}</caption>
          <tbody>{rows.map((r, i) => <tr key={i}>{r.map((c, j) => <td key={j}>{c}</td>)}</tr>)}</tbody>
        </table>
      ) : null}
    </>
  );
}
