// Tests > Graft (Mohammad's layout A, 31 Dec 2026; docs/approved/liver-graft.md): a living-donor graft's readings against the published lines (Now), the ways
// to lower its inflow side by side (Options), and the smallest graft that keeps the inflow down (How much liver). The three views stand in one cell.
import { useMemo, type CSSProperties, type ReactNode } from 'react';
import { Seg } from '../../surface/Seg.tsx';
import { Button, Control } from '../../surface/Button.tsx';
import { I } from '../../shell/icons.tsx';
import { Fade, fadeAttrs } from '../../fade.tsx';
import { latest } from '../../../engine/index.ts';
import { factValue } from '../../../clinical/facts.ts';
import { updateParams } from '../../action/params.ts';
import { appEnv } from '../../treat/env.ts';
import { procedures } from '../../treat/orders.ts';
import { wasNow } from '../../graft/was.ts';
import { useRecipient } from '../../graft/recipient.ts';
import { metricsOf, paramsNow } from '../frame.ts';
import { useView } from '../views.ts';
import { engineFeed, type Feed } from '../../live/live.ts';
import { Live, LiveRoot, useLiveSel, useLiveStore } from '../../live/live.tsx';
import { graftView, inTrouble, placeOf, RULERS, WORDS, type GraftTab, type GraftView, type Ruler, type Readings } from './model.ts';
import { answerOf, applyOption, arrowOf, curveOf, flowAt, optionNow, OPTIONS, smallestUnder, SWEEP_ML, type OptionRow, type Pt } from './options.ts';
import { useHere, useOptions, useSweep, type Sweep } from './runs.ts';
import { coversName, nameSpot, SPOT_IDS, type Plot } from './point-name.ts';
import './graft.css';

const G = Live<GraftView>;
const DASH = '—';
const viewNow = (): GraftView | null => graftView(metricsOf(latest.frame), paramsNow(), wasNow());
const at = (f: number): Record<string, string> => ({ transform: `translateX(${(f * 100).toFixed(2)}%)` });
const pct = (x: number): CSSProperties => ({ '--x': `${(x * 100).toFixed(2)}%` } as CSSProperties);
const CUT = factValue('graft.flow.high');

/** A reading on its ruler: the published line where the shade changes, this reading's mark, and a grey mark where it was before the last inflow change. */
function RulerRow({ r }: { r: Ruler }) {
  const of = (v: Readings | null): number | null => (v ? v[r.id] : null), cut = placeOf(r, r.cut);
  const said = (v: GraftView) => { const x = of(v.now); return x == null ? WORDS.noSpleen : `${x.toFixed(r.d)} ${r.unit}${inTrouble(r, x) ? `, ${r.word}` : ''}. ${r.sides[0]}, ${r.sides[1]}.`; };
  return (
    <G as="div" className="gr-ruler" role="img" attrs={(v) => ({ 'aria-label': `${r.name}: ${said(v)}`, 'data-bad': inTrouble(r, of(v.now)) ? (r.red ? 'red' : 'ink') : undefined })}>
      <div className="gr-r-top">
        <span className="gr-k">{r.name}</span>
        <span className="gr-v">
          <G as="b" data-tabular="" text={(v) => of(v.now)?.toFixed(r.d) ?? WORDS.noSpleen} />{r.unit ? <small>{r.unit}</small> : null}
          <i className="gr-word">{r.word}</i>
        </span>
      </div>
      <div className="gr-track" data-side={r.bad}>
        <i className="gr-shade" style={{ width: `${(r.bad === 'over' ? 1 - cut : cut) * 100}%` }} />
        <G as="i" className="gr-mark gr-was" attrs={(v) => ({ 'data-on': of(v.was) != null ? '' : undefined })} style={(v) => at(placeOf(r, of(v.was) ?? of(v.now) ?? 0))} />
        <G as="i" className="gr-mark" attrs={(v) => ({ 'data-on': of(v.now) != null ? '' : undefined })} style={(v) => at(placeOf(r, of(v.now) ?? 0))} />
      </div>
      <div className="gr-sides"><span style={pct(cut / 2)}>{r.sides[0]}</span><span style={pct((1 + cut) / 2)}>{r.sides[1]}</span></div>
    </G>
  );
}

