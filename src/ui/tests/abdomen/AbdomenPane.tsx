// Tests > Ascites and paracentesis (instruments.js createAbdomen), built as the one instrument layout (docs/approved/instrument-layout.md, 3 Dec 2026): no head; the belly is the screen (the
// litres, the grade and the daily balance written in it) with the pressure dial hugging its left side, as before the layout (Mohammad, 3 Dec 2026: the gauge returns, the belly bigger);
// SAAG | Fluid protein, Fluid albumin as figure rows; Serum albumin, Diuretics, Volume to drain and Albumin as settings rows; Drain the
// one primary. Its look is its own sheet, abdomen.css beside this file (docs/approved/instruments-own-look.md): a host gives the root its box and nothing else. A slide's data card shows the
// screen alone (the belly at the size the card hands it, and a paracentesis slide's two lines under it).
import { useEffect, useRef, useState, type CSSProperties } from 'react';
import { Switch } from '../../surface/Row.tsx';
import { Seg } from '../../surface/Seg.tsx';
import { FluidLive } from './FluidLive.tsx';
import { Button, ActionRow, Control } from '../../surface/Button.tsx';
import { usePaneHost } from '../Cv.tsx';
import { fadeAttrs } from '../../fade.tsx';
import { clock, DOM } from '../../../clock/frame.ts';
import { latest } from '../../../engine/index.ts';
import { onPatientStart } from '../../../engine/store.ts';
import { Chart, type ChartCtx, useLookId } from '../../charts/Chart.tsx';
import type { ChartPainter } from '../../charts/painter.ts';
import { fmt } from '../../charts/fmt.ts';
import { updateParams } from '../../action/params.ts';
import { appEnv } from '../../treat/env.ts';
import { useProc } from '../../deck/procs-state.ts';
import { useStates } from '../../../decks/hp/calc.ts';
import { copiedOf } from '../../../decks/hp/copied-of.ts';
import { balanceHold } from '../kit/balance-hold.js';
import { caseBalance } from '../../case/rate.ts';
import { metricsOf, paramsNow } from '../frame.ts';
import { reduced } from '../../a11y/motion.ts';
import { iapReading } from '../kit/abdomen-slice.js';
import { abView, dialFrame, iapLabel, IAP_MAX, riseTxt, RATE_ARROW, WORDS, albuminTip, albuminLine, tapWords, tapPeak, tapRemoved, tapDrainL, TAP_RESERVE, type AbView, type AbTab } from './model.ts';
import './abdomen.css';
import { useView } from '../views.ts';
import { shallow } from '../../live/live.ts';
import { Live, LiveRoot, useLiveGet, useLiveSel, useLiveStore } from '../../live/live.tsx';

/** The litres the model drains on the slide `key` ('deck/slide') names, from the deck's chain of states (decks/hp/calc.ts): 0 until both states are in. */
function drainedOnSlide(key: string, results: ReturnType<typeof useStates.getState>['results']): number {
  const at = key.indexOf('/');
  if (at < 0) return 0;
  const id = key.slice(0, at), i = copiedOf(id)?.slides.findIndex((s) => s.id === key.slice(at + 1)) ?? -1;
  return i > 0 ? tapDrainL(results[id]?.[i - 1]?.fp?.asc, results[id]?.[i]?.fp?.asc) : 0;
}

let hold = balanceHold();
let held: number | null = null;
// (a new patient starts the held balance again: the same memory the Compare table's "now" column had, one root, 11 Dec review)
onPatientStart(() => { hold = balanceHold(); held = null; });
/** The view of the newest frame, with the daily balance held steady (it swings with every breath: balance-hold.js). */
function viewNow(): AbView | null {
  const b = hold.step(metricsOf(latest.frame)?.ascites?.ratePerDay, clock.now());
  if (b != null) held = b;
  // (a playing case says its own day's balance, from the course: the live one swings, and what it had settled to depended on when the card was opened)
  return abView(metricsOf(latest.frame), paramsNow(), hold.shown ?? held, caseBalance());
}

