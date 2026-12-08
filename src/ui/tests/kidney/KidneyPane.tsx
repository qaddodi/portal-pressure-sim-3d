// Tests > Kidney (Mohammad's pick B, 7 Dec 2026; docs/approved/kidney-card.md), built as the one instrument layout (docs/approved/instrument-layout.md): the head is the one raised control,
// Blood | Sodium | Fluid (round 14 picks 1 and 4, 7 Dec 2026; Sodium round 18 C2, 8 Dec 2026);
// the screen is the view's picture with its own reading in its top line; the figures are ruled rows; Diuretics is the one settings row; the line says what the model has not.
// Both views stand in the same cell, the one not shown faded out, so the card is the height of the taller from the first frame and never changes size when the view changes.
// Its look is its own sheet, kidney.css beside this file: a host gives the root its box and nothing else.
import { useMemo, useState, type CSSProperties, type ReactNode } from 'react';
import { Row } from '../../surface/Row.tsx';
import { Seg } from '../../surface/Seg.tsx';
import { latest, useEngine } from '../../../engine/index.ts';
import { updateParams } from '../../action/params.ts';
import { fadeAttrs } from '../../fade.tsx';
import { metricsOf, paramsNow } from '../frame.ts';
import { kidneyView, WORDS, type KidneyTab, type KidneyView, type NaPart, type Reading } from './model.ts';
import { measure } from '../../charts/measure.ts';
import { kidneySvg, kidneyVesselsSvg, iapRingSvg } from './kidney-figure.ts';
import './kidney.css';

/** The view of the newest frame. */
function viewNow(): KidneyView | null {
  const m = metricsOf(latest.frame), p = paramsNow();
  return kidneyView(m?.kidney ?? null, m?.ascites?.volume, !!p?.diuretics, m?.ascites?.iap);
}

/** One figure row: the name at the left, the number with its unit at the right. */
function Fig({ k, r }: { k: string; r: Reading }) {
  return <div className="kd-fig"><dt className="kd-k">{k}</dt><dd className="kd-v"><Read r={r} /></dd></div>;
}

/** A reading with its normal: the number (caution ink and a chevron the way it lies when outside), its unit, its normal in brackets (Mohammad, 7 Dec 2026, round 12). */
function Read({ r, big = false }: { r: Reading; big?: boolean }) {
  return (
    <span className="kd-read" data-big={big ? '' : undefined} data-dir={r.dir ? (r.dir > 0 ? 'up' : 'down') : undefined}>
      <b data-tabular="">{r.n}</b>
      {/* the way it lies: an arrow in the number's own face and weight, set tight after it (Mohammad, 7 Dec 2026: the drawn chevrons "look so bad") */}
      <i className="kd-arw" aria-hidden="true">{r.dir > 0 ? '↑' : r.dir < 0 ? '↓' : ''}</i>
      {r.unit ? <small>{r.unit}</small> : null}<small className="kd-range">{r.range}</small>
    </span>
  );
}

/** The Sodium bar's labels are placed for the narrowest screen they meet, the iPhone 18 Pro's (a wider screen only spreads them): the bar's width there, px; words measured in Inter at the
 *  card's caption (12) and label (14) sizes (charts/measure.ts). */
const NA_W = 288;
const pct = (f: number): CSSProperties => ({ transform: `translateX(${(f * 100).toFixed(3)}%)` });
const NA_ORDER: NaPart[] = ['other', 'own', 'diu', 'kept'];
const NA_NAME: Record<NaPart, string> = { other: WORDS.nonUrinary, own: WORDS.kidney, diu: WORDS.diuretic, kept: WORDS.retained };

/** The Sodium view's screen (Mohammad's pick C2, round 18, 8 Dec 2026: "C2 do it"): the balance said first, in words; then one bar, the day's sodium intake, cut by where it goes: non-urinary,
 *  the kidney's own, the diuretic's, and what is retained (hatched, the bar's rest). A part wide enough names itself inside (name over number); a narrower one carries its number and is named
 *  under the bar. The urine sodium is bracketed under its two parts; the foot says what the balance does to the ascites. The parts glide: each fill is the bar scaled from its left end
 *  (transform only), the hatch is the bar's own ground, so what the fills leave uncovered is the retained part. */
