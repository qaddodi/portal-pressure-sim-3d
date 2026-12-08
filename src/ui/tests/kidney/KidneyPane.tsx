// Tests > Kidney (Mohammad's pick B, 7 Dec 2026; docs/approved/kidney-card.md), built as the one instrument layout (docs/approved/instrument-layout.md): the head is the one raised control,
// Sodium | Fluid; the screen is the view's picture with its own reading in its top line; the figures are ruled rows; Diuretics is the one settings row; the line says what the model has not.
// Both views stand in the same cell, the one not shown faded out, so the card is the height of the taller from the first frame and never changes size when the view changes.
// Its look is its own sheet, kidney.css beside this file: a host gives the root its box and nothing else.
import { useMemo, useState, type CSSProperties, type ReactNode } from 'react';
import { Row } from '../../surface/Row.tsx';
import { Seg } from '../../surface/Seg.tsx';
import { latest, useEngine } from '../../../engine/index.ts';
import { updateParams } from '../../action/params.ts';
import { fadeAttrs } from '../../fade.tsx';
import { metricsOf, paramsNow } from '../frame.ts';
import { kidneyView, barParts, dryParts, NA_SCALE, L_SCALE, WORDS, type KidneyTab, type KidneyView } from './model.ts';
import './kidney.css';

/** The view of the newest frame. */
function viewNow(): KidneyView | null {
  const m = metricsOf(latest.frame), p = paramsNow();
  return kidneyView(m?.kidney ?? null, m?.ascites?.volume, !!p?.diuretics);
}

/** One part of a bar: its start and width as shares of the bar, which glide when they change. */
const part = (x: number, w: number): CSSProperties => ({ left: `${(x * 100).toFixed(2)}%`, width: `${(w * 100).toFixed(2)}%` });

/** One figure row: the name at the left, the number with its unit at the right. */
function Fig({ k, n, u }: { k: string; n: string; u: string }) {
  return <div className="kd-fig"><dt className="kd-k">{k}</dt><dd className="kd-v"><b className="kd-n" data-tabular="">{n}</b>{u ? <small className="kd-u">{u}</small> : null}</dd></div>;
}

/** The sodium view's screen: urine sodium, the kidney's own and the diuretic's, against the urine sodium that keeps balance (its line); what is retained is the dashed rest. */
function SodiumScreen({ v }: { v: KidneyView }) {
  const [own, diu, kept] = barParts([v.own, v.diu, v.retained], NA_SCALE);
  const bal = Math.min(1, v.need / NA_SCALE);
  return (
    <div className="kd-screen" data-part="screen">
      <div className="kd-top"><span className="kd-title">{WORDS.urineNa}</span><span className="kd-read"><b data-tabular="">{v.una}</b><small>{WORDS.naUnit}</small></span></div>
      <div className="kd-chart">
        <span className="kd-mark-word" style={{ left: `${(bal * 100).toFixed(2)}%` }}>{v.balanceWord}</span>
        <div className="kd-track">
          <i className="kd-seg kd-own" style={part(own!.x, own!.w)} />
          <i className="kd-seg kd-diu" style={part(diu!.x, diu!.w)} />
          <i className="kd-seg kd-kept" data-on={v.retainedWord ? '' : undefined} style={part(kept!.x, kept!.w)} />
          <i className="kd-mark" style={{ left: `${(bal * 100).toFixed(2)}%` }} />
        </div>
        <div className="kd-labels">
          <span className="kd-lab kd-lab-own">{v.ownWord}</span>
          <span className="kd-lab" data-on={v.diuWord ? '' : undefined}>{v.diuWord ?? ''}</span>
          <span className="kd-lab kd-lab-kept" data-on={v.retainedWord ? '' : undefined}>{v.retainedWord ?? ''}</span>
        </div>
      </div>
      <p className="kd-say">{v.naLine}</p>
    </div>
  );
}

/** The split bar's parts, their classes written whole (scripts/css-unused.mjs keeps a rule only for a class the source names), and the empty split. */
const STACK = ['kd-s0', 'kd-s1', 'kd-s2'] as const;
const ZERO3 = [{ x: 0, w: 0 }, { x: 0, w: 0 }, { x: 0, w: 0 }];
/** Label columns as wide as the bar's parts, never narrower than the label (a part with no label takes only its share). */
const cols = (ws: readonly number[]): string => ws.map((w) => `minmax(max-content, ${Math.max(0.01, w).toFixed(3)}fr)`).join(' ');

