// Tests > Graft (Mohammad's layout A, 31 Dec 2026; docs/approved/liver-graft.md): a living-donor graft's readings against the published targets (Now), the ways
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
import { graftView, inTrouble, OTHERS, TARGETS, verdictOf, WORDS, type GraftTab, type GraftView, type Readings, type Target } from './model.ts';
import { answerOf, applyOption, arrowOf, curveOf, flowAt, optionNow, OPTIONS, smallestUnder, SWEEP_ML, type OptionRow, type Pt } from './options.ts';
import { useHere, useOptions, useSweep, type Sweep } from './runs.ts';
import { nameSpot, SPOT_IDS, type Plot } from './point-name.ts';
import './graft.css';

const G = Live<GraftView>;
const DASH = '—';
const viewNow = (): GraftView | null => graftView(metricsOf(latest.frame), paramsNow(), wasNow());
const at = (f: number): Record<string, string> => ({ transform: `translateX(${(f * 100).toFixed(2)}%)` });
const pct = (x: number): CSSProperties => ({ '--x': `${(x * 100).toFixed(2)}%` } as CSSProperties);
const CUT = factValue('graft.flow.high');

/** One reading with a target: what it was before the last inflow change, what it is, and the target; off target it says so under the number. */
function TargetRow({ r, side }: { r: Target; side: boolean }) {
  const of = (v: Readings | null): number | null => (v ? v[r.id] : null), say = (x: number | null) => x?.toFixed(r.d) ?? '';
  return (
    <G as="div" role="row" className="gr-tr" attrs={(v) => ({ 'data-bad': inTrouble(r, of(v.now)) ? (r.red ? 'red' : 'ink') : undefined })}>
      <span role="rowheader" className="gr-n">{r.name}{side ? null : <small>{r.unit}</small>}</span>
      <G role="cell" className="gr-before" data-tabular="" text={(v) => say(of(v.was))} />
      <span role="cell" className="gr-v">
        <G as="b" data-tabular="" text={(v) => say(of(v.now)) || WORDS.noSpleen} attrs={(v) => ({ 'data-none': of(v.now) == null ? '' : undefined })} />
        <i className="gr-word">{r.word}</i>
      </span>
      <span role="cell" className="gr-t">{r.target}</span>
    </G>
  );
}
/** On a phone on its side the units and the divider are left out: no room for them. */
function NowView({ side }: { side: boolean }) {
  const [before, now, target] = WORDS.heads;
  return (
    <>
      <G as="p" className="gr-say" aria-live="polite" text={(v) => verdictOf(v.now)} />
      <div className="gr-now" role="table" aria-label={WORDS.nowAria}>
        <div className="gr-tr gr-th" role="row">
          <span role="columnheader" /><G role="columnheader" className="gr-before-h" attrs={(v) => ({ 'data-on': v.was ? '' : undefined })} text={() => before} />
          <span role="columnheader">{now}</span><span role="columnheader">{target}</span>
        </div>
        {TARGETS.map((r) => <TargetRow key={r.id} r={r} side={side} />)}
        {side ? null : <div className="gr-group" role="row"><span role="cell">{WORDS.noTarget}</span></div>}
        {OTHERS.map((o) => (
          <div key={o.id} className="gr-tr" role="row">
            <span role="rowheader" className="gr-n">{o.name}{side ? null : <small>{o.unit}</small>}</span>
            <G role="cell" className="gr-before" data-tabular="" text={(v) => (v.was ? o.say(v.was[o.id]) : '')} />
            <span role="cell" className="gr-v"><G as="b" data-tabular="" text={(v) => o.say(v.now[o.id])} /></span>
            <span role="cell" />
          </div>
        ))}
      </div>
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

const X0 = SWEEP_ML[0], X1 = SWEEP_ML.at(-1)!;
const X_TICKS = [300, 600, 900, 1200, 1500];
const px = (ml: number): number => (ml - X0) / (X1 - X0);
/** The flow axis ends at 400 unless a small graft reads above it. */
const topOf = (s: Sweep | null): number => (s && s.none[0]!.flow <= 400 ? 400 : 600);
const py = (flow: number, top: number): number => 1 - Math.min(top, Math.max(0, flow)) / top;
const dotsOf = (line: readonly Pt[], top: number) => Array.from({ length: 49 }, (_, i) => X0 + ((X1 - X0) * i) / 48).map((ml) => ({ x: px(ml), y: py(flowAt(line, ml), top) }));
const pathOf = (line: readonly Pt[], top: number): string => dotsOf(line, top).map((q, i) => `${i ? 'L' : 'M'}${(q.x * 100).toFixed(2)},${(q.y * 100).toFixed(2)}`).join('');
/** The chart as the point's name sees it (point-name.ts): the curves, the line, and where each curve crosses it. */
export const plotOf = (s: Sweep): Plot => {
  const top = topOf(s), at = [smallestUnder(s.sal, CUT), smallestUnder(s.none, CUT)];
  return { curves: [dotsOf(s.none, top), dotsOf(s.sal, top)], cut: py(CUT, top), marks: at.filter((v) => typeof v === 'number').map(px) };
};
const spotAt = (x: number, top: number): CSSProperties => ({ ...pct(px(x)), '--y': `${(py(CUT, top) * 100).toFixed(2)}%` } as CSSProperties);
/** The smallest graft under the line, as the big number over the chart; its curve's stroke stands beside what it is. */
function Smallest({ ml, tied, label }: { ml: number | 'all' | 'none' | null; tied?: boolean; label: string }) {
  return (
    <div className="gr-best">
      <span className="gr-v">{typeof ml === 'number' ? <><b data-tabular="">{ml.toLocaleString('en-US')}</b><small>mL</small></>
        : <b>{ml === 'all' ? WORDS.anySize : ml === 'none' ? WORDS.noSize : DASH}</b>}</span>
      <span className="gr-k"><i className="gr-stroke" data-tied={tied ? '' : undefined} />{label}</span>
    </div>
  );
}
/** This graft on the chart: a point on the curve of its treatment, or its own worked-out flow when it is on neither. All settled, as the curves are. */
function useThisGraft(sweep: Sweep | null, on: boolean) {
  const key = useLiveSel<GraftView, string>((v) => (v ? `${v.ml}|${curveOf(paramsNow()) ?? 'own'}` : ''));
  const [size, curve] = key.split('|'), ml = Number(size), own = useHere(on && curve === 'own').got;
  const flow = !key ? null : curve === 'own' ? own?.flow ?? null : sweep && flowAt(sweep[curve as 'none' | 'sal'], ml);
  return { ml, flow };
}
function SizeView({ sweep, side, on }: { sweep: Sweep | null; side: boolean; on: boolean }) {
  const me = useThisGraft(sweep, on), top = topOf(sweep), red = me.flow != null && Math.round(me.flow) >= CUT;
  const ans = sweep && answerOf(sweep), plot = useMemo(() => sweep && plotOf(sweep), [sweep]);
  const spot = plot && me.flow != null ? nameSpot(plot, px(me.ml), py(me.flow, top)) : null;
  const name = me.flow == null ? WORDS.thisGraft : `${WORDS.thisGraft}, ${me.flow.toFixed(0)}`;
  const said = ans ? `Portal flow by graft volume. ${ans.lead}${ans.rest}${me.flow == null ? '' : ` This graft, ${me.ml} mL: ${me.flow.toFixed(0)} mL/min/100 g.`}` : WORDS.working;
  const ticks = [0, 200, 400, 600].filter((y) => y <= top && (!side || y !== 200));
  return (
    <>
      <div className="gr-pair">
        <Smallest ml={sweep && smallestUnder(sweep.none, CUT)} label={WORDS.smallest} />
        <Smallest ml={sweep && smallestUnder(sweep.sal, CUT)} tied label={WORDS.smallestTied} />
      </div>
      <div className="gr-plot" role="img" aria-label={said}>
        <span className="gr-cap">Portal flow, mL/min/100 g</span>
        <div className="gr-field">
          <div className="gr-lines" data-on={sweep ? '' : undefined}>
            <i className="gr-over" style={{ height: `${(py(CUT, top) * 100).toFixed(2)}%` }} />
            {ticks.map((y) => <span key={y} className="gr-y" style={pct(py(y, top))}>{y}</span>)}
            <span className="gr-y gr-y-cut" style={pct(py(CUT, top))}>{CUT}</span>{side ? null : <span className="gr-cutword">Too much flow</span>}
            <svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
              <path className="gr-cutline" d={`M0,${py(CUT, top) * 100}H100`} vectorEffect="non-scaling-stroke" />
              {sweep ? <>
                <path className="gr-line gr-line-sal" d={pathOf(sweep.sal, top)} vectorEffect="non-scaling-stroke" />
                <path className="gr-line" d={pathOf(sweep.none, top)} vectorEffect="non-scaling-stroke" />
              </> : null}
            </svg>
            {sweep ? ([['sal', true], ['none', false]] as const).map(([k, tied]) => {
              const ml = smallestUnder(sweep[k], CUT);
              return typeof ml === 'number' ? <i key={k} className="gr-x" data-tied={tied ? '' : undefined} style={spotAt(ml, top)} /> : null;
            }) : null}
          </div>
          <p className="gr-working" {...fadeAttrs(!sweep)}>{WORDS.working}</p>
          <i className="gr-at" data-on={me.flow != null ? '' : undefined} style={at(px(me.ml || X0))}>
            <i className="gr-at-y" style={{ transform: `translateY(${(py(me.flow ?? 0, top) * 100).toFixed(2)}%)` }}><i className="gr-here" />
              {SPOT_IDS.map((id) => <span key={id} className="gr-here-t" data-at={id} data-on={spot === id ? '' : undefined} data-red={red ? '' : undefined} aria-hidden="true">{name}</span>)}</i>
          </i>
        </div>
        <div className="gr-xs">{X_TICKS.filter((_, i) => !side || i % 2 === 0).map((x) => <span key={x} style={pct(px(x))}>{x.toLocaleString('en-US')}</span>)}</div>
        <span className="gr-cap gr-cap-x">Graft volume, mL</span>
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
  const views: Record<GraftTab, ReactNode> = { now: <NowView side={side} />, options: <OptionsView rows={options.got} side={side} />,
    size: <SizeView sweep={sweep.got} side={side} on={has && tab === 'size'} /> };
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
        <div className="gr-note" data-view={tab} {...fadeAttrs(!noteAside, 'y')}><p className="fade-in">{failed ? WORDS.failed : tab === 'options' ? WORDS.optionsLine : WORDS.line}</p></div>
      </div>
    </div>
  );
}