export function SodiumScreen({ v }: { v: KidneyView }) {
  const n = v.na, P = n.parts;
  const ends = { other: P.other.x + P.other.w, own: P.own.x + P.own.w, diu: P.diu.x + P.diu.w };
  const fit = (id: NaPart): 'two' | 'num' | 'none' => {
    const px = P[id].w * NA_W;
    const name = measure(NA_NAME[id], 12, 500), num = measure(String(P[id].v), 14, 600);
    return P[id].v <= 0 ? 'none' : px >= Math.max(name, num) + 16 ? 'two' : px >= num + 12 ? 'num' : 'none';
  };
  // the names under the bar: each narrow part's, at its left edge, pushed right of the one before (placed in px on the Pro's bar, then as its share)
  let last = -1e9;
  const under = NA_ORDER.filter((id) => P[id].v > 0 && fit(id) !== 'two').map((id) => {
    const x = Math.max(P[id].x * NA_W, last + 10), word = `${NA_NAME[id].toLowerCase()}${fit(id) === 'none' ? ` ${P[id].v}` : ''}`; last = x + measure(word, 12, 500);
    return { id, word, x: x / NA_W };
  });
  return (
    <div className="kd-screen kd-screen-na" data-part="screen">
      <div className="kd-na-top">
        <b className="kd-na-head" data-warm={n.warm ? '' : undefined}>{n.head}</b>
        <span className="kd-na-sub">{n.sub}</span>
      </div>
      <div className="kd-na" role="img" aria-label={`${WORDS.naIntake} ${v.naIn}: ${n.sub} ${n.foot}`}>
        <div className="kd-na-cap"><span>{WORDS.naIntake}<b data-tabular="">{v.naIn}</b></span><small>{WORDS.naDay}</small></div>
        <div className="kd-na-bar">
          {/* the fills, the widest under: each reaches from the bar's left end to its part's right end */}
          <i className="kd-na-fill" data-p="diu" style={{ transform: `scaleX(${ends.diu.toFixed(4)})` }} />
          <i className="kd-na-fill" data-p="own" style={{ transform: `scaleX(${ends.own.toFixed(4)})` }} />
          <i className="kd-na-fill" data-p="other" style={{ transform: `scaleX(${ends.other.toFixed(4)})` }} />
          {(['own', 'diu', 'kept'] as NaPart[]).map((id) => <i key={id} className="kd-na-at kd-na-cut" data-on={P[id].v > 0 ? '' : undefined} style={pct(P[id].x)} />)}
          {NA_ORDER.map((id) => {
            const f = fit(id);
            return (
              <span key={id} className="kd-na-at kd-na-in" data-p={id} data-fit={f} style={pct(P[id].x)}>
                <span className="kd-na-in-two">{NA_NAME[id]}<b data-tabular="">{P[id].v}</b></span>
                <b className="kd-na-in-num" data-tabular="">{P[id].v}</b>
              </span>
            );
          })}
        </div>
        <div className="kd-na-names">
          {NA_ORDER.map((id) => { const u = under.find((x) => x.id === id);
            return <span key={id} className="kd-na-at kd-na-name" data-p={id} data-on={u ? '' : undefined} style={pct(u ? u.x : P[id].x)}>{u ? u.word : NA_NAME[id].toLowerCase()}</span>; })}
        </div>
        <div className="kd-na-brace" aria-hidden="true">
          <i className="kd-na-at kd-na-tick" style={pct(n.urine.x)} />
          <i className="kd-na-at kd-na-tick" style={pct(Math.min(0.999, n.urine.x + n.urine.w) - 0.004)} />
          <i className="kd-na-span" style={{ transform: `translateX(${(n.urine.x * 100).toFixed(3)}%) scaleX(${Math.max(0.004, n.urine.w).toFixed(4)})` }} />
        </div>
        <div className="kd-na-foot">
          <span className="kd-na-at kd-na-urine" style={pct(n.urine.x)}>{WORDS.urineNa}<b data-tabular="">{v.una}</b></span>
          <span className="kd-na-end" data-warm={n.warm ? '' : undefined}>{n.foot}</span>
        </div>
      </div>
    </div>
  );
}

/** The Blood picture's frame (round 14 mock 1, at the iPhone 18 Pro's screen width, the Sodium picture's height): the left kidney large at the right, its hilum facing the midline. */
const BP = (() => {
  const w = 320, h = 216, sc = Math.min(1.15, (h - 20) / 170), X = w - 100 * sc - 12, Y = (h - 160 * sc) / 2 - 4, A = 70, V = 90;
  return { w, h, sc, X, Y, hx: X + 22 * sc, ay: Y + A * sc, vy: Y + V * sc, A, V };
})();
const BLOOD_FIG = kidneySvg(BP.X, BP.Y, BP.sc, 'kd-kidb', true) + kidneyVesselsSvg(BP.X, BP.Y, BP.sc, BP.A, BP.V, true);