/** A settings row's stepper: two icon buttons with the value between (− 5.0 L +). `less` and `more` are the buttons' names. */
function Stepper({ label, less, more, unit, value, min, max, step, dp, onSet, live = false }: { label: string; less: string; more: string; unit: string; value: number; min: number; max: number; step: number; dp: number; onSet(v: number): void; live?: boolean }) {
  const go = (d: number) => onSet(+Math.min(max, Math.max(min, value + d)).toFixed(dp));
  return (
    <span className="ab-step" role="group" aria-label={label}>
      <Button kind="icon" icon="minus" className="ui-b-secondary" aria-label={less} disabled={value <= min} onClick={() => go(-step)} />
      <output className="ab-sv" aria-live={live ? 'polite' : undefined}><b className="ab-n" data-tabular="">{fmt(value, dp)}</b><small className="ab-u">{unit}</small></output>
      <Button kind="icon" icon="plus" className="ui-b-secondary" aria-label={more} disabled={value >= max} onClick={() => go(step)} />
    </span>
  );
}

/** What the live slots read: the view and, on a paracentesis slide, the two lines (the litres taken off, and the albumin that goes with them). */
export interface AbLive extends AbView { tap: { removed: string; dose: string; on: boolean; big: boolean } | null }

/** One figure row: the name at the left, the number with its unit (and its rating word, in its colour) at the right. The number and the row's tip are slots. */
function Fig({ k, n, u, title }: { k: string; n: (v: AbLive) => string; u: string; title?: (v: AbLive) => string | undefined }) {
  return (
    <Live<AbLive> as="div" className="ab-fig" attrs={title ? (v) => ({ title: title(v) }) : undefined}>
      <dt className="ab-k">{k}</dt>
      <dd className="ab-v"><Live<AbLive> as="b" className="ab-n" data-tabular="" text={n} /><small className="ab-u">{u}</small></dd>
    </Live>
  );
}

/** The belly: the fluid rises by sliding up inside it (translate, whole percents), the litres, the grade and the daily balance written in it. `size`: a slide's card hands it its side. */
function Belly({ size }: { size?: number }) {
  return (
    <div className="ab-belly" data-figure={size ? undefined : ''} style={size ? { width: size, height: Math.max(84, size) } : undefined}>
      <Live<AbLive> as="i" className="ab-belly-fill" style={(v) => ({ translate: riseTxt(v.fill) })} />
      <div className="ab-big">
        <Live<AbLive> as="b" className="ab-num" attrs={(v) => ({ 'data-sev': v.sev })} data-tabular=""><Live<AbLive> text={(v) => v.num} /><small className="ab-lu">L</small></Live>
        <Live<AbLive> className="ab-grade" attrs={(v) => ({ 'data-sev': v.sev, title: v.gradeTip })} text={(v) => v.grade} />
        <Live<AbLive> className="ab-rate" attrs={(v) => ({ 'data-dir': v.rateDir })}>
          <Live<AbLive> as="i" className="ab-rate-a" aria-hidden="true" text={(v) => (v.rate ? RATE_ARROW[v.rateDir] : '')} /><Live<AbLive> text={(v) => v.rate} />
        </Live>
      </div>
    </div>
  );
}

/** A settings row's small line: it gives its room back, easing, where the sheet is short (pane-need.ts resolveNeed: the rows tighten first, then the lines step aside). */
function Line({ on, warn = false, children }: { on: boolean; warn?: boolean; children: string }) {
  return <small className={warn ? 'ab-line ab-warn' : 'ab-line'} {...fadeAttrs(on, 'y')}><span className="fade-in">{children}</span></small>;
}

/** What the pane's layout is made of (tests/live-panes.test.ts: it holds still while only numbers move):
 *  a view, the serum albumin and diuretics the learner sets, fluid to drain, the paracentesis' lines. */
