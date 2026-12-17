import { useContext, useEffect, useLayoutEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { Chart, ChartEnv } from '../Chart.tsx';
import { clock, type TimerId } from '../../../clock/frame.ts';
import { engine } from '../../../engine/index.ts';
import type { CopiedDeck } from '../../../decks/rw/types.ts';
import type { RunSteps } from '../../../decks/rw/numbers.ts';
import { ProfileCard } from '../profile/ProfileCard.tsx';
import { ensureStates } from '../../../decks/hp/calc.ts';
import { fitLadderChart, fitLadderRoom, readLadderFit, writeLadderFit } from './cell-fit.ts';
import { bakedLadders, ladderData, onLaddersBaked, type LadderData } from './data.ts';
import { namesFrame, stripFrame, stripHoldFrame } from './frame.ts';
import { causeFit, headOf, holdRows, causeSizeOf, headsStack, HEADS_EVENT, ladderForms, pillReadings, STRIP_ROOTS, stripLabel, type Fp, type LadderRow, type OfRow } from './model.ts';
import { useUi } from '../../ui-store.ts';
import { centredBox } from '../../layout/plan.ts';
import { observeThenFit } from '../../layout/fit-later.ts';
import { NOT_MEASURABLE } from '../../../engine/hv-flag.ts';
import { readMetric } from '../../layout-snap.ts';
import { carrierZoomOf, readThenWrite, scaleOf } from '../fit.ts';
import '../charts.css';
import { NA } from '../../../shared/na.ts';

export { fitLadderChart };
// lint-ok unsafe-cast: the line is unchanged but for `export` (the capture's prepare step asks with the same run, so its kept answers are the card's)
export const engineRun: RunSteps = (steps) => engine().sequence(steps).then((r) => r.map((x) => (x?.fp ?? {}) as never));

/** A case's strip: its pressures on one line (a phone draws each case so; the stylesheet shows it only there, `.pz.stack .pz-pstrip`). */
function LadderStrip({ fp, healthy, id }: { fp: Fp; healthy: Fp | null; id: string }) {
  const key = JSON.stringify([id, fp.hvpg, fp.ppg, fp.pv, fp.ra, fp.ivc]);
  return <div className="pz-pstrip"><Chart tag="chart:ladder-strip" deps={[key, healthy?.ra]} label={stripLabel(fp)} build={(c) => stripFrame(fp, healthy, c) ?? { w: c.w, h: 0, shapes: [], label: '' }} /></div>;
}

/** The place a case's strip will fill while its numbers come: as tall as the strip, nothing in it. */
function LadderStripHold() {
  return <div className="pz-pstrip hold"><Chart tag="chart:ladder-strip-hold" deps={[]} label="" build={(c) => stripHoldFrame(c)} /></div>;
}

/** The stations named once over the six lines. */
export function LadderNames() {
  return <div className="pz-pstrip names"><Chart tag="chart:ladder-names" deps={[]} label="Stations from gut to heart" build={(c) => namesFrame(c)} /></div>;
}

/** The first row of a cell: the site, the cause stepping down beside it (never under 12 px), and the case's HVPG and PPG as pills (2D presenter.js fitRow). A cause that does not fit at 12 px goes under the site, whole. */
type HeadRead = { z: number; fs: number; tw: number; whole: number; first: ReturnType<typeof causeFit> };
type HeadJob = { reset: () => void; read: () => HeadRead | null; write: (m: HeadRead) => void };
const headsAsked = new Set<HeadJob>();
function askHead(j: HeadJob) {
  if (headsAsked.has(j)) return;
  if (!headsAsked.size) queueMicrotask(() => {
    const jobs = [...headsAsked]; headsAsked.clear();
    jobs.forEach((x) => x.reset());
    const got = jobs.map((x) => x.read());
    jobs.forEach((x, i) => { const m = got[i]; if (m) x.write(m); });
  });
  headsAsked.add(j);
}
// (The two pills a row will carry, as wide as the widest a reading prints (one decimal): held while the numbers come, so the cause steps down or goes under the site the same way.)
const HOLD_PILLS = [{ k: 'hvpg', name: 'HVPG', v: '00.0', rate: 'none' }, { k: 'ppg', name: 'PPG', v: '00.0', rate: 'none' }] as ReturnType<typeof pillReadings>;
function CellHead({ r, hold = false }: { r: LadderRow; hold?: boolean }) {
  const k = useRef<HTMLDivElement>(null), t = useRef<HTMLDivElement>(null), tag = useRef<HTMLDivElement>(null), pills = useRef<HTMLDivElement>(null);
  const pl = useMemo(() => (hold ? HOLD_PILLS : pillReadings(r.f)), [r.f, hold]);
  useLayoutEffect(() => {
    const row = k.current, tt = t.current, tg = tag.current;
    if (!row || !tt || !tg) return;
    // (Batched: every head that asks in the same moment strips, then reads, then writes, so the six heads cost one
    //  style pass between them and not one each. The verdicts are the same: each writes its own, the grid's rule reads all.)
    const job: HeadJob = {
      reset: () => { tt.style.removeProperty('font-size'); row.classList.remove('under'); },
      read: () => {
        if (!tt.offsetWidth) return null;
        const z = Math.min(2, Math.max(0.5, row.getBoundingClientRect().width / row.offsetWidth / (scaleOf(row) * carrierZoomOf(row)) || 1)), fs = parseFloat(getComputedStyle(tt).fontSize) || 12;
        const gap = parseFloat(getComputedStyle(row).columnGap) || 0, pw = pills.current?.offsetWidth ?? 0, room = row.clientWidth - tg.offsetWidth - gap - (pw ? pw + gap : 0) - 1;
        const first = causeFit(fs, tt.offsetWidth, room, 12 / z);
        row.dataset.fit = first.under ? 'under' : 'beside';   // (this cell's verdict, written for its neighbours)
        return { z, fs, tw: tt.offsetWidth, whole: row.clientWidth - 1, first };
      },
      write: (m) => {
        const grid = row.closest<HTMLElement>('.pz-grid');
        const all = grid ? Array.from(grid.querySelectorAll<HTMLElement>('.pz-cell-k')).map((h) => h.dataset.fit === 'under') : [m.first.under];
        const stack = headsStack(all);
        let f = m.first;
        if (stack) f = { ...causeFit(m.fs, m.tw, m.whole, 12 / m.z), under: true };
        row.dataset.size = f.size.toFixed(2);
        const sizes = grid ? Array.from(grid.querySelectorAll<HTMLElement>('.pz-cell-k')).map((h) => parseFloat(h.dataset.size ?? '')).filter((n) => n > 0) : [f.size];
        const one = causeSizeOf(f.size, sizes);
        // (Applied to the DOM here, as 2D does, never through React state: this pass strips the size and the class first, and a state that came out the same would leave them stripped.)
        if (one !== m.fs) tt.style.fontSize = `${one.toFixed(2)}px`;
        row.classList.toggle('under', f.under);
        // (A neighbour that has already measured is told when the grid's rule changes under it: it measures again, once.)
        const cause = `${stack ? 'under' : 'beside'}|${one.toFixed(2)}`;
        if (grid && grid.dataset.heads !== cause) {
          grid.dataset.heads = cause;
          grid.dispatchEvent(new Event(HEADS_EVENT));
        }
      },
    };
    const run = () => askHead(job);
    run();
    const grid = row.closest('.pz-grid');
    grid?.addEventListener(HEADS_EVENT, run);
    const off = observeThenFit([row, tt, tg, pills.current], run);   // (the pass writes the cause's size and `under` on what it observes)
    return () => { grid?.removeEventListener(HEADS_EVENT, run); off(); headsAsked.delete(job); };
  }, [r.name, r.kicker, pl.length]);
  return (
    <div ref={k} className="pz-cell-k">
      <div ref={tag} className="pz-kick" data-site={r.site || 'none'}>{headOf(r)}</div>
      <div ref={t} className="pz-cell-t">{r.name}</div>
      <div ref={pills} className="pz-gpills">{pl.map((q) => {
        const gone = q.v === NOT_MEASURABLE;   // (one short word on every size: the long one wrapped the Budd–Chiari case's head onto a line of its own on a phone)
        return <span key={q.k} className="pz-gpill" data-k={q.k} data-rate={q.rate} title={gone ? q.v : undefined}><span className="k">{q.name} </span>{gone ? NA : q.v}</span>;
      })}</div>
    </div>
  );
}

/** A wide screen's cell: the profile chart for the row, in the ladder's cell variant (2D tool-profile.js in 'cell'). */
// (on paper the cell's head, its HTML, is left behind with the card: the chart carries the case's name, which the notes print over it)
const inCell = (r: LadderRow, healthy: Fp | null, lad = 1, h?: number): ReactNode => <ProfileCard fp={r.f} healthy={healthy} cell={{ lad, ...(h ? { h } : {}) }} name={r.name} />;

// The six cells fit again when their sizes change (an observer's pass, after the delivery). Each pass read its cell's box and wrote its holder before the next cell read, so every read came after a
// write and the page recalculated its styles once for each cell, in each pass a redraw sets going: the layout effects of Sites slide 11 spent 3.6 s of 4.9 in those reads, 3 Dec, throttled run.
// The cells that ask in the same frame now all read, then all write. (The first fit of a cell stays in its own layout effect: nothing shows unfitted.)
const waiting = new Map<HTMLElement, { lad: (s: number) => void; box: (h: number) => void }>();
let waitingPass: TimerId | null = null;
function fitTogether(cc: HTMLElement, apply: { lad: (s: number) => void; box: (h: number) => void }): void {
  waiting.set(cc, apply);
  if (waitingPass) return;
  waitingPass = clock.after(() => {
    waitingPass = null;
    const cells = [...waiting];
    waiting.clear();
    readThenWrite(cells.map(([el, fn]) => () => { const r = el.isConnected ? readLadderFit(el) : null; return () => { if (r) fn.lad(writeLadderFit(el, r)); }; }));
    // (the chart's box is read after every cell has its type: a larger type is a taller box)
    readThenWrite(cells.map(([el, fn]) => () => { const p = el.firstElementChild as HTMLElement | null, h = p && el.isConnected ? readMetric(p, 'offsetHeight') : 0; return () => fn.box(h); }));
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
    const off = observeThenFit([el, el.firstElementChild], () => fitTogether(el, { lad: (s) => setLad((o) => (o === s ? o : s)), box: (h) => setBox((o) => (o === h ? o : h)) }));   // (the pass writes --lad-k and --lad-s on the holder it observes)
    return () => { off(); waiting.delete(el); };
  }, [r.f]);
  return <div ref={cc} className="pz-cc">{chart(r, healthy, lad, box || undefined)}</div>;
}

/** The six levels side by side (2D visual: 'ladders'): each case in a cell of its own, the site and cause in its first row, its Gut to heart chart under it. A phone draws each case on one
 *  line (the strip) with the stations named once over the six; a wide screen's cell holds `chart`, the profile chart for the row (the `profile` chart; absent, the cell shows the strip).
 *  slide: the slide with its `of` rows; deck: the deck it is in (a row names a slide of it); data: the rows when the caller has them (a specimen, a test); run: how to ask the model. */
type LaddersProps = {
  slide: { id: string; of?: readonly OfRow[]; window?: readonly [number, number] }; deck: CopiedDeck; data?: LadderData | null; run?: RunSteps;
  chart?: (row: LadderRow, healthy: Fp | null, lad: number, h?: number) => ReactNode;
};
export function LaddersCard({ slide, deck, data: given, run = engineRun, chart = inCell }: LaddersProps) {
  const [got, setGot] = useState<LadderData | null>(null);
  // (a file that came after this card was drawn is read again: it holds the rows, and the live run it was waiting on is let go)
  const [fileIn, setFileIn] = useState(0);
  useEffect(() => onLaddersBaked(deck, () => setFileIn((n) => n + 1)), [deck]);
  const baked = useMemo(() => bakedLadders(slide, deck), [slide, deck, fileIn]);   // (worked out at build time: the first drawing has it)
  useEffect(() => {
    if (given !== undefined || baked) return;
    let live = true;
    // (the talk's states for this deck first: working the whole deck out again for these six rows is what held the card at its header for seconds)
    (run === engineRun ? ensureStates(deck as never).catch(() => undefined) : Promise.resolve()).then(() => ladderData(slide, deck, run)).then((d) => { if (live) setGot(d); }, () => undefined);
    return () => { live = false; };
  }, [slide, deck, given, run, baked]);
  const data = given !== undefined ? given : baked ?? got;
  // On paper the page is a wide one, so each cell holds its profile chart. The phone's one-line strip and the stations line over the six are the phone's alone, so the notes don't
  // print them: each patient once (owner, 1 Dec 2026, notes PDF layout rec 5). On screen only the form the stylesheet shows is mounted (model.ts ladderForms): read from the root the
  // grid stands under, before the first paint, and again when the screen's layout changes (a turned iPad).
  const paper = !!useContext(ChartEnv)?.print;
  const grid = useRef<HTMLDivElement>(null);
  const [strip, setStrip] = useState<boolean | null>(null);
  const vp = useUi((s) => s.vp);
  useLayoutEffect(() => {
    const el = grid.current;
    if (el) setStrip(!!el.closest(STRIP_ROOTS));
  }, [vp.w, vp.h]);
  const forms = ladderForms(strip, paper);
  // The six rows are the card's body. Until their numbers are in (a late baked file, the worker's run) the card must not land:
  // it was measured as its header and the stations line, locked at that height, and the rows that came after were clipped by
  // its foot (Mohammad, 8 Dec, iPhone, Sites 11). `data-pending-tool` is the card layer's own "my body has not arrived" mark
  // (card-want.ts OPEN_CHARTS): the card waits and lands at its final size; the rows tell it when they are in (`pz-chart-built`).
  // On a phone the rows' names stand at once and the numbers fill in (the strip forms are held at their height), so the card lands at its final size.
  // The wide form's charts have no height before they draw, so there the card waits (`data-pending-tool`) for its rows.
  const held = !data && !paper && strip === true;
  // (a part of a cut slide draws the first case, which the others read against, and its own [from, to): decks/short-phone.ts SHORT_PHONE_WINDOWS)
  const all = data?.rows ?? (held ? holdRows(slide.of ?? [], deck.slides) : []);
  const rows = slide.window ? all.filter((_, i) => i === 0 || (i >= slide.window![0] && i < slide.window![1])) : all;
  const pending = strip === null ? !paper : !data && !held;
  // The charts' room: every chart is drawn as much shorter as the lowest one runs past its cell or the card (cell-fit.ts fitLadderRoom), again when the card, the grid or a holder changes size.
  useLayoutEffect(() => {
    const el = grid.current;
    if (!el || (!forms.cell && !forms.strip)) return;
    // (the tallest the card may stand on this screen: what the card layer fits the panel to, never the height it stands at now: cell-fit.ts fitLadderRoom)
    const room = centredBox(vp, 'panel', 'ladders').maxH;
    // (a card whose slide has no words above the charts has room to spare: the charts take it, cell-fit.ts ladderGrow)
    const spare = () => !el.closest('.pz-panel')?.querySelector('.pz-ph .pz-line');
    fitLadderRoom(el, room, spare());
    return observeThenFit([el, el.closest('.pz-panel'), ...el.querySelectorAll('.pz-cc')], () => { fitLadderRoom(el, room, spare()); });
  }, [forms.cell, forms.strip, !!data, rows.length, vp.w, vp.h]);
  useLayoutEffect(() => { if (!pending) grid.current?.dispatchEvent(new CustomEvent('pz-chart-built', { bubbles: true })); }, [pending]);
  return (
    <div ref={grid} className="pz-grid" data-pending-tool={pending ? '' : undefined}>
      {forms.names ? <div className="pz-grid-head" aria-hidden="true"><LadderNames /></div> : null}
      {rows.map((r, i) => (
        <div className="pz-cell" key={`${r.id ?? r.name}-${i}`} data-hold={data ? undefined : ''}>
          <CellHead r={r} hold={!data} />
          {forms.cell && data ? <LadderChart r={r} healthy={data.healthy} chart={chart} /> : null}
          {forms.strip ? (data ? <LadderStrip fp={r.f} healthy={data.healthy} id={`${r.id ?? r.name}`} /> : <LadderStripHold />) : null}
        </div>
      ))}
    </div>
  );
}