/** The Blood view's screen (Mohammad's pick 1, round 14, 7 Dec 2026: "show the renal artery and veins on the kidney picture"): the renal artery in and the renal vein out at the hilum, each
 *  fading to nothing toward the midline, branching between the pyramids; the ureter leaving below; the belly pressing on the ring. Words at the left: the artery over it, the vein under it,
 *  the perfusion step between them, the IAP at the top. Its header is the renal perfusion, its row the renal blood flow. */
export function BloodScreen({ v }: { v: KidneyView }) {
  const { w, h, sc, X, Y, hx, ay, vy } = BP, b = v.blood;
  const U = `M${X + 21 * sc},${Y + 80 * sc} C${X + 2 * sc},${Y + 82 * sc} ${X + 4 * sc},${Y + 112 * sc} ${X + 8 * sc},${h + 2}`;
  const iapN = b && Number.isFinite(Number(b.iap.n)) ? Number(b.iap.n) : 5;
  return (
    <div className="kd-screen" data-part="screen">
      <div className="kd-top"><span className="kd-title">{WORDS.perf}</span>{b ? <Read r={b.perf} big /> : null}</div>
      <svg className="kd-pic" viewBox={`0 0 ${w} ${h}`} role="img" aria-label={b ? `${WORDS.artery} ${b.art.n}, ${WORDS.vein} ${b.vein.n} ${WORDS.mmHg}` : WORDS.perf}>
        <defs>
          <linearGradient id="kd-fade-l" gradientUnits="userSpaceOnUse" x1="44" y1="0" x2="-2" y2="0">
            <stop className="kd-mask-on" offset="0" /><stop className="kd-mask-off" offset="1" /></linearGradient>
          <mask id="kd-mask-l" maskUnits="userSpaceOnUse" x="-10" y="0" width={w + 20} height={h}><rect x="-10" y="0" width={w + 20} height={h} fill="url(#kd-fade-l)" /></mask>
          <linearGradient id="kd-fade-d" gradientUnits="userSpaceOnUse" x1="0" y1={Y + 130 * sc} x2="0" y2={h + 2}>
            <stop className="kd-mask-on" offset="0" /><stop className="kd-mask-off" offset="1" /></linearGradient>
          <mask id="kd-mask-d" maskUnits="userSpaceOnUse" x="0" y="0" width={w} height={h + 4}><rect x="0" y="0" width={w} height={h + 4} fill="url(#kd-fade-d)" /></mask>
        </defs>
        <g mask="url(#kd-mask-d)"><path className="kd-ureter-c" d={U} /><path className="kd-ureter" d={U} /></g>
        <g dangerouslySetInnerHTML={{ __html: iapRingSvg(X, Y, sc, iapN, true) + BLOOD_FIG }} />
        <g mask="url(#kd-mask-l)">
          <path className="kd-ves-c kd-ves-v" d={`M${hx + 1},${vy} L-2,${vy}`} /><path className="kd-ves kd-ves-v" d={`M${hx + 1},${vy} L-2,${vy}`} />
          <path className="kd-ves-c kd-ves-a" d={`M${hx + 1},${ay} L-2,${ay}`} /><path className="kd-ves kd-ves-a" d={`M${hx + 1},${ay} L-2,${ay}`} />
        </g>
        {b ? <>
          <text className="kd-t" x={0} y={ay - 26}>{WORDS.artery}</text><ReadSvg x={0} y={ay - 10} r={b.art} />
          <text className="kd-t" x={0} y={vy + 22}>{WORDS.vein}</text><ReadSvg x={0} y={vy + 38} r={b.vein} />
          <path className="kd-arrow kd-arrow-thin" d={`M4,${ay + 6} L4,${vy - 6} M1,${ay + 9} L4,${ay + 6} L7,${ay + 9} M1,${vy - 9} L4,${vy - 6} L7,${vy - 9}`} />
          <text className="kd-t" x={12} y={(ay + vy) / 2 + 4}>{WORDS.perfStep}</text>
          <text className="kd-t" x={0} y={14}>{WORDS.iap}</text><ReadSvg x={0} y={30} r={b.iap} />
        </> : null}
      </svg>
    </div>
  );
}
/** A reading inside a picture: the HTML reading itself (number, chevron, unit, normal), its baseline at (x, y), so the picture and the header read alike. */
function ReadSvg({ x, y, r }: { x: number; y: number; r: Reading }) {
  return <foreignObject x={x} y={y - 15} width={190} height={20}><div className="kd-fo"><Read r={r} /></div></foreignObject>;
}