export const abdomenShape = (v: AbLive | null) => ({ has: !!v, serum: v?.serum ?? null, diuretics: !!v?.diuretics, fluid: !!v?.fluid, hasTap: !!v?.tap });
interface PaneIn { square?: number; noteAside?: boolean; tight?: boolean; side?: boolean; sideBelly?: number; fill?: boolean; view?: AbTab }

/** The pressure dial: one drawing in a 76 × 128 box (iapDial), as wide as the sheet makes its box (--ab-dw, the belly's height × 76 / 128).
 *  It alone follows the pressure: the knob eases round the ring (knobStep, D_SURFACE on the arrive curve); a still dial costs nothing. */
function Dial({ tab }: { tab: AbTab }) {
  const getV = useLiveGet<AbLive>();
  const iap = useLiveSel<AbLive, number>((v) => (v ? v.iap : NaN));
  const label = useLiveSel<AbLive, string>((v) => (v ? iapLabel(v.iapNum, v.iapWord) : ''));
  const dialPainter = useRef<ChartPainter | null>(null);
  const dialCtx = useRef<ChartCtx | null>(null);
  const knob = useRef<{ shown: number; goal: number }>({ shown: NaN, goal: 0 });
  const pal = useLookId();
  const dial = (c: ChartCtx, now: number, shown: number) => dialFrame(now, shown, c.w, Math.round(c.w * 128 / 76), c.pal);
  const goal = Number.isFinite(iap) ? Math.min(Math.max(0, iapReading(iap).position), IAP_MAX) : 0;
  useEffect(() => {
    const k = knob.current;
    k.goal = goal;
    if (!Number.isFinite(k.shown)) k.shown = goal;
    const reduce = reduced();
    const draw = () => { const c = dialCtx.current, v = getV(); if (c && v) dialPainter.current?.show(dial(c, v.iap, k.shown), false); };
    // (out of sight, on the Fluid balance view, the knob is set, not eased: a hidden dial holds no clock)
    if (reduce || tab === 'fluid' || Math.abs(k.goal - k.shown) < 0.01) { k.shown = goal; draw(); return; }
    const h = clock.hold('ab-dial', DOM);
    const off = clock.on('tween', (f) => {
      k.shown += (k.goal - k.shown) * (1 - Math.exp(-f.motionDt / 1000 / 0.09));
      if (Math.abs(k.goal - k.shown) < 0.02) k.shown = k.goal;
      draw();
      if (k.shown === k.goal) { off(); h.release(); }
    }, 0, { name: 'ab-dial knob' });
    return () => { off(); h.release(); };
  }, [goal, pal, tab]);
  return (
    <div className="ab-dial-box svg-gl-box" data-figure="" title={WORDS.dialTip}>
      <Chart tag="ab-dial" painter={dialPainter} deps={[iap, label]} label={label}
        build={(c) => { dialCtx.current = c; const v = getV(); return dial(c, v ? v.iap : 0, Number.isFinite(knob.current.shown) ? knob.current.shown : v ? v.iap : 0); }} />
    </div>
  );
}