/** The fluid view's screen: the day's water in and out (urine, then insensible and stool), and the volume above dry weight split into plasma, interstitial and ascites. */
function FluidScreen({ v }: { v: KidneyView }) {
  const [inn] = barParts([v.inL], L_SCALE), [ur, ot] = barParts([v.urineL, v.otherL], L_SCALE);
  const dry = dryParts(v);
  return (
    <div className="kd-screen" data-part="screen">
      <div className="kd-top"><span className="kd-title">{WORDS.fluid}</span><span className="kd-read"><b data-tabular="">{v.net}</b><small>{WORDS.lUnit}</small></span></div>
      <div className="kd-io">
        <span className="kd-io-k">{WORDS.inn}</span>
        <div className="kd-io-bar">
          <div className="kd-track kd-thin"><i className="kd-seg kd-own" style={part(inn!.x, inn!.w)} /></div>
          <b className="kd-io-n" data-tabular="">{v.inWord}</b>
        </div>
        <span className="kd-io-k">{WORDS.out}</span>
        <div className="kd-io-bar">
          <div className="kd-track kd-thin"><i className="kd-seg kd-urine" style={part(ur!.x, ur!.w)} /><i className="kd-seg kd-diu" style={part(ot!.x, ot!.w)} /></div>
          <b className="kd-io-n" data-tabular="">{v.outWord}</b>
        </div>
        <span />
        {/* the labels under Out, as wide as its track (an empty number cell keeps the track's right edge), each under its own part (Mohammad, 7 Dec: "Do your recs") */}
        <div className="kd-io-bar">
          <div className="kd-labels kd-under" style={{ gridTemplateColumns: cols([ur!.w, ot!.w, Math.max(0, 1 - ur!.w - ot!.w)]) }}>
            <span className="kd-lab">{v.urineWord}</span>
            <span className="kd-lab">{v.otherWord}</span>
          </div>
          <i className="kd-io-n" aria-hidden="true" />
        </div>
      </div>
      <div className="kd-dry">
        <div className="kd-top kd-top-small"><span className="kd-k">{WORDS.dry}</span><b className="kd-dry-n" data-tabular="">{v.dry} {WORDS.litres}</b></div>
        <div className="kd-track kd-stack" data-on={dry ? '' : undefined}>
          {(dry ?? ZERO3).map((p, i) => <i key={i} className={`kd-seg ${STACK[i]}`} style={part(p.x, p.w)} />)}
        </div>
        {/* each name under its own part: three columns as wide as the parts, never narrower than the name (Plasma at the left, Interstitial centred, Ascites at the right) */}
        {/* with its number: the split's three volumes are said here only, not again as rows (Mohammad, 7 Dec: "Do your recs") */}
        <div className="kd-labels kd-under" style={{ gridTemplateColumns: cols((dry ?? ZERO3).map((p) => p.w)) }}>
          <span className="kd-lab">{WORDS.plasmaBar} <b className="kd-lab-n" data-tabular="">{v.plasmaFig}</b></span>
          <span className="kd-lab kd-lab-mid">{WORDS.interstitial} <b className="kd-lab-n" data-tabular="">{v.interFig}</b></span>
          <span className="kd-lab kd-lab-end">{WORDS.ascites} <b className="kd-lab-n" data-tabular="">{v.ascitesFig}</b></span>
        </div>
      </div>
    </div>
  );
}

/** `side`: a phone on its side, where the pane stands in two columns (pane-need.ts NEEDS.kidney.side; kidney.css data-side). `tight` and `noteAside`: the Tests sheet's steps where it is short
 *  (pane-need.ts resolveNeed): the parts a step closer, then the line and the Diuretics row's doses step aside, easing their room back. */
export function KidneyPane({ side = false, tight = false, noteAside = false }: { side?: boolean; tight?: boolean; noteAside?: boolean }) {
  const json = useEngine((s) => { void s.frames; return JSON.stringify(viewNow()); });
  const v = useMemo(() => (json ? JSON.parse(json) as KidneyView | null : null), [json]);
  const [tab, setTab] = useState<KidneyTab>('sodium');
  if (!v) return <p className="ctl-sub">{WORDS.waiting}</p>;
  const views: { id: KidneyTab; screen: ReactNode; figs: [string, string, string][] }[] = [
    { id: 'sodium', screen: <SodiumScreen v={v} />,
      figs: [[WORDS.renin, v.renin, WORDS.reninUnit], [WORDS.dry, v.dry, WORDS.litres], [WORDS.ascites, v.ascitesFig, WORDS.litres], [WORDS.intake, v.naIn, WORDS.naUnit]] },
    { id: 'fluid', screen: <FluidScreen v={v} />,
      figs: [[WORDS.renin, v.renin, WORDS.reninUnit]] },
  ];
  return (
    <div className="kd" data-pane="kidney" data-side={side ? '' : undefined} data-fit={noteAside ? 'aside' : tight ? 'tight' : undefined}>
      <div className="kd-head" data-part="head">
        <Seg<KidneyTab> className="inst-seg" label={WORDS.tabsAria} value={tab} onChange={setTab} options={WORDS.tabs.map(([value, label]) => ({ value, label }))} />
      </div>
      <div className="kd-views">
        {views.map((x) => (
          <div key={x.id} className="kd-view" data-on={x.id === tab ? '' : undefined} aria-hidden={x.id === tab ? undefined : true}>
            {x.screen}
            <dl className="kd-figs" data-part="figures">{x.figs.map(([k, n, u]) => <Fig key={k} k={k} n={n} u={u} />)}</dl>
          </div>
        ))}
      </div>
      <div className="kd-sets" data-part="settings">
        {/* the surface's one row (surface/Row.tsx: the name, its quiet line, the switch at the end), ruled as the figures above it */}
        <Row className="kd-row rw-line-beside" name={WORDS.diuretics} title={WORDS.diureticsTip} end={{ kind: 'switch', on: v.diuretics }}
          line={<span className="kd-line" {...fadeAttrs(!noteAside, 'y')}><span className="fade-in">{WORDS.diureticsSub}</span></span>}
          onClick={() => updateParams((p) => { p.diuretics = !p.diuretics; return p; }, { label: WORDS.diuretics })} />
      </div>
      <div className="kd-note" data-part="line" {...fadeAttrs(!noteAside, 'y')}><p className="fade-in kd-note-p">{WORDS.line}</p></div>
    </div>
  );
}