function Fig({ k, n, unit }: { k: string; n: (r: Readings) => string; unit: string }) {
  return (
    <div className="gr-fig"><dt className="gr-k">{k}</dt><dd className="gr-v">
      <G as="i" className="gr-before" attrs={(v) => ({ 'data-on': v.was ? '' : undefined })} text={(v) => (v.was ? `Was ${n(v.was)}` : '')} />
      <G as="b" data-tabular="" text={(v) => n(v.now)} /><small>{unit}</small></dd></div>
  );
}
function NowView() {
  return (
    <>
      {RULERS.map((r) => <RulerRow key={r.id} r={r} />)}
      <dl className="gr-figs">
        <Fig k="PV minus IVC" unit="mmHg" n={(r) => r.ppg.toFixed(1)} />
        <Fig k="Hepatic artery flow" unit="mL/min" n={(r) => String(Math.round(r.artery / 10) * 10)} />
        <Fig k="Shunted past the graft" unit="%" n={(r) => String(Math.round(r.shunted * 100))} />
      </dl>
    </>
  );
}

const COLS: readonly { head: readonly [string, string]; n(r: OptionRow): string; v(r: OptionRow): number }[] = [
  { head: ['Portal flow', 'per 100 g'], n: (r) => String(Math.round(r.flow)), v: (r) => r.flow },
  { head: ['PV minus IVC', 'mmHg'], n: (r) => r.ppg.toFixed(1), v: (r) => r.ppg },
  { head: ['Artery', 'mL/min'], n: (r) => String(Math.round(r.artery / 10) * 10), v: (r) => r.artery },
];
/** The headings of a phone on its side, where a column is 50 px. */
const SIDE_HEADS = [['Flow', 'per 100 g'], ['PV minus', 'IVC, mmHg'], ['Artery', 'mL/min']] as const;
/** One row for each way to lower the inflow, each worked out on this patient and this graft; a row pressed is done on the figure. */
function OptionsView({ rows, side }: { rows: OptionRow[] | null; side: boolean }) {
  const now = useLiveSel<GraftView, string | null>((v) => (v ? optionNow(paramsNow()) : null));
  return (
    <div className="gr-table" role="group" aria-label="Ways to lower the flow into this graft" data-ready={rows ? '' : undefined}>
      <div className="gr-o gr-o-head" aria-hidden="true">{side ? null : <span />}{COLS.map((c, i) => {
        const h = side ? SIDE_HEADS[i]! : c.head;
        return <span key={c.head[0]}>{h[0]}<br />{h[1]}</span>;
      })}</div>
      {OPTIONS.map((o, i) => {
        const r = rows?.[i], on = now === o.id;
        const said = r ? COLS.map((c) => `${c.head[0]} ${c.n(r)} ${c.head[1]}`).join(', ') : WORDS.working;
        return (
          <Control key={o.id} className="gr-o" aria-pressed={on} aria-label={`${o.name}: ${said}`}
            onClick={() => { if (!on) updateParams((p) => applyOption(p, o), { label: o.id === 'none' ? 'Graft inflow: nothing done' : o.name }); }}>
            <span className="gr-o-name">{o.name}<Fade on={on} className="gr-o-tick"><I n="check" /></Fade></span>
            {COLS.map((c, k) => (
              <span key={c.head[0]} className="gr-o-n" data-red={k === 0 && r && Math.round(r.flow) >= CUT ? '' : undefined}>
                <b data-tabular="">{r ? c.n(r) : DASH}</b><i aria-hidden="true">{r && i ? arrowOf(c.v(r), c.v(rows[0]!)) : ''}</i>
              </span>
            ))}
          </Control>
        );
      })}
    </div>
  );
}