/** `noteAside` and `tight`: the Tests sheet's steps where it is short (pane-need.ts): the rows at the tap size and the parts a step closer, then the rows' small lines aside. */
/** `side` and `sideBelly`: a phone on its side, where the pane stands in two columns and the belly is the size its column leaves (pane-need.ts sideFit). */
export function AbdomenPane(props: PaneIn) {
  const host = usePaneHost();
  // a slide's paracentesis (Ascites 13): the litres taken off so far (the most the belly held on this slide less what it holds now) and the albumin that goes with them
  const tapping = useProc((s) => s.name === WORDS.paracentesis);
  // (the model's own litres for the slide: the state before it less its own, the two its run morphs between; the count is held to them and is the whole of them once done)
  const tapKey = useProc((s) => (s.name === WORDS.paracentesis ? s.key : '')), tapDone = useProc((s) => s.phase === 'done');
  const drainL = useStates((st) => drainedOnSlide(tapKey, st.results));
  const ctl = useRef({ peak: 0, was: false, tapping, tapDone, drainL, slide: !!host.slide });
  ctl.current = { ...ctl.current, tapping, tapDone, drainL, slide: !!host.slide };
  // the view, read once when the engine changes (live/live.ts); the paracentesis' two lines are part of it, counted from the moment the procedure begins, not from the pane's first frame
  const store = useLiveStore<AbLive>(() => {
    const v = viewNow();
    if (!v) return null;
    const c = ctl.current, litres = Number.parseFloat(v.num);
    c.peak = tapPeak(c.peak, litres, c.tapping && !c.was);
    c.was = c.tapping;
    const removed = tapRemoved(Number.isFinite(litres) ? c.peak - litres : 0, c.drainL, c.tapDone);
    const t = c.slide && c.tapping ? tapWords(removed) : null;
    return { ...v, tap: t ? { ...t, on: removed >= 0.05, big: removed > 5 } : null };
  });
  useEffect(() => { store.refresh(); }, [store, tapping, tapDone, drainL, host.slide]);
  return <LiveRoot store={store}><AbdomenBody {...props} /></LiveRoot>;
}

