import { useContext, useEffect, useLayoutEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { Chart, ChartEnv } from '../Chart.tsx';
import { clock, type TimerId } from '../../../clock/frame.ts';
import { engine } from '../../../engine/index.ts';
import type { CopiedDeck } from '../../../decks/rw/types.ts';
import type { RunSteps } from '../../../decks/rw/numbers.ts';
import { ProfileCard } from '../profile/ProfileCard.tsx';
import { chartScale } from '../profile/model.ts';
import { ensureStates } from '../../../decks/hp/calc.ts';
import { bakedLadders, ladderData, type LadderData } from './data.ts';
import { namesFrame, stripFrame } from './frame.ts';
import { causeFit, headOf, causeSizeOf, headsStack, HEADS_EVENT, pillReadings, stripLabel, type Fp, type LadderRow, type OfRow } from './model.ts';
import { observeThenFit } from '../../layout/fit-later.ts';
import { NOT_MEASURABLE } from '../../../engine/hv-flag.ts';
import { readMetric } from '../../layout-snap.ts';
import { carrierZoomOf, scaleOf } from '../fit.ts';
import '../charts.css';

const engineRun: RunSteps = (steps) => engine().sequence(steps).then((r) => r.map((x) => (x?.fp ?? {}) as never));

/** A case's strip: its pressures on one line (a phone draws each case so; the stylesheet shows it only there, `.pz.stack .pz-pstrip`). */
function LadderStrip({ fp, healthy, id }: { fp: Fp; healthy: Fp | null; id: string }) {
  const key = JSON.stringify([id, fp.hvpg, fp.ppg, fp.pv, fp.ra, fp.ivc]);
  return <div className="pz-pstrip"><Chart tag="chart:ladder-strip" deps={[key, healthy?.ra]} label={stripLabel(fp)} build={(c) => stripFrame(fp, healthy, c) ?? { w: c.w, h: 0, shapes: [], label: '' }} /></div>;
}

/** The stations named once over the six lines. */
export function LadderNames() {
  return <div className="pz-pstrip names"><Chart tag="chart:ladder-names" deps={[]} label="Stations from gut to heart" build={(c) => namesFrame(c)} /></div>;
}

/** The first row of a cell: the site, the cause stepping down beside it (never under 12 px), and the case's HVPG and PPG as pills (2D presenter.js fitRow). A cause that does not fit at 12 px goes under the site, whole. */
function CellHead({ r }: { r: LadderRow }) {
  const k = useRef<HTMLDivElement>(null), t = useRef<HTMLDivElement>(null), tag = useRef<HTMLDivElement>(null), pills = useRef<HTMLDivElement>(null);
  const pl = useMemo(() => pillReadings(r.f), [r.f]);
  useLayoutEffect(() => {
    const row = k.current, tt = t.current, tg = tag.current;
    if (!row || !tt || !tg) return;
    const run = () => {
      tt.style.removeProperty('font-size'); row.classList.remove('under');
      if (!tt.offsetWidth) return;
      const z = Math.min(2, Math.max(0.5, row.getBoundingClientRect().width / row.offsetWidth / (scaleOf(row) * carrierZoomOf(row)) || 1)), fs = parseFloat(getComputedStyle(tt).fontSize) || 12;
      const gap = parseFloat(getComputedStyle(row).columnGap) || 0, pw = pills.current?.offsetWidth ?? 0, room = row.clientWidth - tg.offsetWidth - gap - (pw ? pw + gap : 0) - 1;
      let f = causeFit(fs, tt.offsetWidth, room, 12 / z);
      // (This cell's own verdict is written on it for its neighbours; the grid's rule then decides: one cell under
      //  means every cell under, so the six heads stand alike and the rows are one height: headsStack.)
      row.dataset.fit = f.under ? 'under' : 'beside';
      const grid = row.closest<HTMLElement>('.pz-grid');
      const all = grid ? Array.from(grid.querySelectorAll<HTMLElement>('.pz-cell-k')).map((h) => h.dataset.fit === 'under') : [f.under];
      const stack = headsStack(all);
      if (stack) f = { ...causeFit(fs, tt.offsetWidth, row.clientWidth - 1, 12 / z), under: true };
      // (The six causes are one size: the smallest any of them needs, so "Sinusoidal obstruction syndrome" is not set smaller than the other five. Each writes its own size; the grid takes the least.)
      row.dataset.size = f.size.toFixed(2);
      const sizes = grid ? Array.from(grid.querySelectorAll<HTMLElement>('.pz-cell-k')).map((h) => parseFloat(h.dataset.size ?? '')).filter((n) => n > 0) : [f.size];
      const one = causeSizeOf(f.size, sizes);
      // (Applied to the DOM here, as 2D does, never through React state: this pass strips the size and the class first, and a state that came out the same would leave them stripped.)
      if (one !== fs) tt.style.fontSize = `${one.toFixed(2)}px`;
      row.classList.toggle('under', f.under);
      // (A neighbour that has already measured is told when the grid's rule changes under it: it measures again, once.)
      const cause = `${stack ? 'under' : 'beside'}|${one.toFixed(2)}`;
      if (grid && grid.dataset.heads !== cause) {
        grid.dataset.heads = cause;
        grid.dispatchEvent(new Event(HEADS_EVENT));
      }
    };
    run();
    const grid = row.closest('.pz-grid');
    grid?.addEventListener(HEADS_EVENT, run);
    const off = observeThenFit([row, tt, tg, pills.current], run);   // (the pass writes the cause's size and `under` on what it observes)
    return () => { grid?.removeEventListener(HEADS_EVENT, run); off(); };
  }, [r.name, r.kicker, pl.length]);
  return (
    <div ref={k} className="pz-cell-k">
      <div ref={tag} className="pz-kick" data-site={r.site || 'none'}>{headOf(r)}</div>
      <div ref={t} className="pz-cell-t">{r.name}</div>
      <div ref={pills} className="pz-gpills">{pl.map((q) => {
        const gone = q.v === NOT_MEASURABLE;   // (one short word on every size: the long one wrapped the Budd–Chiari case's head onto a line of its own on a phone)
        return <span key={q.k} className="pz-gpill" data-k={q.k} data-rate={q.rate} title={gone ? q.v : undefined}><span className="k">{q.name} </span>{gone ? 'n/a' : q.v}</span>;
      })}</div>
    </div>
  );
}

/** A wide screen's cell: the profile chart for the row, in the ladder's cell variant (2D tool-profile.js in 'cell'). */
const inCell = (r: LadderRow, healthy: Fp | null, lad = 1, h?: number): ReactNode => <ProfileCard fp={r.f} healthy={healthy} cell={{ lad, ...(h ? { h } : {}) }} />;

/** 2D presenter-question.js fitChart: the cell's chart is the data card's instrument drawn once at its own size (`--lad-w`, type `--lad-f`) and scaled down as one piece to the room the cell has (`--lad-k`, never above 1),
 *  its words never under 12 px on the screen (where the scale would take them the picture is drawn in larger type, `--lad-s`, and scaled by the same k). The holder takes the scaled height (`.pz-cc` in the 2D sheet).
 *  The port had no such step: every chart stood at the instrument's full width inside a cell about a fifth narrower, over its neighbour and past the card's edge, with the unscaled height blank under it (Mohammad, 20 Nov, 11/14). */
export function fitLadderChart(cc: HTMLElement): number | null {
  const r = readLadderFit(cc);
  return r ? writeLadderFit(cc, r) : null;
}
/** What a cell's fit finds, read and not yet written: the scale and the type to give it (null: nothing to fit). */
export function readLadderFit(cc: HTMLElement): { ks: string; ss: string; s: number } | null {
  const p = cc.firstElementChild as HTMLElement | null;
  if (!p) return null;
  const s0 = parseFloat(cc.style.getPropertyValue('--lad-s')) || 1, W = cc.clientWidth, w0 = p.offsetWidth, f0 = (parseFloat(getComputedStyle(p).fontSize) || 0) / s0;
  if (!(W > 0 && w0 > 0 && f0 > 0)) return null;
  const { k, s } = chartScale(W, w0, f0);
  return { ks: k.toFixed(4), ss: s.toFixed(4), s: +s.toFixed(4) };
}
/** Writes what `readLadderFit` found onto the cell's holder and gives the type's scale the cell draws its chart at. */
export function writeLadderFit(cc: HTMLElement, r: { ks: string; ss: string; s: number }): number {
  if (cc.style.getPropertyValue('--lad-k') !== r.ks) cc.style.setProperty('--lad-k', r.ks);
  if (cc.style.getPropertyValue('--lad-s') !== r.ss) cc.style.setProperty('--lad-s', r.ss);
  return r.s;
}

// The six cells fit again when their sizes change (an observer's pass, after the delivery). Each pass read its cell's box and wrote its holder before the next cell read, so every read came after a
// write and the page recalculated its styles once for each cell, in each pass a redraw sets going: the layout effects of Sites slide 11 spent 3.6 s of 4.9 in those reads, 3 Dec, throttled run.
// The cells that ask in the same frame now all read, then all write. (The first fit of a cell stays in its own layout effect: nothing shows unfitted.)
const waiting = new Map<HTMLElement, (s: number) => void>();
let waitingPass: TimerId | null = null;
function fitTogether(cc: HTMLElement, apply: (s: number) => void): void {
  waiting.set(cc, apply);
  if (waitingPass) return;
  waitingPass = clock.after(() => {
    waitingPass = null;
    const found = [...waiting].map(([el, fn]) => [el, fn, el.isConnected ? readLadderFit(el) : null] as const);
    waiting.clear();
    for (const [el, fn, r] of found) if (r) fn(writeLadderFit(el, r));
  }, 0);
}

function LadderChart({ r, healthy, chart }: { r: LadderRow; healthy: Fp | null; chart: (row: LadderRow, healthy: Fp | null, lad: number, h?: number) => ReactNode }) {
  const cc = useRef<HTMLDivElement>(null);
  const [lad, setLad] = useState(1), [box, setBox] = useState(0);
  useLayoutEffect(() => {
    const el = cc.current;
    if (!el) return;
    // (the chart's box: the cell holds it that tall, and the chart is drawn that tall)
    const fit = () => {
      const s = fitLadderChart(el);
      if (s != null) setLad((o) => (o === s ? o : s));
      const p = el.firstElementChild as HTMLElement | null, h = p ? readMetric(p, 'offsetHeight') : 0;
      setBox((o) => (o === h ? o : h));
    };
    fit();
    const off = observeThenFit([el, el.firstElementChild], () => fitTogether(el, (s) => setLad((o) => (o === s ? o : s))));   // (the pass writes --lad-k and --lad-s on the holder it observes)
    return () => { off(); waiting.delete(el); };
  }, [r.f]);
  return <div ref={cc} className="pz-cc">{chart(r, healthy, lad, box || undefined)}</div>;
}

/** The six levels side by side (2D visual: 'ladders'): each case in a cell of its own, the site and cause in its first row, its Gut to heart chart under it. A phone draws each case on one
 *  line (the strip) with the stations named once over the six; a wide screen's cell holds `chart`, the profile chart for the row (the `profile` chart; absent, the cell shows the strip).
 *  slide: the slide with its `of` rows; deck: the deck it is in (a row names a slide of it); data: the rows when the caller has them (a specimen, a test); run: how to ask the model. */
export function LaddersCard({ slide, deck, data: given, run = engineRun, chart = inCell }: { slide: { id: string; of?: readonly OfRow[] }; deck: CopiedDeck; data?: LadderData | null; run?: RunSteps; chart?: (row: LadderRow, healthy: Fp | null, lad: number, h?: number) => ReactNode }) {
  const [got, setGot] = useState<LadderData | null>(null);
  const baked = useMemo(() => bakedLadders(slide, deck), [slide, deck]);   // (worked out at build time: the first drawing has it)
  useEffect(() => {
    if (given !== undefined || baked) return;
    let live = true;
    // (the talk's states for this deck first: working the whole deck out again for these six rows is what held the card at its header for seconds)
    (run === engineRun ? ensureStates(deck as never).catch(() => undefined) : Promise.resolve()).then(() => ladderData(slide, deck, run)).then((d) => { if (live) setGot(d); }, () => undefined);
    return () => { live = false; };
  }, [slide, deck, given, run, baked]);
  const data = given !== undefined ? given : baked ?? got;
  // On paper the page is a wide one, so each cell holds its profile chart. The phone's one-line strip and the stations line over the six are the phone's alone (hidden on a wide
  // screen: app-11-deck-visuals.css .pz-pstrip, app-04 .pz-grid-head), so the notes don't print them: each patient once (owner, 1 Dec 2026, notes PDF layout rec 5).
  const paper = !!useContext(ChartEnv)?.print;
  return (
    <div className="pz-grid">
      {paper ? null : <div className="pz-grid-head" aria-hidden="true"><LadderNames /><LadderNames /></div>}
      {(data?.rows ?? []).map((r, i) => (
        <div className="pz-cell" key={`${r.id ?? r.name}-${i}`}>
          <CellHead r={r} />
          <LadderChart r={r} healthy={data!.healthy} chart={chart} />
          {paper ? null : <LadderStrip fp={r.f} healthy={data!.healthy} id={`${r.id ?? r.name}`} />}
        </div>
      ))}
    </div>
  );
}