/** The Fluid view's screen (Mohammad's pick 4, round 14, 7 Dec 2026: "ins and outs on EMR looks better"): the last 24 hours' intake and output in mL as the EMR's flowsheet prints them,
 *  totals and the net, then where the volume above dry weight sits. */
export function FluidScreen({ v }: { v: KidneyView }) {
  const max = Math.max(1, ...v.dryParts.map((p) => p.v));
  const row = (k: string, n: string, strong = false): ReactNode => <div className="kd-fs-row" data-strong={strong ? '' : undefined}><span>{k}</span><b data-tabular="">{n}</b></div>;
  return (
    <div className="kd-screen" data-part="screen">
      <div className="kd-top"><span className="kd-title">{WORDS.dry}</span><Read r={v.dryR} big /></div>
      {/* two halves, one under the other; side by side on a phone held sideways (kidney.css data-side): the day's books, then the net and where the extra sits */}
      <div className="kd-fs">
        <div className="kd-fs-half">
          <div className="kd-fs-band"><span>{WORDS.intakeBand}</span><small>{WORDS.ml}</small></div>
          {row(WORDS.dietIso, v.inML)}
          <div className="kd-fs-band"><span>{WORDS.outputBand}</span><small>{WORDS.ml}</small></div>
          {row(WORDS.urineRow, v.urineML)}{row(WORDS.sweat, v.otherML)}{row(WORDS.totalOut, v.outML, true)}
        </div>
        <div className="kd-fs-half">
          <div className="kd-fs-row kd-fs-net" data-strong=""><span>{WORDS.net}</span><Read r={v.netR} /></div>
          <div className="kd-fs-band"><span>{WORDS.whereBand}</span><small>{WORDS.litres}</small></div>
          {v.dryParts.map((p) => (
            <div key={p.name} className="kd-fs-row"><span>{p.name}</span><i className="kd-fs-bar" style={{ transform: `scaleX(${(p.v / max).toFixed(4)})` }} /><b data-tabular="">{p.n}</b></div>
          ))}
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
  const [tab, setTab] = useState<KidneyTab>('blood');
  if (!v) return <p className="ctl-sub">{WORDS.waiting}</p>;
  const views: { id: KidneyTab; screen: ReactNode; figs: [string, Reading][] }[] = [
    // (Blood stands once the engine gives the kidney's perfusion: kidneyRead perf, null before the disease clock has run a day or on an engine without it)
    ...(v.blood ? [{ id: 'blood' as const, screen: <BloodScreen v={v} />, figs: [[WORDS.rbf, v.blood.rbf]] as [string, Reading][] }] : []),
    { id: 'sodium', screen: <SodiumScreen v={v} />,
      figs: [[WORDS.renin, v.reninR]] },
    { id: 'fluid', screen: <FluidScreen v={v} />, figs: [] },
  ];
  // (the view asked for, or the first that stands: Blood waits for the engine's kidney perfusion)
  const shown: KidneyTab = views.some((x) => x.id === tab) ? tab : views[0]!.id;
  return (
    <div className="kd" data-pane="kidney" data-side={side ? '' : undefined} data-fit={noteAside ? 'aside' : tight ? 'tight' : undefined}>
      <div className="kd-head" data-part="head">
        <Seg<KidneyTab> className="inst-seg" label={WORDS.tabsAria} value={shown} onChange={setTab}
          options={WORDS.tabs.filter(([id]) => views.some((x) => x.id === id)).map(([value, label]) => ({ value, label }))} />
      </div>
      <div className="kd-views">
        {views.map((x) => (
          <div key={x.id} className="kd-view" data-on={x.id === shown ? '' : undefined} aria-hidden={x.id === shown ? undefined : true}>
            {x.screen}
            {x.figs.length ? <dl className="kd-figs" data-part="figures">{x.figs.map(([k, r]) => <Fig key={k} k={k} r={r} />)}</dl> : null}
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