function AbdomenBody({ square, noteAside = false, tight = false, side = false, sideBelly, fill = false, view = 'belly' }: PaneIn) {
  // (React builds what the layout is made of; the numbers are slots)
  const { has, serum, diuretics, fluid, hasTap } = useLiveSel(abdomenShape, shallow);
  const [L, setL] = useState(5);
  const [alb, setAlb] = useState(true);
  const warn = L > 5 && !alb;
  const host = usePaneHost();
  // (the view is held while the tab is away, views.ts: the pane unmounts when another tab is picked; a slide's card keeps its own)
  const [tab, setTab] = useView<AbTab>('ascites', view, ['belly', 'fluid'], !!host.slide);
  if (!has) return <p className="ctl-sub">The model is not running yet.</p>;
  // A slide's data card: the screen alone, the belly as large as the card hands it (84 px high at least), the paracentesis lines under it.
  if (host.slide) {
    // (the two lines are in the figure from the first frame of the slide: before, they were added with the first litre and the instrument card grew by their height on screen, 24 Nov)
    const hold = TAP_RESERVE.map((r, k) => <em key={k} className="ab-tap-hold" aria-hidden="true"><b data-tabular="">{r.removed}</b><span>{r.dose}</span></em>);
    return (
      <div className="ab ab-slide" data-pane="abdomen">
        <Belly size={square} />
        {hasTap && (
          // (the two lines hold their room from the start of the slide, and come in as the first litre goes: nothing moves)
          <Live<AbLive> as="div" className="ab-tap" role="status" attrs={(v) => ({ 'data-on': v.tap?.on ? '' : undefined, 'data-dose': v.tap?.big ? '' : undefined })}>
            <div className="ab-tap-now"><Live<AbLive> as="b" data-tabular="" text={(v) => v.tap?.removed ?? ''} /><Live<AbLive> className="ab-tap-d" text={(v) => v.tap?.dose ?? ''} /></div>{hold}
          </Live>
        )}
      </div>
    );
  }
  const setSerum = (x: number) => updateParams((p) => { p.albumin = x; return p; }, { label: WORDS.serumAlbumin });
  // The parts of the one layout, in its order (screen, figures, settings, action); Ascites has no head and no line. The screen is the belly with the pressure dial hugging its left side (a chart
  // frame, the knob easing round its ring), the belly centred; the abdominal pressure is the dial's, so the figures are the tap's three numbers.
  return (
    <div className="ab" data-pane="abdomen" data-view={tab} data-fit={noteAside ? 'aside' : tight ? 'tight' : undefined} data-side={side ? '' : undefined} data-fill={fill && !side ? '' : undefined}
      style={side && sideBelly ? ({ '--ab-sb': `${sideBelly}px` } as CSSProperties) : undefined}>
      <div className="ab-head" data-part="head">
        <Seg<AbTab> className="inst-seg" label={WORDS.viewsAria} value={tab} onChange={setTab} options={WORDS.views.map(([value, label]) => ({ value, label }))} />
      </div>
      <div className="ab-screen" data-part="screen">
        <div className="ab-gauge">
          <Belly />
          <Dial tab={tab} />
        </div>
      </div>
      <Live<AbLive> as="div" className="ab-figs" data-part="figures" attrs={(v) => ({ title: v.tapped ? undefined : v.why })}>
        <dl className="ab-col">
          <Fig k={WORDS.tiles[0]} n={(v) => v.saag} u={WORDS.unit} title={(v) => v.tipSaag ?? undefined} />
        </dl>
        <dl className="ab-col">
          <Fig k={WORDS.tiles[1]} n={(v) => v.protein} u={WORDS.unit} />
          <Fig k={WORDS.tiles[2]} n={(v) => v.albumin} u={WORDS.unit} />
        </dl>
      </Live>
      <div className="ab-sets" data-part="settings">
        <div className="ab-row">
          <span className="ab-rn"><b className="ab-name">{WORDS.serumAlbumin}</b></span>
          {serum != null && (
            <Stepper label={WORDS.serumAlbumin} less={`${WORDS.serumAlbumin}: less`} more={`${WORDS.serumAlbumin}: more`} unit="g/dL"
              value={serum} min={1.5} max={5} step={0.1} dp={1} onSet={setSerum} />
          )}
        </div>
        <Control className="ab-row ab-tg" role="switch" aria-checked={diuretics} title={WORDS.diureticsTip}
          onClick={() => updateParams((p) => { p.diuretics = !p.diuretics; return p; }, { label: WORDS.diuretics })}>
          <span className="ab-rn"><b className="ab-name">{WORDS.diuretics}</b><Line on={!noteAside}>{WORDS.diureticsSub}</Line></span>
          <Switch on={diuretics} />
        </Control>
        <div className="ab-row">
          <span className="ab-rn"><b className="ab-name">{WORDS.volume}</b></span>
          <Stepper label={WORDS.volumeToDrain} less={WORDS.decrease} more={WORDS.increase} unit="L" value={L} min={1} max={10} step={0.5} dp={1} onSet={setL} live />
        </div>
        <Control className="ab-row ab-tg" role="switch" aria-checked={alb} title={albuminTip(L, warn)} onClick={() => setAlb(!alb)}>
          <span className="ab-rn"><b className="ab-name">{WORDS.albumin}</b><Line on={!noteAside} warn={warn}>{albuminLine(L, alb)}</Line></span>
          <Switch on={alb} />
        </Control>
      </div>
      <ActionRow className="ab-foot">
        <Button kind="primary" disabled={!fluid} onClick={() => appEnv.action({ kind: 'paracentesis', mL: L * 1000, albumin: alb })}>{fluid ? WORDS.drain : WORDS.noAscites}</Button>
      </ActionRow>
      {/* Fluid balance (Mohammad, 10 Dec 2026, option 3 and the head's names: docs/approved/ascites-fluid-view.md): the day card of the slides, live, on a screen that stands over the Abdomen
          view's parts and crossfades with them, so the pane is the Abdomen view's height from the first frame and a change of view never resizes it. No title line (the head names it). */}
      <div className="ab-fv" data-part="fluid" data-on={tab === 'fluid' ? '' : undefined} aria-hidden={tab === 'fluid' ? undefined : true}>
        <FluidLive on={tab === 'fluid'} />
      </div>
    </div>
  );
}