const TOP = 600, X0 = SWEEP_ML[0], X1 = SWEEP_ML.at(-1)!;
/** The plot's ticks; the small plot of a phone on its side prints every other one. */
const Y_TICKS = [0, 200, 400, TOP], X_TICKS = [300, 600, 900, 1200, 1500];
const px = (ml: number): number => (ml - X0) / (X1 - X0), py = (flow: number): number => 1 - Math.min(TOP, Math.max(0, flow)) / TOP;
const dotsOf = (line: readonly Pt[]) => Array.from({ length: 49 }, (_, i) => X0 + ((X1 - X0) * i) / 48).map((ml) => ({ x: px(ml), y: py(flowAt(line, ml)) }));
const pathOf = (line: readonly Pt[]): string => dotsOf(line).map((q, i) => `${i ? 'L' : 'M'}${(q.x * 100).toFixed(2)},${(q.y * 100).toFixed(2)}`).join('');
const dropsOf = (s: Sweep) => [smallestUnder(s.sal, CUT), smallestUnder(s.none, CUT)];
/** The chart as its words see it (point-name.ts). */
export const plotOf = (s: Sweep): Plot => ({ curves: [dotsOf(s.none), dotsOf(s.sal)], cut: py(CUT), none: py(flowAt(s.none, 1250)), sal: py(flowAt(s.sal, X1)),
  drops: dropsOf(s).filter((v) => typeof v === 'number').map(px) });
/** Where a curve comes down to the published line: a line from there to the axis and the volume beside it. */
function Crossing({ ml, tied, bare }: { ml: number | 'all' | 'none'; tied?: boolean; bare: boolean }) {
  if (typeof ml !== 'number') return null;
  const at = { ...pct(px(ml)), '--y': `${(py(CUT) * 100).toFixed(2)}%` } as CSSProperties;
  return <span className="gr-cross fade-in" data-tied={tied ? '' : undefined} style={at}>{bare ? null : <b>{ml.toLocaleString('en-US')} mL</b>}</span>;
}
/** This graft on the chart: a point on the curve of its treatment, or its own worked-out flow when it is on neither. All settled, as the curves are. */
function useThisGraft(sweep: Sweep | null, on: boolean) {
  const key = useLiveSel<GraftView, string>((v) => (v ? `${v.ml}|${curveOf(paramsNow()) ?? 'own'}` : ''));
  const [size, curve] = key.split('|'), ml = Number(size), own = useHere(on && curve === 'own').got;
  const flow = !key ? null : curve === 'own' ? own?.flow ?? null : sweep && flowAt(sweep[curve as 'none' | 'sal'], ml);
  return { ml, flow };
}
function SizeView({ sweep, side, on }: { sweep: Sweep | null; side: boolean; on: boolean }) {
  const me = useThisGraft(sweep, on), red = me.flow != null && Math.round(me.flow) >= CUT;
  const ans = sweep && answerOf(sweep), plot = useMemo(() => sweep && plotOf(sweep), [sweep]);
  const spot = plot && me.flow != null ? nameSpot(plot, px(me.ml), py(me.flow)) : null, moved = !!plot && me.flow != null && coversName(plot, px(me.ml), py(me.flow));
  return (
    <>
      <p className="gr-answer" aria-live="polite">{ans ? <><b>{ans.lead}</b>{ans.rest}</> : WORDS.working}</p>
      <div className="gr-plot" role="img" aria-label={ans ? `Portal flow by graft volume. ${ans.lead}${ans.rest}` : WORDS.working}>
        <span className="gr-cap">{side ? 'Portal flow, mL/min/100 g' : 'Portal flow into the graft, mL/min/100 g'}</span>
        <div className="gr-field">
          <i className="gr-over" style={{ height: `${(py(CUT) * 100).toFixed(2)}%` }} />
          {Y_TICKS.filter((y) => !side || y !== 200).map((y) => <span key={y} className="gr-y" style={pct(py(y))}>{y}</span>)}
          <svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
            {Y_TICKS.map((y) => <path key={y} className="gr-grid" d={`M0,${py(y) * 100}H100`} vectorEffect="non-scaling-stroke" />)}
            <path className="gr-cutline" d={`M0,${py(CUT) * 100}H100`} vectorEffect="non-scaling-stroke" />
            <g className="gr-lines" data-on={sweep ? '' : undefined}>
              {sweep ? <>
                <path className="gr-line gr-line-sal" d={pathOf(sweep.sal)} vectorEffect="non-scaling-stroke" />
                <path className="gr-line" d={pathOf(sweep.none)} vectorEffect="non-scaling-stroke" />
              </> : null}
            </g>
          </svg>
          <span className="gr-y gr-y-cut" style={pct(py(CUT))}>{CUT}</span>{side ? null : <span className="gr-cutword">Too much flow</span>}
          {sweep ? <>
            <span className="gr-name" data-off={moved && !side ? '' : undefined} style={pct(py(flowAt(sweep.none, 1250)))}>Nothing done</span>
            {side ? null : <span className="gr-name gr-name-left" data-off={moved ? undefined : ''} aria-hidden="true">Nothing done</span>}
            <span className="gr-name gr-name-sal" style={pct(py(flowAt(sweep.sal, X1)))}>{side ? 'Ligated' : 'Splenic artery ligated'}</span>
            <Crossing ml={smallestUnder(sweep.sal, CUT)} tied bare={side} /><Crossing ml={smallestUnder(sweep.none, CUT)} bare={side} />
          </> : null}
          <i className="gr-at" data-on={me.flow != null ? '' : undefined} style={at(px(me.ml || X0))}>
            <i className="gr-at-y" style={{ transform: `translateY(${(py(me.flow ?? 0) * 100).toFixed(2)}%)` }}><i className="gr-here" />
              {SPOT_IDS.map((id) => <span key={id} className="gr-here-t" data-at={id} data-on={!side && spot === id ? '' : undefined} aria-hidden="true">This graft</span>)}</i>
          </i>
        </div>
        <div className="gr-xs">{X_TICKS.filter((_, i) => !side || i % 2 === 0).map((x) => <span key={x} style={pct(px(x))}>{x.toLocaleString('en-US')}</span>)}</div>
        <span className="gr-cap gr-cap-x">Graft volume, mL</span>
      </div>
      <div className="gr-fig gr-this" data-red={red ? '' : undefined}>
        <span className="gr-k">This graft</span><span className="gr-v"><G as="b" data-tabular="" text={(v) => v.ml.toLocaleString('en-US')} /><small className="gr-gap">mL</small>
          <b className="gr-this-f" data-tabular="">{me.flow?.toFixed(0) ?? DASH}</b><small>mL/min/100 g</small></span>
      </div>
    </>
  );
}

const TAB_IDS = WORDS.views.map(([id]) => id);
const weightFeed: Feed = (run) => useRecipient.subscribe(run);
/** Placed from here, the graft is read here: no card comes up over the pane. */
const HERE = { ...appEnv, select: () => undefined };
interface PaneIn { side?: boolean; noteAside?: boolean }
export function GraftPane(props: PaneIn) {
  const store = useLiveStore<GraftView>(viewNow, [engineFeed, weightFeed]);
  return <LiveRoot store={store}><GraftBody {...props} /></LiveRoot>;
}

function GraftBody({ side = false, noteAside = false }: PaneIn) {
  const has = useLiveSel<GraftView, boolean>((v) => !!v);
  const [tab, setTab] = useView<GraftTab>('graft', 'now', TAB_IDS);
  const options = useOptions(has && tab === 'options'), sweep = useSweep(has && tab === 'size');
  const failed = tab === 'options' ? options.failed : tab === 'size' && sweep.failed;
  const views: Record<GraftTab, ReactNode> = { now: <NowView />, options: <OptionsView rows={options.got} side={side} />, size: <SizeView sweep={sweep.got} side={side} on={has && tab === 'size'} /> };
  return (
    <div className="gr" data-pane="graft" data-side={side ? '' : undefined} data-has={has ? '' : undefined}>
      <div className="gr-none" {...fadeAttrs(!has)} inert={has}>
        <p>{WORDS.none}</p>
        <Button kind="primary" onClick={() => { procedures().find((x) => x.id === 'ldlt')!.run(HERE); }}>{WORDS.place}</Button>
      </div>
      <div className="gr-all" {...fadeAttrs(has)} inert={!has}>
        <Seg<GraftTab> className="inst-seg" label={WORDS.viewsAria} value={tab} onChange={setTab} options={WORDS.views.map(([value, label]) => ({ value, label }))} />
        <div className="gr-views">
          {TAB_IDS.map((id) => <div key={id} className="gr-view" data-view={id} data-on={id === tab ? '' : undefined} aria-hidden={id === tab ? undefined : true} inert={id !== tab}>{views[id]}</div>)}
        </div>
        <div className="gr-note" {...fadeAttrs(!noteAside, 'y')}><p className="fade-in">{failed ? WORDS.failed : tab === 'options' ? WORDS.optionsLine : WORDS.line}</p></div>
      </div>
    </div>
  );
}
